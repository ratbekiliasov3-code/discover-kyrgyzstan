/** Server only: calls Claude. Never import this from a client component. */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { LISTINGS } from "./data";
import { PLACES } from "./places";
import type { PlanDay } from "./planner";
import { getDict } from "@/i18n";
import type { Locale } from "./types";

const MODEL = process.env.AI_MODEL || "claude-opus-5-5";
const LANG: Record<Locale, string> = { en: "English", ru: "Russian", ky: "Kyrgyz", ar: "Arabic", zh: "Simplified Chinese" };

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY) || process.env.AI_ENABLED === "1";

/** Shared request settings. `fallbacks` retries a declined request on another model. */
const base = () => ({
  model: MODEL,
  max_tokens: 16000,
  betas: ["server-side-fallback-2026-07-01" as const],
  fallbacks: "default" as const,
});

/** The only offers and prices the assistant may use. */
const catalog = (locale: Locale) =>
  JSON.stringify(LISTINGS.map((l) => ({
    id: l.id, category: l.cat, title: l.title[locale], place: l.place[locale], region: l.regionName ?? l.region,
    priceUsd: l.price, unit: l.unit, days: l.days, months: l.season.map((m) => m + 1), nightsIncluded: l.stayIncl,
  })));

const places = (locale: Locale) =>
  JSON.stringify(PLACES.map((p) => ({ name: p.name[locale], about: p.about[locale], season: p.facts.season[locale], road: p.facts.road[locale] })));

const client = () => new Anthropic();

function checked<T extends { stop_reason: string | null }>(r: T): T {
  if (r.stop_reason === "refusal" || r.stop_reason === "max_tokens") throw new Error(r.stop_reason);
  return r;
}

/* ---------- trip plan ---------- */

const Plan = z.object({
  summary: z.string(),
  days: z.array(z.object({
    place: z.string(),
    items: z.array(z.object({
      listingId: z.string().nullable(),
      name: z.string(),
      kind: z.string(),
      quantity: z.number(),
    })),
  })),
});

export interface AiPlan { summary: string; days: PlanDay[]; total: number; travellersNote?: string }

export async function makePlan(locale: Locale, request: string, previous?: string): Promise<AiPlan> {
  const response = checked(await client().beta.messages.parse({
    ...base(),
    output_config: { effort: "medium", format: betaZodOutputFormat(Plan) },
    system: `You plan trips in Kyrgyzstan for a travel marketplace. Write in ${LANG[locale]}.
Build the plan day by day from the catalog below. For every bookable item set listingId to a catalog id.
"quantity" is how many price units are bought: travellers for per_person, rooms times nights for per_night, days for per_day, cars for per_car (3 travellers per car).
For things the catalog does not offer (free time, a meal on your own) set listingId to null and quantity to 0.
Respect each offer's months and a sensible driving order. Start and end in Bishkek.
In "summary" say in two or three sentences what the plan is and anything that does not fit the request. Do not state prices or totals there: the site calculates them.
Catalog: ${catalog(locale)}
Places: ${places(locale)}`,
    messages: [{ role: "user", content: previous ? `Current plan (JSON): ${previous}\n\nChange it as follows: ${request}` : request }],
  }));
  const parsed = response.parsed_output;
  if (!parsed) throw new Error("empty");

  // Prices always come from the catalog, never from the model.
  const t = getDict(locale);
  let total = 0;
  const days: PlanDay[] = parsed.days.map((d) => ({
    place: d.place,
    items: d.items.map((it) => {
      const l = LISTINGS.find((x) => x.id === it.listingId);
      const cost = l ? l.price * Math.max(0, Math.min(100, Math.round(it.quantity))) : 0;
      total += cost;
      return { name: l ? l.title[locale] : it.name, id: l?.id, cost, kind: l ? t.cats[l.cat] : it.kind };
    }),
  }));
  return { summary: parsed.summary, days, total };
}

/* ---------- traveller assistant ---------- */

export interface ChatTurn { role: "user" | "assistant"; content: string }

export async function chat(locale: Locale, turns: ChatTurn[]): Promise<string> {
  const response = checked(await client().beta.messages.create({
    ...base(),
    output_config: { effort: "low" },
    system: `You are the travel assistant of Discover Kyrgyzstan. Answer in the language of the traveller's last message (the site is currently in ${LANG[locale]}).
Keep answers short: a few sentences or a brief list, in plain text without Markdown.
Offers and prices come only from the catalog. For visa rules, border permits, weather and safety, give general guidance and tell the traveller to check an official source. In an emergency tell them to call 112.
Catalog: ${catalog(locale)}
Places: ${places(locale)}`,
    messages: turns,
  }));
  return response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
}

/* ---------- partner: describe an offer ---------- */

const Description = z.object({
  titleEn: z.string(), titleRu: z.string(), descEn: z.string(), descRu: z.string(),
  includes: z.array(z.string()),
});

export async function describe(locale: Locale, category: string, notes: string) {
  const response = checked(await client().beta.messages.parse({
    ...base(),
    output_config: { effort: "low", format: betaZodOutputFormat(Description) },
    system: `A local host in Kyrgyzstan describes an offer (category: ${category}) in rough notes. Write the listing in English and Russian.
Use only facts from the notes. Do not invent amenities, distances, ratings or prices.
Titles: 10 to 70 characters. Descriptions: 2 to 4 plain sentences, at least 80 characters, no exclamation marks.
"includes": what the notes say is included, in ${LANG[locale]}; empty if the notes name nothing.`,
    messages: [{ role: "user", content: notes }],
  }));
  if (!response.parsed_output) throw new Error("empty");
  return response.parsed_output;
}
