"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "./Providers";
import { CloseI } from "./Icons";
import { LISTINGS } from "@/lib/data";
import { PLACES, type Place } from "@/lib/places";
import { askAi, useAiEnabled } from "@/lib/ai";
import { HELPER, INTENTS, INTEREST_WORDS, PLACE_WORDS, type Intent } from "@/i18n/helper";
import { KGS_PER_USD, fill, href, money } from "@/i18n";
import { storage } from "@/lib/storage";
import type { Listing, Locale } from "@/lib/types";

type Go = { label: string; to?: string; form?: boolean };
type Block = { p: string } | { ul: string[] };
/** `raw` is what goes back to the model as conversation history. */
type Msg = { me?: boolean; body: Block[]; go?: Go[]; raw: string };
type Chip = "season" | "price" | "route" | "book";

const ChatI = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" strokeLinecap="round" />
  </svg>
);

const SOCIAL: Intent[] = ["greet", "thanks", "bye"];
const norm = (q: string) => ` ${q.toLowerCase().replace(/[?!.,;:()«»"]/g, " ").replace(/\s+/g, " ")} `;
/** Long stems match anywhere ("брон" in "забронировать"); short ones only at a word start, so "ат" never fires inside "рахмат". */
const hit = (s: string, stem: string) => (/[\u4e00-\u9fff]/.test(stem) ? s.includes(stem) : stem.trim().length <= 3 ? s.includes(` ${stem.trimStart()}`) : s.includes(stem));

/** Every intent the text hits, strongest first (score = total length of matched stems). */
function detect(q: string): Intent[] {
  const s = norm(q);
  return INTENTS
    .map(([intent, stems]) => [intent, stems.reduce((a, st) => (hit(s, st) ? a + st.length : a), 0)] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([i]) => i);
}

function findPlace(q: string): Place | undefined {
  const s = norm(q);
  return PLACES.find((p) => (PLACE_WORDS[p.slug] ?? []).some((w) => hit(s, w)) || Object.values(p.name).some((n) => s.includes(n.toLowerCase())));
}

const interests = (q: string) => { const s = norm(q); return INTEREST_WORDS.filter(([, ws]) => ws.some((w) => hit(s, w))).map(([tag]) => tag); };
const rank = (xs: Listing[]) => [...xs].sort((a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews));

/** [5,6,7,8] → "Jun–Sep"; gaps produce several ranges. */
function months(season: number[], names: string[], allYear: string) {
  if (season.length >= 12) return allYear;
  const m = [...season].sort((a, b) => a - b), out: string[] = [];
  for (let i = 0; i < m.length; i++) {
    let j = i;
    while (j + 1 < m.length && m[j + 1] === m[j] + 1) j++;
    out.push(i === j ? names[m[i]] : `${names[m[i]]}–${names[m[j]]}`);
    i = j;
  }
  return out.join(", ");
}

