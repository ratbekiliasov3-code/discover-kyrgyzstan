"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { AllI, BizI, CloseI, HeartI, HelpI, OutI, TripI, UserI } from "./Icons";
import { ACC } from "@/i18n/acc";
import { SUPPORT } from "@/i18n/support";
import { NOTE } from "@/i18n/note";
import { ADM } from "@/i18n/adm";
import { getBookings, getListing, getNotes, loadNotes, readNotes, updateProfile } from "@/lib/api";
import type { Booking, Note } from "@/lib/types";
import { href } from "@/i18n";

/** A round letter in the header that opens the account panel. */
export function AccountMenu() {
  const { locale, t, user, saved, signIn, signOut } = useApp();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [trips, setTrips] = useState<Booking[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => { if (user) loadNotes(user.email).then(setNotes); }, [user, path, open]);
  const [edit, setEdit] = useState<{ name: string; phone: string } | null>(null);
  const close = useCallback(() => setEdit(null), []);

  // Read again on every opening, so a fresh booking is there.
  useEffect(() => {
    if (!open || !user) return;
    const d = new Date();
    const today = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    getBookings(user.email)
      .then((all) => setTrips(all.filter((b) => b.date >= today && (b.status === "sent" || b.status === "confirmed")).sort((a, b) => a.date.localeCompare(b.date))))
      .catch(() => setTrips([]));
  }, [open, user]);

  useEffect(() => setOpen(false), [path]);
  // While the drawer is open the page behind it does not scroll.
  useEffect(() => {
    if (!open) return;
    const trigger = ref.current?.querySelector("button");
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger?.focus(); } };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [open]);

  if (!user) return null;
  const a = ACC[locale];
  const nt = NOTE[locale];
  const unread = notes.filter((n) => !n.read).length;
  const name = user.business || user.name;
  const partner = user.role === "partner";
  const next = trips[0];
  const nextTitle = next && getListing(next.listingId)?.title[locale];
  const day = next && new Date(next.date + "T00:00").toLocaleDateString(locale === "en" ? "en-GB" : locale === "ky" ? "ky-KG" : "ru-RU", { day: "numeric", month: "long" });
  const item = (to: string, icon: React.ReactNode, label: string, count?: number) => (
    <Link href={href(locale, to)} onClick={() => setOpen(false)}>{icon}<span>{label}</span>{!!count && <em>{count}</em>}</Link>
  );
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit?.name.trim()) return;
    signIn(await updateProfile({ ...user, name: edit.name.trim(), phone: edit.phone.trim() || undefined }));
    setEdit(null);
  };

  return (
    <div className="acc" ref={ref}>
      <button type="button" className="acc-b" aria-expanded={open} aria-label={name} onClick={() => setOpen(!open)}>{name[0]?.toUpperCase()}{unread > 0 && <i className="acc-dot" aria-label={`${nt.title}: ${unread}`} />}</button>
      {open && createPortal(
        <div className="acc-scrim" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
        <div className="acc-p" role="dialog" aria-modal="true" aria-label={name}>
          <button type="button" className="acc-x" autoFocus aria-label={a.close} onClick={() => setOpen(false)}><CloseI /></button>
          <div className="acc-h">
            <i aria-hidden="true">{name[0]?.toUpperCase()}</i>
            <div><b>{name}</b><span>{user.email}</span><span>{user.staff ? ADM[locale].tabs.title : partner ? a.partner : a.traveller}</span></div>
          </div>
          {next && nextTitle ? (
            <Link className="acc-next" href={href(locale, "/bookings")} onClick={() => setOpen(false)}><small>{a.next} · {day}</small><b>{nextTitle}</b></Link>
          ) : (
            <Link className="acc-next" href={href(locale, "/explore")} onClick={() => setOpen(false)}><small>{a.none}</small><b>{a.find}</b></Link>
          )}
          {notes.length > 0 && (
            <div className="acc-g acc-n">
              <p className="acc-nh"><b>{nt.title}</b>{unread > 0 && <button type="button" onClick={() => { readNotes(user.email); setNotes(getNotes(user.email)); }}>{nt.read}</button>}</p>
              {notes.slice(0, 4).map((n) => (
                <p key={n.code + n.kind} className={n.read ? "" : "unread"}>{nt[n.kind].replace("{name}", getListing(n.listingId)?.title[locale] ?? "")}<small>{nt.mail} · {new Date(n.at).toLocaleDateString(locale === "ru" ? "ru-RU" : "en-GB")}</small></p>
              ))}
            </div>
          )}
          <div className="acc-g">
            {user.staff && item("/admin", <AllI />, ADM[locale].tabs.title)}
            {partner && item("/partner", <AllI />, t.nav.dashboard)}
            {partner && item("/partner/new", <BizI />, t.partner.add)}
            {item("/bookings", <TripI />, t.nav.bookings, trips.length)}
            {item("/saved", <HeartI />, t.nav.saved, saved.size)}
            <button type="button" onClick={() => { setOpen(false); setEdit({ name: user.name, phone: user.phone ?? "" }); }}><UserI /><span>{a.profile}</span></button>
          </div>
          <div className="acc-g">
            {!partner && item("/register?role=partner", <BizI />, a.list)}
            {item("/help", <HelpI />, SUPPORT[locale].title)}
          </div>
          <div className="acc-g acc-end">
            <button type="button" className="acc-out" onClick={() => { setOpen(false); signOut(); router.push(href(locale)); }}><OutI /><span>{t.nav.logout}</span></button>
          </div>
        </div>
        </div>,
        document.body,
      )}
      {edit && createPortal(
        <Modal open onClose={close} labelledBy="acc-t">
          <form className="acc-f" onSubmit={save}>
            <h2 id="acc-t">{a.profile}</h2>
            <label className="in"><span>{a.name}</span><input autoComplete="name" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="in"><span>{a.phone}</span><input type="tel" autoComplete="tel" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
            <p className="note">{a.note}</p>
            <div><button className="btn" type="submit">{a.save}</button><button className="btn ghost" type="button" onClick={close}>{a.cancel}</button></div>
          </form>
        </Modal>,
        document.body,
      )}
    </div>
  );
}
