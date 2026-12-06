"use client";
import { useEffect, useRef, useState } from "react";

/** Horizontal scroll row with round prev/next buttons on the edges. */
export function Rail({ className, label, children }: { className: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [can, setCan] = useState({ l: false, r: true });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => setCan({ l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
    upd();
    el.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    return () => { el.removeEventListener("scroll", upd); window.removeEventListener("resize", upd); };
  }, []);
  const go = (d: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: d * Math.max(280, el.clientWidth * 0.7), behavior: "smooth" });
  };
  return (
    <div className="rail">
      <div ref={ref} className={className} role="list" aria-label={label}>{children}</div>
      <button type="button" className="rail-b prev" hidden={!can.l} aria-label="←" onClick={() => go(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <button type="button" className="rail-b next" hidden={!can.r} aria-label="→" onClick={() => go(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
    </div>
  );
}
