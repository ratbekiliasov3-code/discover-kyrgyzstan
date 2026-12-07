"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { formatDate } from "@/i18n";
import { getMessages, getReviews, sendMessage } from "@/lib/api";
import type { Message, Review } from "@/lib/types";

export function ContactHost({ id, host }: { id: string; host: string }) {
  const { locale, t, user, ready } = useApp();
  const s = t.trips;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sent, setSent] = useState<Message[]>([]);

  useEffect(() => { if (ready) getMessages(id, user?.email).then(setSent); }, [id, user, ready]);
  const close = useCallback(() => setOpen(false), []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const m = await sendMessage(id, text.trim(), user?.email);
    setSent((p) => [...p, m]);
    setText("");
  };

  return (
    <>
      <button className="btn ghost" style={{ marginTop: 14 }} onClick={() => setOpen(true)}>{s.write}</button>
      <Modal open={open} onClose={close} labelledBy="msg">
        <form onSubmit={send} className="mform">
          <h2 id="msg" style={{ fontSize: 22 }}>{host}</h2>
          {sent.length > 0 && (
            <div><b>{t.extra.chat}</b><ul className="msgs">{sent.map((m) => (
              <li key={m.createdAt} className={m.fromHost ? "host-m" : ""}>{m.fromHost && <b>{host}: </b>}{m.text}<small>{formatDate(m.createdAt.slice(0, 10), locale)}</small></li>
            ))}</ul></div>
          )}
          <label className="in"><span>{s.message}</span>
            <textarea value={text} placeholder={s.messagePh} onChange={(e) => setText(e.target.value)} /></label>
          <p className="proto" style={{ margin: 0 }}>{s.messageProto}</p>
          <div className="mrow">
            <button type="button" className="btn ghost" onClick={close}>{t.modal.close}</button>
            <button className="btn" disabled={!text.trim()}>{s.send}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

/** Reviews written in this browser, shown above the sample ones. */
export function UserReviews({ id }: { id: string }) {
  const { locale, t } = useApp();
  const [list, setList] = useState<Review[]>([]);
  useEffect(() => { getReviews(id).then(setList); }, [id]);
  return (
    <>
      {list.map((r) => (
        <div className="panel" key={r.code}><b>{r.name}</b> <span className="star">{"★".repeat(r.rating)}</span>
          <div className="vr">{t.listing.verifiedBooking} · {formatDate(r.createdAt.slice(0, 10), locale)}</div><p>{r.text}</p></div>
      ))}
    </>
  );
}
