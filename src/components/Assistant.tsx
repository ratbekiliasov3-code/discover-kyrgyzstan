"use client";
import { useState } from "react";
import { useApp } from "./Providers";
import { askAi } from "@/lib/ai";
import { demoAnswer } from "@/lib/demoChat";
import type { ChatTurn } from "@/lib/ai.server";

export function Assistant({ demo = false }: { demo?: boolean }) {
  const { locale, t } = useApp();
  const a = t.ai;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const next: ChatTurn[] = [...turns, { role: "user", content: text.trim() }];
    setTurns(next); setQ(""); setBusy(true); setError("");
    try {
      if (demo) {
        await new Promise((done) => setTimeout(done, 700));
        setTurns([...next, { role: "assistant", content: demoAnswer(locale, text) }]);
        setBusy(false);
        return;
      }
      const r = await askAi<{ answer: string }>({ task: "chat", locale, turns: next });
      setTurns([...next, { role: "assistant", content: r.answer }]);
    } catch (e) {
      setTurns(turns); setQ(text);
      setError((e as Error).message === "limit" ? a.limit : a.failed);
    }
    setBusy(false);
  };

  return (
    <section className="panel assist">
      <h2>{a.helper}</h2>
      {turns.length === 0 && <div className="chips">{a.examples.map((x) => <button type="button" className="pill" key={x} onClick={() => send(x)}>{x}</button>)}</div>}
      <ul className="msgs" aria-live="polite">
        {turns.map((m, i) => <li key={i} className={m.role === "assistant" ? "host-m" : ""} dir="auto">{m.content}</li>)}
        {busy && <li className="host-m">{a.thinking}</li>}
      </ul>
      {error && <p className="warn" role="alert">{error}</p>}
      <form onSubmit={(e) => { e.preventDefault(); send(q); }}>
        <label className="in"><span className="sr">{a.question}</span><input value={q} maxLength={2000} placeholder={a.question} onChange={(e) => setQ(e.target.value)} /></label>
        <button className="btn" disabled={busy || !q.trim()}>{t.trips.send}</button>
      </form>
      {demo && <p className="note">{a.demo}</p>}
    </section>
  );
}
