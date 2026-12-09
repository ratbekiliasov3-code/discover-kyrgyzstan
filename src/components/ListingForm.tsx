"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./Providers";
import { CatIcon, CheckBadge, Upload } from "./Icons";
import { DEMO_PARTNER } from "./AuthForm";
import { fill, href, money } from "@/i18n";
import { adminCreateListing, createPartnerListing, getPartnerListings, isPic, updatePartnerListing } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";
import { ADM } from "@/i18n/adm";
import { FIN2 } from "@/i18n/final";
import { OFFER } from "@/i18n/offer";
import { getCustomCats, loadSettings, type CustomCat } from "@/lib/admin";
import { shrinkImage } from "@/lib/image";
import { askAi, useAiEnabled } from "@/lib/ai";
import type { CancelRule, Category, Difficulty, ListingDraft, Region, Unit } from "@/lib/types";

const CATS: Category[] = ["tour", "stay", "guide", "transfer", "exp", "rent"];
const REGS: Region[] = ["issyk-kul", "naryn", "jalal-abad", "chuy"];
const UNITS: Unit[] = ["per_person", "per_night", "per_day", "per_car", "per_hour", "per_group"];
const LANGS = ["EN", "RU", "KG", "DE", "FR", "ZH", "AR", "UZ"];
const DEFAULT_UNIT: Record<Category, Unit> = { tour: "per_person", stay: "per_night", guide: "per_day", transfer: "per_car", exp: "per_person", rent: "per_day" };
/** Typical commission per category (business model: 5–20%). */
const COMMISSION: Record<Category, number> = { tour: 0.15, stay: 0.12, guide: 0.12, transfer: 0.08, exp: 0.15, rent: 0.1 };
type DocKey = "id" | "registration" | "licence" | "insurance";
const MAX_PHOTOS = 8;

const EMPTY: ListingDraft = {
  cat: "tour", titleEn: "", titleRu: "", region: "issyk-kul", place: "", descEn: "", descRu: "",
  includes: "", itinerary: "", price: 0, unit: "per_person", capacity: 8, season: [5, 6, 7, 8], languages: ["EN", "RU"], photos: [], docs: {},
};

interface Photo { name: string; url: string }

