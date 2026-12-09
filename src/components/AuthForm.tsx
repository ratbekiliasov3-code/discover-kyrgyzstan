"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { fill, href } from "@/i18n";
import { login, register } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";
import type { User } from "@/lib/types";

type Mode = "login" | "register";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const DEMO_TRAVELLER: User = { name: "Laura", email: "laura@example.com", role: "traveller" };
export const DEMO_PARTNER: User = { name: "Bakyt", email: "partner@example.com", role: "partner", business: "Nomad Trails KG" };

export function AuthForm({ mode }: { mode: Mode }) {
  const { locale, t, signIn } = useApp();
  const a = t.auth;
  const router = useRouter();
  const sp = useSearchParams();
  const [role, setRole] = useState<User["role"]>("traveller");
  const [v, setV] = useState({ name: "", business: "", phone: "", email: "", password: "", agree: false });
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => { if (sp.get("role") === "partner") setRole("partner"); }, [sp]);

  const errs: Partial<Record<keyof typeof v, string>> = {};
  if (!EMAIL.test(v.email)) errs.email = a.errEmail;
  if (v.password.length < 8) errs.password = a.errPassword;
  if (mode === "register") {
    if (!v.name.trim()) errs.name = a.errName;
    if (role === "partner" && !v.business.trim()) errs.business = a.errBusiness;
    if (!v.agree) errs.agree = a.errAgree;
  }
  const show = (k: keyof typeof v) => (touched ? errs[k] : undefined);

  const done = (u: User) => {
    signIn(u);
    router.push(sp.get("next") || href(locale, u.role === "partner" ? "/partner" : "/explore"));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errs).length) {
      document.querySelector<HTMLElement>("[data-err=true] input")?.focus();
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const u = mode === "login" ? await login(v.email, v.password) : await register({ name: v.name, email: v.email, password: v.password, role, business: role === "partner" ? v.business : undefined, phone: v.phone });
      if ("pending" in u && u.pending) setSent(true);
      else done(u);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setMsg(code === "exists" ? a.errExists : code === "confirm" ? a.errConfirm : a.errAuth);
    } finally {
      setBusy(false);
    }
  };

  const field = (k: "name" | "business" | "phone" | "email", label: string, type = "text", auto?: string) => (
    <label className="in" data-err={!!show(k)}>
      <span>{label}</span>
      <input type={type} autoComplete={auto} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-invalid={!!show(k)} />
      {show(k) && <span className="err">{show(k)}</span>}
    </label>
  );

  if (sent) {
    return (
      <div className="auth">
        <div className="auth-f">
          <div className="auth-sent">
            <h1>{a.sentH}</h1>
            <p className="mute" style={{ margin: "8px 0 0" }}>{fill(a.sentP, { email: v.email })}</p>
            <Link className="btn ghost" style={{ marginTop: 20 }} href={href(locale, "/login")}>{t.nav.login}</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth">
      <div className="auth-f">
        <form onSubmit={submit} noValidate>
          <div>
            <h1>{mode === "login" ? a.loginH : a.registerH}</h1>
            <p className="mute" style={{ margin: "8px 0 0" }}>{mode === "login" ? a.loginSub : a.registerSub}</p>
          </div>

          {mode === "register" && (
            <fieldset className="fs"><legend className="sr">{a.iam}</legend>
              <div className="roles">
                <label className="role"><input type="radio" name="role" checked={role === "traveller"} onChange={() => setRole("traveller")} /><b>{a.traveller}</b><small>{a.travellerHint}</small></label>
                <label className="role"><input type="radio" name="role" checked={role === "partner"} onChange={() => setRole("partner")} /><b>{a.partner}</b><small>{a.partnerHint}</small></label>
              </div>
            </fieldset>
          )}
          {mode === "register" && field("name", a.name, "text", "name")}
          {mode === "register" && role === "partner" && field("business", a.business, "text", "organization")}
          {mode === "register" && role === "partner" && field("phone", a.phone, "tel", "tel")}
          {field("email", a.email, "email", "email")}

          <label className="in" data-err={!!show("password")}>
            <span>{a.password}</span>
            <span className="pw">
              <input type={showPw ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={v.password}
                onChange={(e) => setV({ ...v, password: e.target.value })} aria-invalid={!!show("password")} />
              <button type="button" onClick={() => setShowPw(!showPw)}>{showPw ? a.hide : a.show}</button>
            </span>
            {show("password") ? <span className="err">{show("password")}</span> : mode === "register" && <span className="hint">{a.errPassword}</span>}
          </label>

          {mode === "login" && <Link className="alt" style={{ textAlign: "right", margin: "-6px 0 0" }} href={href(locale, "/forgot")}>{a.forgot}</Link>}
          {mode === "register" && (
            <div className="in" data-err={!!show("agree")}>
              <label className="check"><input type="checkbox" checked={v.agree} onChange={(e) => setV({ ...v, agree: e.target.checked })} />{a.agree}</label>
              {show("agree") && <span className="err">{show("agree")}</span>}
            </div>
          )}

          {msg && <p className="err" role="alert" style={{ margin: 0 }}>{msg}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ minHeight: 52 }}>{busy ? "…" : mode === "login" ? a.submitLogin : a.submitRegister}</button>
          <p className="alt">
            {mode === "login" ? a.noAccount : a.haveAccount}{" "}
            <Link href={href(locale, mode === "login" ? "/register" : "/login")}>{mode === "login" ? t.nav.register : t.nav.login}</Link>
          </p>
          {!hasSupabase && (<>
            <div className="or">{a.or}</div>
            <div className="demo">
              <button type="button" className="btn ghost" onClick={() => done(DEMO_TRAVELLER)}>{a.demoTraveller}</button>
              <button type="button" className="btn ghost" onClick={() => done(DEMO_PARTNER)}>{a.demoPartner}</button>
            </div>
            <p className="note" style={{ textAlign: "center", margin: 0 }}>{a.proto}</p>
          </>)}
        </form>
      </div>
    </div>
  );
}
