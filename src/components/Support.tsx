"use client";
import { useState } from "react";
import { useApp } from "./Providers";
import { SUPPORT } from "@/i18n/support";
import { storage } from "@/lib/storage";

export function Support() {
  const { locale, user, ready } = useApp();
  const s = SUPPORT[locale];
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const get = (k: string) => String(d.get(k) || "").trim();
    // Same list as the requests left in the corner chat, shown in /admin.
    storage.set("dk-requests", [...storage.get<unknown[]>("dk-requests", []), { topic: get("topic"), name: get("name"), contact: get("contact"), msg: get("msg"), at: new Date().toISOString() }]);
    setSent(true);
  }

  return (
    <div className="wrap band sup">
      <h1 className="page-h">{s.title}</h1>
      <p className="mute">{s.sub}</p>
      {sent ? (
        <div className="sup-done" role="status">
          <b>{s.sent}</b>
          <p className="note">{s.note}</p>
          <button type="button" className="btn ghost" onClick={() => setSent(false)}>{s.again}</button>
        </div>
      ) : (
        // Remounted once the account is read, so name and email arrive filled in.
        <form className="sup-f" key={ready ? user?.email ?? "guest" : "wait"} onSubmit={submit}>
          <label className="in"><span>{s.topic}</span><select name="topic">{s.topics.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="in"><span>{s.name}</span><input name="name" required autoComplete="name" defaultValue={user?.name} /></label>
          <label className="in"><span>{s.contact}</span><input name="contact" required defaultValue={user?.email} /></label>
          <label className="in"><span>{s.msg}</span><textarea name="msg" required rows={5} /></label>
          <button className="btn" type="submit">{s.send}</button>
          <p className="note">{s.note}</p>
        </form>
      )}
      <h2>{s.faqH}</h2>
      {s.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </div>
  );
}
