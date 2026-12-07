"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./Providers";
import { href } from "@/i18n";

/** A round letter in the header that opens the account panel. */
export function AccountMenu() {
  const { locale, t, user, signOut } = useApp();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", esc); };
  }, [open]);

  if (!user) return null;
  const name = user.business || user.name;
  const links: [string, string][] = [
    ...(user.role === "partner" ? [["/partner", t.nav.dashboard], ["/partner/new", t.partner.add]] as [string, string][] : []),
    ["/bookings", t.nav.bookings],
    ["/saved", t.nav.saved],
    ["/help", t.more.help],
  ];

  return (
    <div className="acc" ref={ref}>
      <button type="button" className="acc-b" aria-expanded={open} aria-label={name} onClick={() => setOpen(!open)}>{name[0]?.toUpperCase()}</button>
      {open && (
        <div className="acc-p">
          <div className="acc-h"><b>{name}</b><span>{user.email}</span></div>
          {links.map(([to, label]) => <Link key={to} href={href(locale, to)} onClick={() => setOpen(false)}>{label}</Link>)}
          <button type="button" className="acc-out" onClick={() => { setOpen(false); signOut(); router.push(href(locale)); }}>{t.nav.logout}</button>
        </div>
      )}
    </div>
  );
}