export function ListingForm() {
  const { locale, t, user, ready, signIn } = useApp();
  const f = t.form;
  const [step, setStep] = useState(0);
  const [maxSeen, setMaxSeen] = useState(0);
  const [d, setD] = useState<ListingDraft>(EMPTY);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [agree, setAgree] = useState(false);
  // the chosen document files, kept apart from the draft; with Supabase they go to the private bucket on save
  const [docFiles, setDocFiles] = useState<Partial<Record<DocKey, File>>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<"review" | "draft" | null>(null);
  const [over, setOver] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("edit");
  // An admin adds an offer in the name of a business and may hand it to a partner account.
  const asAdmin = hasSupabase && !!user?.staff && params.get("for") === "partner";
  const [onBehalf, setOnBehalf] = useState({ host: "", email: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const [customs, setCustoms] = useState<CustomCat[]>([]);
  useEffect(() => { loadSettings().then(() => setCustoms(getCustomCats())); }, []);

  useEffect(() => {
    if (!editId) { setEditing(null); return; }
    getPartnerListings().then((all) => {
      const found = all.find((x) => x.id === editId);
      if (!found) return;
      const { id, status: _s, createdAt: _c, reason: _r, host: _h, ...draft } = found;
      setD(draft);
      // Offers saved earlier kept only the file name.
      setPhotos(draft.photos.map((x, i) => (isPic(x) ? { name: `${i + 1}.jpg`, url: x } : { name: x, url: "" })));
      setEditing(id);
      setMaxSeen(5);
    });
  }, [editId]);

  const [full, setFull] = useState(false);
  const aiOn = useAiEnabled();
  const [notes, setNotes] = useState("");
  const [writing, setWriting] = useState(false);
  const [aiError, setAiError] = useState("");
  const writeForMe = async () => {
    setWriting(true); setAiError("");
    try {
      const r = await askAi<{ titleEn: string; titleRu: string; descEn: string; descRu: string; includes: string[] }>({ task: "describe", locale, category: d.cat, text: notes });
      setD((p) => ({ ...p, titleEn: r.titleEn, titleRu: r.titleRu, descEn: r.descEn, descRu: r.descRu, includes: r.includes.join("\n") || p.includes }));
    } catch (e) {
      setAiError((e as Error).message === "limit" ? t.ai.limit : t.ai.failed);
    }
    setWriting(false);
  };

  const set = <K extends keyof ListingDraft>(k: K, v: ListingDraft[K]) => setD((p) => ({ ...p, [k]: v }));
  const docRequired = (k: DocKey) => k === "id" || (k === "registration" && d.cat !== "guide") || (k === "licence" && d.cat === "tour");

  const errors = (s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (d.titleEn.trim().length < 10) e.titleEn = f.errTitle;
      if (d.titleRu.trim().length < 10) e.titleRu = f.errTitle;
      if (!d.place.trim()) e.place = f.required;
    }
    if (s === 1) {
      if (d.descEn.trim().length < 80) e.descEn = f.required;
      if (!d.includes.trim()) e.includes = f.required;
    }
    if (s === 2) {
      if (!(d.price > 0)) e.price = f.errPrice;
      if (!d.season.length) e.season = f.errSeason;
    }
    if (s === 3 && !photos.length) e.photos = f.required;
    if (s === 4) (["id", "registration", "licence", "insurance"] as DocKey[]).forEach((k) => { if (docRequired(k) && !d.docs[k]) e[k] = f.required; });
    if (s === 5 && !agree) e.agree = f.errAgree;
    return e;
  };
  const err = errors(step);
  const showErr = (k: string) => (tried ? err[k] : undefined);

  const go = (s: number) => {
    setStep(s);
    setMaxSeen((m) => Math.max(m, s));
    setTried(false);
    top.current?.scrollIntoView({ block: "start" });
  };
  const next = () => {
    if (Object.keys(err).length) { setTried(true); return; }
    go(step + 1);
  };

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const ok = [...files].filter((x) => /^image\/(jpeg|png|webp)$/.test(x.type)).slice(0, MAX_PHOTOS - photos.length);
    for (const file of ok) {
      try {
        const url = await shrinkImage(file);
        setPhotos((p) => (p.length < MAX_PHOTOS ? [...p, { name: file.name, url }] : p));
      } catch {} // a broken file is skipped
    }
  };
  const removePhoto = (i: number) => setPhotos((p) => p.filter((_, j) => j !== i));
  const makeCover = (i: number) => setPhotos((p) => [p[i], ...p.filter((_, j) => j !== i)]);

  const submit = async (status: "review" | "draft") => {
    if (status === "review") {
      const bad = [0, 1, 2, 3, 4, 5].find((s) => Object.keys(errors(s)).length);
      if (bad !== undefined) { go(bad); setTried(true); return; }
    }
    setBusy(true);
    const draft = { ...d, photos: photos.map((p) => p.url || p.name) };
    setFull(false);
    try {
      if (editing) await updatePartnerListing(editing, draft, status, docFiles);
      else if (asAdmin) await adminCreateListing(draft, onBehalf.host, onBehalf.email);
      else await createPartnerListing(draft, status, docFiles);
    } catch {
      setBusy(false);
      setFull(true);
      return;
    }
    setBusy(false);
    setSent(status);
    window.scrollTo(0, 0);
  };

  if (!ready) return <div className="wrap band" style={{ minHeight: "60vh" }} />;
  if (!user || (user.role !== "partner" && !asAdmin)) {
    return (
      <div className="wrap band"><div className="guard">
        <h1 className="page-h">{f.title}</h1><p className="lead mute">{t.partner.guardP}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link className="btn" href={href(locale, "/register?role=partner")}>{t.home.bizBtn}</Link>
          {!hasSupabase && <button className="btn ghost" onClick={() => signIn(DEMO_PARTNER)}>{t.partner.demo}</button>}
        </div>
      </div></div>
    );
  }

  if (sent) {
    return (
      <div className="wrap band"><div className="guard">
        <div className="ok" style={{ width: 64, height: 64, borderRadius: "50%", display: "grid", placeItems: "center", background: "color-mix(in srgb,var(--ok) 18%,transparent)" }}>
          <svg width="32" height="32" viewBox="0 0 20 20" fill="var(--ok)"><path d="M8 14.2 3.8 10l1.4-1.4L8 11.4l6.8-6.8 1.4 1.4z" /></svg>
        </div>
        <h1 className="page-h">{sent === "review" ? f.successH : t.partner.draft}</h1>
        <p className="lead mute">{sent === "review" ? f.successP : (locale === "en" ? d.titleEn : d.titleRu) || f.title}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <Link className="btn" href={href(locale, asAdmin ? "/admin" : "/partner")}>{f.toDash}</Link>
          <button className="btn ghost" onClick={() => { setD(EMPTY); setPhotos([]); setAgree(false); setSent(null); setStep(0); setMaxSeen(0); setEditing(null); router.replace(href(locale, asAdmin ? "/partner/new?for=partner" : "/partner/new")); }}>{f.another}</button>
        </div>
        {!hasSupabase && <p className="note">{f.proto}</p>}
      </div></div>
    );
  }

  const input = (k: "titleEn" | "titleRu" | "place", label: string, hint?: string, ph?: string) => (
    <label className="in" data-err={!!showErr(k)}>
      <span>{label}</span>
      <input value={d[k]} placeholder={ph} onChange={(e) => set(k, e.target.value)} aria-invalid={!!showErr(k)} />
      {showErr(k) ? <span className="err">{showErr(k)}</span> : hint && <span className="hint">{hint}</span>}
    </label>
  );
  const area = (k: "descEn" | "descRu" | "includes" | "itinerary", label: string, hint: string, opt = false) => (
    <label className="in" data-err={!!showErr(k)}>
      <span>{label}{opt && <span className="mute" style={{ fontWeight: 400 }}> · {f.optional}</span>}</span>
      <textarea value={d[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!showErr(k)} />
      {showErr(k) ? <span className="err">{showErr(k)}</span> : <span className="hint">{hint}{k.startsWith("desc") ? ` · ${d[k].length}` : ""}</span>}
    </label>
  );

  const rate = COMMISSION[d.cat], sample = d.price > 0 ? d.price : 100;
  const title = (locale === "en" ? d.titleEn : d.titleRu) || f.title;
  const docs: [DocKey, string][] = [["id", f.docId], ["registration", f.docReg], ["licence", f.docLic], ["insurance", f.docIns]];

  return (
    <div className="wrap band" style={{ paddingTop: 28 }} ref={top}>
      <div className="sh"><div><h1 className="page-h">{editing ? t.trips.editTitle : f.title}</h1><p className="mute">{f.sub}</p></div></div>
      <div className="wiz">
        <ol className="wsteps" aria-label={f.title}>
          {f.steps.map((s, i) => (
            <li key={s}>
              <button type="button" className={i < step ? "done" : ""} aria-current={i === step ? "step" : undefined} disabled={i > maxSeen} onClick={() => go(i)}>
                <b>{i < step ? "✓" : i + 1}</b>{s}
              </button>
            </li>
          ))}
        </ol>

        <form className="wbody" onSubmit={(e) => { e.preventDefault(); if (step < 5) next(); else submit("review"); }} noValidate>
          <h2>{f.steps[step]}</h2>

          {step === 0 && <>
            <fieldset className="fs"><legend className="in"><span>{f.category}</span></legend>
              <div className="catpick">
                {CATS.map((c) => (
                  <label key={c}><input type="radio" name="cat" checked={d.cat === c && !d.customCat} onChange={() => setD((p) => ({ ...p, cat: c, customCat: undefined, unit: DEFAULT_UNIT[c] }))} /><CatIcon cat={c} />{t.cats[c]}</label>
                ))}
                {customs.map((c) => (
                  <label key={c.id}><input type="radio" name="cat" checked={d.customCat === c.id} onChange={() => setD((p) => ({ ...p, cat: c.base, customCat: c.id, unit: DEFAULT_UNIT[c.base] }))} /><CatIcon cat={c.base} />{c.name[locale]}</label>
                ))}
              </div>
            </fieldset>
            {d.cat === "rent" && (
              <div className="row2">
                <label className="in"><span>{t.extra.rentWhat}</span>
                  <select value={d.kind ?? "car"} onChange={(e) => set("kind", e.target.value as "car" | "gear")}>
                    <option value="car">{t.extra.rentKinds.car}</option><option value="gear">{t.extra.rentKinds.gear}</option>
                  </select></label>
                <label className="in"><span>{t.extra.depositField}</span>
                  <input type="number" min={0} value={d.deposit || ""} onChange={(e) => set("deposit", Math.max(0, +e.target.value || 0))} /></label>
              </div>
            )}
            {input("titleEn", f.titleEn, f.titleHint)}
            {input("titleRu", f.titleRu)}
            <div className="row2">
              <label className="in"><span>{f.region}</span>
                <select value={d.region} onChange={(e) => set("region", e.target.value as Region)}>{REGS.map((r) => <option key={r} value={r}>{t.regions[r]}</option>)}</select></label>
              {input("place", f.place, undefined, f.placePh)}
            </div>
          </>}

          {step === 1 && <>
            {aiOn && (
              <div className="aibox panel">
                <label className="in"><span>{t.ai.notes}</span>
                  <textarea value={notes} maxLength={1500} placeholder={t.ai.notesPh} onChange={(e) => setNotes(e.target.value)} /></label>
                {aiError && <p className="warn" role="alert">{aiError}</p>}
                <div className="aibox-act"><button type="button" className="btn" disabled={writing || !notes.trim()} onClick={writeForMe}>{writing ? t.ai.thinking : t.ai.write}</button></div>
                <p className="note" style={{ margin: 0 }}>{t.ai.writeNote}</p>
              </div>
            )}
            {area("descEn", f.descEn, f.descHint)}
            {area("descRu", f.descRu, f.descHint, true)}
            {area("includes", f.includes, f.includesHint)}
            {(d.cat === "tour" || d.format === "package") && area("itinerary", f.itinerary, f.itineraryHint, true)}
          </>}

          {step === 2 && <>
            <div className="row2">
              <label className="in" data-err={!!showErr("price")}><span>{f.price}</span>
                <input type="number" min={1} inputMode="decimal" value={d.price || ""} onChange={(e) => set("price", +e.target.value)} aria-invalid={!!showErr("price")} />
                {showErr("price") && <span className="err">{showErr("price")}</span>}</label>
              <label className="in"><span>{f.unit}</span>
                <select value={d.unit} onChange={(e) => set("unit", e.target.value as Unit)}>{UNITS.map((u) => <option key={u} value={u}>{t.units[u]}</option>)}</select></label>
            </div>
            <p className="calc">{fill(f.commission, { c: `${Math.round(rate * 100)}%`, sum: money(sample, locale), p: money(sample * (1 - rate), locale) })}</p>
            <label className="in" style={{ maxWidth: 260 }}><span>{f.capacity}</span>
              <input type="number" min={1} max={50} value={d.capacity} onChange={(e) => set("capacity", Math.max(1, +e.target.value || 1))} /></label>
            <div className="row2">
              <label className="in"><span>{FIN2[locale].rule}</span>
                <select value={d.cancel ?? "moderate"} onChange={(e) => set("cancel", e.target.value as CancelRule)}>
                  {(["flexible", "moderate", "strict"] as CancelRule[]).map((r) => <option key={r} value={r}>{FIN2[locale].ruleName[r]}</option>)}</select>
                <small className="mute">{FIN2[locale].ruleText[d.cancel ?? "moderate"]}</small></label>
              {d.cat === "tour" && (
                <label className="in"><span>{FIN2[locale].difficulty}</span>
                  <select value={d.difficulty ?? ""} onChange={(e) => set("difficulty", (e.target.value || undefined) as Difficulty | undefined)}>
                    <option value="">—</option>
                    {(["easy", "moderate", "hard"] as Difficulty[]).map((x) => <option key={x} value={x}>{FIN2[locale].diff[x]}</option>)}</select></label>
              )}
            </div>
            {d.cat === "stay" && (
              <div className="row2">
                <label className="in"><span>{FIN2[locale].roomType}</span>
                  <input value={d.roomType ?? ""} placeholder={FIN2[locale].roomTypePh} onChange={(e) => set("roomType", e.target.value || undefined)} /></label>
                <label className="in"><span>{FIN2[locale].rooms}</span>
                  <input type="number" min={1} max={200} value={d.rooms || ""} onChange={(e) => set("rooms", +e.target.value ? Math.max(1, +e.target.value) : undefined)} /></label>
              </div>
            )}
            <details className="more-f" open={!!(d.format || d.kid || d.spots || d.groupMin || d.extras || d.seasonal)}>
              <summary>{OFFER[locale].form.more}</summary>
              <div className="row2">
                <label className="in"><span>{OFFER[locale].form.format}</span>
                  <select value={d.format ?? ""} onChange={(e) => set("format", e.target.value ? "package" : undefined)}>
                    <option value="">{OFFER[locale].form.single}</option><option value="package">{OFFER[locale].form.pack}</option>
                  </select></label>
                <label className="in"><span>{OFFER[locale].form.groupMin}</span>
                  <input type="number" min={1} max={d.capacity} value={d.groupMin || ""} onChange={(e) => set("groupMin", Math.max(1, +e.target.value || 1))} /></label>
              </div>
              {d.format === "package" && <p className="note">{OFFER[locale].form.packHint}</p>}
              <div className="row2">
                <label className="in"><span>{OFFER[locale].form.kid}</span>
                  <input type="number" min={10} max={100} value={d.kid || ""} onChange={(e) => set("kid", +e.target.value ? Math.min(100, Math.max(10, +e.target.value)) : undefined)} /></label>
                <label className="in"><span>{OFFER[locale].form.spots}</span>
                  <input type="number" min={1} value={d.spots || ""} onChange={(e) => set("spots", +e.target.value ? Math.max(1, +e.target.value) : undefined)} /></label>
              </div>
              <label className="in"><span>{OFFER[locale].form.excludes}</span><textarea value={d.excludes ?? ""} onChange={(e) => set("excludes", e.target.value)} /></label>
              <label className="in"><span>{OFFER[locale].form.extras}</span><textarea value={d.extras ?? ""} placeholder={OFFER[locale].form.extrasPh} onChange={(e) => set("extras", e.target.value)} /></label>
              <label className="in"><span>{OFFER[locale].form.seasonal}</span><textarea value={d.seasonal ?? ""} placeholder={OFFER[locale].form.seasonalPh} onChange={(e) => set("seasonal", e.target.value)} /></label>
            </details>
            <fieldset className="fs in" data-err={!!showErr("season")}><legend><span style={{ fontWeight: 600 }}>{f.season}</span></legend>
              <div className="months">
                {t.months.map((m, i) => (
                  <button type="button" key={m} className="pill" aria-pressed={d.season.includes(i)}
                    onClick={() => set("season", d.season.includes(i) ? d.season.filter((x) => x !== i) : [...d.season, i].sort((a, b) => a - b))}>{m}</button>
                ))}
              </div>
              <label className="check" style={{ marginTop: 8 }}><input type="checkbox" checked={d.season.length === 12} onChange={(e) => set("season", e.target.checked ? [...Array(12).keys()] : [])} />{f.allYear}</label>
              {showErr("season") && <span className="err">{showErr("season")}</span>}
            </fieldset>
            <fieldset className="fs"><legend><span style={{ fontWeight: 600 }}>{f.languages}</span></legend>
              <div className="chips">{LANGS.map((l) => (
                <button type="button" key={l} className="pill" aria-pressed={d.languages.includes(l)}
                  onClick={() => set("languages", d.languages.includes(l) ? d.languages.filter((x) => x !== l) : [...d.languages, l])}>{l}</button>
              ))}</div>
            </fieldset>
          </>}

          {step === 3 && <>
            <p className="mute" style={{ margin: 0 }}>{f.photosHint}</p>
            <div className={`drop ${over ? "over" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}>
              <Upload />
              <span className="btn ghost filebtn">{f.choose}<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} disabled={photos.length >= MAX_PHOTOS} aria-label={f.choose} /></span>
              <span className="mute">{f.drop} · {photos.length}/{MAX_PHOTOS}</span>
            </div>
            {showErr("photos") && <span className="err" style={{ color: "var(--red)" }}>{showErr("photos")}</span>}
            {photos.length > 0 && (
              <div className="thumbs">
                {photos.map((p, i) => (
                  <div className="thumb" key={i + p.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.url ? <img src={p.url} alt={p.name} onClick={() => makeCover(i)} /> : <span className="thumb-n" onClick={() => makeCover(i)}>{p.name}</span>}
                    {i === 0 && <span className="tag">{f.cover}</span>}
                    <button type="button" aria-label={`${f.remove}: ${p.name}`} onClick={() => removePhoto(i)}>×</button>
                  </div>
                ))}
              </div>
            )}
          </>}

          {step === 4 && <>
            <p className="mute" style={{ margin: 0 }}>{f.docsHint}</p>
            <div className="docs">
              {docs.map(([k, label]) => (
                <div className="doc" key={k} style={showErr(k) ? { borderColor: "var(--red)" } : undefined}>
                  <div>
                    <b>{label}</b>{!docRequired(k) && <span className="mute"> · {f.optional}</span>}
                    {d.docs[k] ? <small className="ok-t"><CheckBadge style={{ width: 14, height: 14, verticalAlign: -2 }} /> {f.uploaded}: {d.docs[k]}</small>
                      : showErr(k) ? <small style={{ color: "var(--red)" }}>{showErr(k)}</small> : <small>PDF, JPG, PNG</small>}
                  </div>
                  <span className="btn ghost sm filebtn">{d.docs[k] ? f.replace : f.upload}
                    <input type="file" accept="application/pdf,image/jpeg,image/png" aria-label={`${f.upload}: ${label}`}
                      onChange={(e) => { const file = e.target.files?.[0]; if (file) { set("docs", { ...d.docs, [k]: file.name }); setDocFiles((p) => ({ ...p, [k]: file })); } }} /></span>
                </div>
              ))}
            </div>
          </>}

          {step === 5 && <>
            <dl className="rv">
              <dt>{f.category}</dt><dd>{t.cats[d.cat]}</dd>
              <dt>{f.titleEn}</dt><dd>{d.titleEn}</dd>
              <dt>{f.titleRu}</dt><dd>{d.titleRu}</dd>
              <dt>{f.place}</dt><dd>{d.place}, {t.regionShort[d.region]}</dd>
              <dt>{f.price}</dt><dd>{money(d.price, locale)} {t.units[d.unit]} · {f.capacity}: {d.capacity}</dd>
              <dt>{f.season}</dt><dd>{d.season.length === 12 ? f.allYear : d.season.map((m) => t.months[m]).join(", ")}</dd>
              <dt>{f.languages}</dt><dd>{d.languages.join(", ") || "—"}</dd>
              <dt>{f.includes}</dt><dd>{d.includes.split("\n").filter(Boolean).join(" · ")}</dd>
              <dt>{f.photos}</dt><dd>{photos.length}</dd>
              <dt>{f.steps[4]}</dt><dd>{Object.values(d.docs).filter(Boolean).length} / 4</dd>
            </dl>
            {asAdmin && (
              <>
                <label className="in"><span>{ADM[locale].onBehalfHost}</span><input value={onBehalf.host} onChange={(e) => setOnBehalf({ ...onBehalf, host: e.target.value })} /></label>
                <label className="in"><span>{ADM[locale].onBehalfEmail}</span><input type="email" value={onBehalf.email} onChange={(e) => setOnBehalf({ ...onBehalf, email: e.target.value })} /></label>
              </>
            )}
            <div className="in" data-err={!!showErr("agree")}>
              <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />{f.agree}</label>
              {showErr("agree") && <span className="err">{showErr("agree")}</span>}
            </div>
          </>}

          <div className="wnav">
            <div>{step > 0 && <button type="button" className="btn ghost" onClick={() => go(step - 1)}>← {f.back}</button>}</div>
            <div>
              <button type="button" className="btn ghost" onClick={() => submit("draft")} disabled={busy}>{f.saveDraft}</button>
              <button type="submit" className="btn" disabled={busy}>{busy ? "…" : step < 5 ? `${f.next} →` : f.submit}</button>
              {full && <span role="alert" style={{ color: "var(--red)" }}>{hasSupabase ? t.extra.saveFail : t.extra.full}</span>}
            </div>
          </div>
          {!hasSupabase && <p className="note" style={{ margin: 0 }}>{f.proto}</p>}
        </form>

        <aside className="side">
          <span className="mute" style={{ fontSize: 14, fontWeight: 600 }}>{f.previewCard}</span>
          <article className="card">
            <div className="ph">
              {photos[0]?.url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photos[0].url} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                : <div className="scene" style={{ display: "grid", placeItems: "center", color: "var(--mute)" }}><CatIcon cat={d.cat} style={{ width: 48, height: 48 }} /></div>}
            </div>
            <div className="cb">
              <p className="meta">{t.cats[d.cat]} · {d.place || "—"}</p>
              <h3>{title}</h3>
              <p className="pr"><b>{d.price > 0 ? money(d.price, locale) : "$—"}</b> <span className="mute">{t.units[d.unit]}</span></p>
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}