/** Model text → paragraphs and lists; [[listing-id]] and [[form]] tokens → buttons. */
function parse(text: string, locale: Locale, toListing: (l: Listing) => Go, form: Go): Pick<Msg, "body" | "go"> {
  const go: Go[] = [];
  const named = text.replace(/\[\[([a-z0-9-]+)\]\]/g, (_, id: string) => {
    if (id === "form") { if (!go.includes(form)) go.push(form); return ""; }
    const l = LISTINGS.find((x) => x.id === id);
    if (!l) return "";
    if (!go.some((g) => g.label === l.title[locale])) go.push(toListing(l));
    return locale === "en" ? `“${l.title[locale]}”` : `«${l.title[locale]}»`;
  });
  const body: Block[] = [];
  for (const line of named.replace(/\*\*/g, "").split("\n").map((x) => x.trim())) {
    if (!line) continue;
    const item = line.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
    const last = body[body.length - 1];
    if (item) { if (last && "ul" in last) last.ul.push(item[1]); else body.push({ ul: [item[1]] }); }
    else body.push({ p: line.replace(/^#+\s*/, "") });
  }
  return { body, go: [...go.filter((g) => !g.form).slice(0, 3), ...go.filter((g) => g.form)] };
}

export function Helper() {
  const { locale, t, currency } = useApp();
  const fmt = (usd: number) => money(usd, locale);
  // the same amount in the other currency
  const alt = (usd: number) => (currency === "USD" ? `≈ ${Math.round(usd * KGS_PER_USD).toLocaleString("ru-RU")} KGS` : `≈ $${usd}`);
  const aiOn = useAiEnabled();
  const h = HELPER[locale];
  const path = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState<Chip[]>([]);
  const [form, setForm] = useState(false);
  const [sent, setSent] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  // Bumped on every new conversation so a late reply to an old page is dropped.
  const seq = useRef(0);

  // What page are we on: an offer, a place, or anything else.
  const ctx = useMemo(() => {
    const [, , kind, id] = path.split("/");
    const listing = kind === "listing" ? LISTINGS.find((x) => x.id === id) : undefined;
    const place: Place | undefined = kind === "place" ? PLACES.find((p) => p.slug === id) : listing ? PLACES.find((p) => p.offers.includes(listing.id)) : undefined;
    return { listing, place, onListing: !!listing, onPlace: kind === "place" && !!place };
  }, [path]);

  // New page, new conversation.
  useEffect(() => { seq.current++; setMsgs([]); setForm(false); setSent(false); setBusy(false); setUsed([]); }, [path, locale]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const fine = window.matchMedia("(pointer:fine)").matches;
    if (fine) input.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs, form, busy]);

  const close = () => { setOpen(false); btn.current?.focus(); };

  const pl = (x: Listing) => `${x.title[locale]} · ${fmt(x.price)} ${t.units[x.unit]}`;
  const from = (xs: Listing[]) => fmt(Math.min(...xs.map((x) => x.price)));
  const toListing = (x: Listing): Go => ({ label: x.title[locale], to: href(locale, `/listing/${x.id}`) });
  const formGo: Go = { label: h.go.form, form: true };
  const exploreGo: Go = { label: h.go.explore, to: href(locale, "/explore") };
  const msg = (text: string[], list?: string[], go?: Go[]): Omit<Msg, "raw"> => ({ body: [...text.map((p) => ({ p })), ...(list?.length ? [{ ul: list }] : [])], go });

  /** One topic, answered from the catalog. `l` and `p` are the offer and place the question is about. */
  function topic(intent: Intent, l: Listing | undefined, p: Place | undefined, raw: string): Omit<Msg, "raw"> {
    const a = h.a;
    const offersAt = (pp: Place) => LISTINGS.filter((x) => pp.offers.includes(x.id));
    const placeGo: Go[] = p && !ctx.onPlace ? [{ label: h.go.place, to: href(locale, `/place/${p.slug}`) }] : [];
    const bookGo: Go[] = l && ctx.listing?.id === l.id ? [{ label: h.go.book, to: "#book" }] : l ? [toListing(l)] : [exploreGo];
    switch (intent) {
      case "season":
        if (l) return msg([fill(a.seasonL, { name: l.title[locale], months: months(l.season, t.months, t.common.allYear) })], undefined, placeGo);
        if (p) return msg([fill(a.seasonP, { name: p.name[locale], season: p.facts.season[locale] })], undefined, placeGo);
        return msg([a.seasonG], undefined, [exploreGo]);
      case "weather":
        return msg([...(p ? [fill(a.seasonP, { name: p.name[locale], season: p.facts.season[locale] })] : []), a.wx], undefined, placeGo);
      case "price":
      case "pay": {
        const rate = fill(a.pay, { rate: KGS_PER_USD });
        if (l) {
          const text = [fill(a.priceL, { price: fmt(l.price), unit: t.units[l.unit], alt: alt(l.price) })];
          if (l.days) text.push(fill(a.days, { n: l.days }));
          if (l.stayIncl) text.push(a.stayIncl);
          if (intent === "pay") text.push(rate);
          return msg(text, undefined, bookGo);
        }
        if (p) { const xs = rank(offersAt(p)); return msg([fill(a.priceP, { name: p.name[locale], from: from(xs) })], xs.map(pl), xs.slice(0, 3).map(toListing)); }
        return msg([fill(a.priceG, { from: from(LISTINGS), tour: from(LISTINGS.filter((x) => x.cat === "tour")) }), rate], undefined, [exploreGo]);
      }
      case "included":
        if (l) return msg([fill(a.incL, { list: l.inc[locale].join(", ").toLowerCase() })], undefined, bookGo);
        if (p) { const xs = rank(offersAt(p)); return msg([fill(a.incP, { name: p.name[locale] })], xs.map(pl), xs.slice(0, 3).map(toListing)); }
        return msg([a.unknown], undefined, [exploreGo, formGo]);
      case "route":
        if (l?.itin) return msg([a.routeL], l.itin[locale].map((d, i) => `${fill(t.listing.day, { n: i + 1 })}. ${d}`), placeGo);
        if (l) return msg([fill(a.routeNone, { place: l.place[locale], region: t.regions[l.region] }), ...(p ? [fill(a.roadP, { road: p.facts.road[locale] })] : [])], undefined, placeGo);
        if (p) return msg([fill(a.roadP, { road: p.facts.road[locale] })], undefined, [{ label: h.go.planner, to: href(locale, "/planner") }]);
        return msg([a.routeG], undefined, [{ label: h.go.planner, to: href(locale, "/planner") }]);
      case "road": {
        const xs = LISTINGS.filter((x) => x.cat === "transfer" && (!p || x.region === p.region));
        return msg([...(p ? [fill(a.roadP, { road: p.facts.road[locale] })] : []), a.road], undefined, xs.length ? xs.map(toListing) : placeGo);
      }
      case "book":
        return msg([ctx.onListing ? a.book : a.bookG, a.cancel], undefined, bookGo);
      case "cancel":
        return msg([a.cancel], undefined, bookGo);
      case "transfer": {
        const xs = LISTINGS.filter((x) => x.cat === "transfer");
        return msg([a.transfer], xs.map(pl), xs.map(toListing));
      }
      case "stay": {
        const all = LISTINGS.filter((x) => x.cat === "stay" || (x.cat === "tour" && x.stayIncl));
        const region = l?.region ?? p?.region;
        const near = region ? all.filter((x) => x.region === region) : [];
        const yurt = /юрт|yurt|боз үй/i.test(raw) || p?.slug === "song-kul";
        const pool = near.length ? near : all;
        const yurts = pool.filter((x) => x.tags.includes("nomad") || x.sc.it === "yurt" || x.sc.it === "yurts");
        const xs = rank(yurt && yurts.length ? yurts : pool);
        const base = msg([a.stay], xs.map(pl), xs.slice(0, 3).map(toListing));
        return yurt ? { ...base, body: [{ p: a.yurt }, ...base.body] } : base;
      }
      case "contact":
        return msg([a.contact], undefined, [formGo]);
      default:
        return msg([a.unknown], undefined, [formGo]);
    }
  }

  /** The no-key answer: intents, places and interests found in the text, answered from the catalog. */
  function local(raw: string, forced?: Intent): Omit<Msg, "raw"> {
    const a = h.a;
    const intents = forced ? [forced] : detect(raw);
    let topical = intents.filter((i) => !SOCIAL.includes(i));
    // Lists of stays and transfers already carry prices; cancelling is part of the booking answer.
    if (topical.includes("stay") || topical.includes("transfer")) topical = topical.filter((i) => i !== "price");
    if (topical.includes("cancel")) topical = topical.filter((i) => i !== "book");
    const named = findPlace(raw);
    const p = named ?? ctx.place;
    const l = named && named.slug !== ctx.place?.slug ? undefined : ctx.listing;

    if (topical.length) {
      const parts = topical.slice(0, 2).map((i) => topic(i, l, p, raw));
      const go: Go[] = [];
      for (const g of parts.flatMap((x) => x.go ?? [])) if (!go.some((y) => y.label === g.label)) go.push(g);
      return { body: parts.flatMap((x) => x.body), go: go.slice(0, 4) };
    }

    // No question word, but a place or an interest: show matching offers.
    const tags = interests(raw);
    if (tags.length || named) {
      let xs = LISTINGS.filter((x) => !tags.length || tags.some((tg) => x.tags.includes(tg as Listing["tags"][number])));
      if (named) { const here = xs.filter((x) => named.offers.includes(x.id) || x.region === named.region); xs = here.length ? here : xs; }
      xs = rank(xs).slice(0, 4);
      if (xs.length) {
        const text = named ? [fill(a.foundAt, { name: named.name[locale] })] : [a.found];
        const extra = named && !tags.length ? [`${named.short[locale]}. ${named.facts.season[locale]}.`] : [];
        return msg([...extra, ...text], xs.map(pl), [...xs.slice(0, 3).map(toListing), ...(named ? [{ label: h.go.place, to: href(locale, `/place/${named.slug}`) }] : [])]);
      }
    }

    if (intents.includes("thanks")) return msg([a.thanks]);
    if (intents.includes("bye")) return msg([a.bye]);
    if (intents.includes("greet")) return msg([a.greet, fill(a.more, { cur: currency })]);
    const words = raw.trim().split(/\s+/).length;
    // One or two unknown words are probably a name or a place: offer a catalog search for them.
    const search: Go[] = words <= 3 ? [{ label: fill(h.go.search, { q: raw.trim().slice(0, 40) }), to: href(locale, `/explore?q=${encodeURIComponent(raw.trim().slice(0, 80))}`) }] : [];
    return msg([a.unknown], undefined, [...search, formGo]);
  }

  async function remote(history: Msg[], n: number): Promise<Omit<Msg, "raw"> | null> {
    if (!aiOn) return null;
    try {
      const r = await askAi<{ answer: string }>({ task: "chat", locale, turns: history.slice(-11).map((m) => ({ role: m.me ? "user" : "assistant", content: m.raw })) });
      return n === seq.current ? parse(r.answer, locale, toListing, formGo) : null;
    } catch {
      return null;
    }
  }

  async function ask(text: string, forced?: Intent) {
    const s = text.trim();
    if (!s || busy) return;
    const n = seq.current;
    const mine: Msg = { me: true, body: [{ p: s }], raw: s };
    const history = [...msgs, mine];
    setForm(false);
    setMsgs(history);
    setQ("");
    setBusy(true);
    const reply = (await remote(history, n)) ?? local(s, forced);
    if (n !== seq.current) return;
    const raw = reply.body.map((b) => ("p" in b ? b.p : b.ul.map((x) => `- ${x}`).join("\n"))).join("\n");
    setMsgs((m) => [...m, { ...reply, raw }]);
    setBusy(false);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const req = { name: String(d.get("name") || ""), contact: String(d.get("contact") || ""), msg: String(d.get("msg") || ""), page: path, at: new Date().toISOString() };
    storage.set("dk-requests", [...storage.get<unknown[]>("dk-requests", []), req]);
    setSent(true);
  }

  const chips = (Object.keys(h.chips) as Chip[]).filter((k) => !used.includes(k));
  const name = ctx.listing?.title[locale] ?? (ctx.onPlace ? ctx.place?.name[locale] : undefined);

  return (
    <>
      <button ref={btn} type="button" className="hp-btn" aria-expanded={open} aria-controls="hp" onClick={() => setOpen((o) => !o)} hidden={open}>
        <ChatI /><span>{h.open}</span>
      </button>
      {open && <div className="hp-scrim" onClick={close} aria-hidden="true" />}
      {open && (
        <section id="hp" className="hp" role="dialog" aria-label={h.title}>
          <header className="hp-h">
            <b>{h.title}</b>
            <button type="button" className="hp-x" onClick={close} aria-label={h.close}><CloseI /></button>
          </header>
          <div className="hp-log" ref={log} aria-live="polite">
            <p className="hp-m">{name ? fill(h.helloAt, { name }) : h.hello}</p>
            {msgs.map((m, i) => (
              <div key={i} className={m.me ? "hp-m me" : "hp-m"}>
                {m.body.map((b, j) => "p" in b ? <p key={j}>{b.p}</p> : <ul key={j}>{b.ul.map((x, k) => <li key={k}>{x}</li>)}</ul>)}
                {m.go && m.go.length > 0 && (
                  <p className="hp-go">
                    {m.go.map((g) => g.form
                      ? <button key={g.label} type="button" onClick={() => { setForm(true); setSent(false); }}>{g.label}</button>
                      : g.to?.startsWith("#")
                        ? <a key={g.label} href={g.to} onClick={() => setOpen(false)}>{g.label}</a>
                        : <Link key={g.label} href={g.to!} onClick={() => setOpen(false)}>{g.label}</Link>)}
                  </p>
                )}
              </div>
            ))}
            {busy && <p className="hp-m hp-typing" role="status">{h.typing}</p>}
            {form && (sent
              ? <div className="hp-m"><p>{h.form.sent}</p></div>
              : (
                <form className="hp-f" onSubmit={submit}>
                  <b>{h.form.h}</b>
                  <label>{h.form.name}<input name="name" required autoComplete="name" /></label>
                  <label>{h.form.contact}<input name="contact" required autoComplete="tel" /></label>
                  <label>{h.form.msg}<textarea name="msg" rows={3} defaultValue={name ? `${name}. ` : ""} /></label>
                  <span className="hp-fa"><button type="button" className="btn ghost" onClick={() => setForm(false)}>{h.form.back}</button><button className="btn">{h.form.send}</button></span>
                </form>
              ))}
          </div>
          {!busy && !form && chips.length > 0 && (
            <div className="hp-chips">
              {chips.map((k) => <button key={k} type="button" onClick={() => { setUsed((u) => [...u, k]); ask(h.chips[k], k); }}>{h.chips[k]}</button>)}
              {msgs.length > 0 && <button type="button" onClick={() => { setForm(true); setSent(false); }}>{h.go.form}</button>}
            </div>
          )}
          <form className="hp-in" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={h.ph} aria-label={h.ph} maxLength={500} />
            <button className="btn" disabled={!q.trim() || busy}>{h.send}</button>
          </form>
        </section>
      )}
    </>
  );
}
