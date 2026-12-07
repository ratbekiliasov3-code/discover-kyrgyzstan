import Anthropic from "@anthropic-ai/sdk";
import { aiEnabled, chat, describe, makePlan, type ChatTurn } from "@/lib/ai.server";
import { isLocale } from "@/i18n";

export const dynamic = "force-dynamic";

/* A simple guard against running up the bill. Per server instance: use a shared store in production. */
const hits = new Map<string, number[]>();
let day = "", today = 0;
const DAILY = Number(process.env.AI_DAILY_LIMIT || 200);

function limited(ip: string) {
  const now = Date.now(), date = new Date(now).toISOString().slice(0, 10);
  if (date !== day) { day = date; today = 0; hits.clear(); }
  const recent = (hits.get(ip) ?? []).filter((x) => now - x < 60_000);
  if (recent.length >= 8 || today >= DAILY) return true;
  hits.set(ip, [...recent, now]);
  today++;
  return false;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function GET() {
  return Response.json({ enabled: aiEnabled() });
}

export async function POST(request: Request) {
  if (!aiEnabled()) return Response.json({ error: "off" }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body || !isLocale(body.locale)) return Response.json({ error: "bad" }, { status: 400 });
  if (limited(request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local")) return Response.json({ error: "limit" }, { status: 429 });

  try {
    if (body.task === "plan") {
      const ask = text(body.text, 600);
      if (!ask) return Response.json({ error: "bad" }, { status: 400 });
      return Response.json(await makePlan(body.locale, ask, text(body.previous, 12000) || undefined));
    }
    if (body.task === "chat") {
      const turns: ChatTurn[] = (Array.isArray(body.turns) ? body.turns : []).slice(-9)
        .map((m: ChatTurn) => ({ role: m?.role === "assistant" ? "assistant" : "user", content: text(m?.content, 2000) }))
        .filter((m: ChatTurn) => m.content);
      while (turns.length && turns[0].role !== "user") turns.shift();
      if (!turns.length || turns[turns.length - 1].role !== "user") return Response.json({ error: "bad" }, { status: 400 });
      return Response.json({ answer: await chat(body.locale, turns) });
    }
    if (body.task === "describe") {
      const notes = text(body.text, 1500);
      if (!notes) return Response.json({ error: "bad" }, { status: 400 });
      return Response.json(await describe(body.locale, text(body.category, 20), notes));
    }
    return Response.json({ error: "bad" }, { status: 400 });
  } catch (e) {
    // The details stay in the server log; visitors get a short code.
    console.error("AI request failed:", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return Response.json({ error: e instanceof Anthropic.RateLimitError ? "limit" : "failed" }, { status: 502 });
  }
}
