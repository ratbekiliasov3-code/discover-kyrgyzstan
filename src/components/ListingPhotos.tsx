"use client";
import { asset } from "@/lib/base";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "./Providers";
import { AllI, ChevL, ChevR, CloseI } from "./Icons";
import { fill } from "@/i18n";

/** Index of the slide nearest to the scroll position of a horizontal scroll-snap track. */
function useTrack(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const onScroll = useCallback(() => {
    const el = ref.current;
    if (el) setI(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
  }, [count]);
  const go = useCallback((n: number) => {
    const el = ref.current;
    if (!el) return;
    const k = (n + count) % count;
    el.scrollTo({ left: k * el.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setI(k);
  }, [count]);
  return { ref, i, onScroll, go };
}

/** Full-screen viewer for every photo of a listing. */
function Viewer({ photos, start, title, onClose }: { photos: string[]; start: number; title: string; onClose: () => void }) {
  const { t } = useApp();
  const [i, setI] = useState(start);
  const box = useRef<HTMLDivElement>(null);
  const n = photos.length;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>(".gv-close")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") setI((k) => (k + 1) % n);
      else if (e.key === "ArrowLeft") setI((k) => (k - 1 + n) % n);
    };
    document.addEventListener("keydown", onKey);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = o; prev?.focus(); };
  }, [n, onClose]);
  return (
    <div className="gv" role="dialog" aria-modal="true" aria-label={`${title}: ${t.gal.photos}`} ref={box}>
      <div className="gv-bar">
        <span className="gv-n" aria-live="polite">{fill(t.gal.of, { n: i + 1, total: n })}</span>
        <button type="button" className="gv-close" onClick={onClose} aria-label={t.gal.close}><CloseI /></button>
      </div>
      <div className="gv-stage">
        <img src={photos[i]} alt={`${title}, ${fill(t.gal.of, { n: i + 1, total: n })}`} />
        {n > 1 && (
          <>
            <button type="button" className="gv-nav prev" aria-label={t.gal.prev} onClick={() => setI((i - 1 + n) % n)}><ChevL /></button>
            <button type="button" className="gv-nav next" aria-label={t.gal.next} onClick={() => setI((i + 1) % n)}><ChevR /></button>
          </>
        )}
      </div>
      <div className="gv-thumbs">
        {photos.map((src, k) => (
          <button key={src} type="button" aria-label={fill(t.gal.of, { n: k + 1, total: n })} aria-current={k === i || undefined} onClick={() => setI(k)}>
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Listing page: big photo on the left, 2×2 on the right; one swipeable photo on phones. */
export function ListingPhotos({ photos, title }: { photos: string[]; title: string }) {
  const { t } = useApp();
  const [open, setOpen] = useState<number | null>(null);
  const { ref, i, onScroll } = useTrack(photos.length);
  const close = useCallback(() => setOpen(null), []);
  if (!photos.length) return null;
  const grid = photos.slice(0, 5);
  return (
    <div className="lg">
      <div className={`lg-grid n${grid.length}`}>
        {grid.map((src, k) => (
          <button key={src} type="button" className={k === 0 ? "lg-main" : undefined} onClick={() => setOpen(k)} aria-label={fill(t.gal.of, { n: k + 1, total: photos.length })}>
            <img src={src} alt={k === 0 ? title : ""} fetchPriority={k === 0 ? "high" : undefined} />
          </button>
        ))}
      </div>
      <div className="lg-mob">
        <div className="g-track" ref={ref} onScroll={onScroll}>
          {photos.map((src, k) => (
            <button key={src} type="button" onClick={() => setOpen(k)} aria-label={fill(t.gal.of, { n: k + 1, total: photos.length })}>
              <img src={src} alt={k === 0 ? title : ""} loading={k === 0 ? undefined : "lazy"} />
            </button>
          ))}
        </div>
        {photos.length > 1 && <span className="lg-count" aria-hidden="true">{i + 1} / {photos.length}</span>}
      </div>
      {photos.some((p) => p.includes("/images/")) && <a className="note" href={asset("/images/CREDITS.md")} target="_blank" rel="noopener">{t.gal.src}</a>}
      {photos.length > 1 && <button type="button" className="lg-all" onClick={() => setOpen(0)}><AllI />{t.gal.all}</button>}
      {open !== null && <Viewer photos={photos} start={open} title={title} onClose={close} />}
    </div>
  );
}

/** Photo strip on a card: swipe on touch, arrows on hover, dots show the position. */
export function CardPhotos({ photos, href }: { photos: string[]; href: string }) {
  const { t } = useApp();
  const { ref, i, onScroll, go } = useTrack(photos.length);
  return (
    <div className="card-photo g-card">
      <div className="g-track" ref={ref} onScroll={onScroll}>
        {photos.map((src) => (
          <Link key={src} href={href} tabIndex={-1} aria-hidden="true">
            <img src={src} alt="" loading="lazy" draggable={false} />
          </Link>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button type="button" className="g-btn prev" aria-label={t.gal.prev} onClick={() => go(i - 1)}><ChevL /></button>
          <button type="button" className="g-btn next" aria-label={t.gal.next} onClick={() => go(i + 1)}><ChevR /></button>
          <span className="g-dots" aria-hidden="true">{photos.map((src, k) => <i key={src} className={k === i ? "on" : undefined} />)}</span>
        </>
      )}
    </div>
  );
}
