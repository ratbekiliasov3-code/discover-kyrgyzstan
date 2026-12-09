"use client";
import { asset } from "@/lib/base";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { fill, href } from "@/i18n";
import { hasRecoverySession, resetPassword, setNewPassword } from "@/lib/api";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "Forgot password" (ask for the email) and "New password" (opened from the emailed link). */
export function PasswordForm({ mode }: { mode: "forgot" | "reset" }) {
  const { locale, t } = useApp();
  const a = t.auth;
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [link, setLink] = useState<"checking" | "ok" | "bad">("checking");

  useEffect(() => {
    if (mode === "reset") hasRecoverySession().then((ok) => setLink(ok ? "ok" : "bad"));
  }, [mode]);

  const err = mode === "forgot" ? (!EMAIL.test(email) ? a.errEmail : "") : (pw.length < 8 ? a.errPassword : "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (err) return;
    setBusy(true);
    setMsg("");
    try {
      if (mode === "forgot") {
        await resetPassword(email, window.location.origin + asset(href(locale, "/reset")));
        setSent(true);
      } else {
        await setNewPassword(pw);
        router.push(href(locale, "/explore"));
      }
    } catch (x) {
      setMsg(x instanceof Error && x.message === "same" ? a.errSame : a.errAuth);
    } finally {
      setBusy(false);
    }
  };

  if (sent || (mode === "reset" && link === "bad")) {
    return (
      <div className="auth">
        <div className="auth-f">
          <div className="auth-sent">
            <h1>{sent ? a.linkSentH : a.linkBadH}</h1>
            <p className="mute" style={{ margin: "8px 0 0" }}>{sent ? fill(a.linkSentP, { email }) : a.linkBadP}</p>
            <Link className="btn ghost" style={{ marginTop: 20 }} href={href(locale, sent ? "/login" : "/forgot")}>{sent ? t.nav.login : a.forgotH}</Link>
          </div>
        </div>
      </div>
    );
  }

  const shown = touched ? err : "";
  return (
    <div className="auth">
      <div className="auth-f">
        <form onSubmit={submit} noValidate>
          <div>
            <h1>{mode === "forgot" ? a.forgotH : a.resetH}</h1>
            <p className="mute" style={{ margin: "8px 0 0" }}>{mode === "forgot" ? a.forgotSub : a.resetSub}</p>
          </div>
          {mode === "forgot" ? (
            <label className="in" data-err={!!shown}>
              <span>{a.email}</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!shown} />
              {shown && <span className="err">{shown}</span>}
            </label>
          ) : (
            <label className="in" data-err={!!shown}>
              <span>{a.newPassword}</span>
              <span className="pw">
                <input type={showPw ? "text" : "password"} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!shown} />
                <button type="button" onClick={() => setShowPw(!showPw)}>{showPw ? a.hide : a.show}</button>
              </span>
              {shown ? <span className="err">{shown}</span> : <span className="hint">{a.errPassword}</span>}
            </label>
          )}
          {msg && <p className="err" role="alert" style={{ margin: 0 }}>{msg}</p>}
          <button className="btn" type="submit" disabled={busy || (mode === "reset" && link !== "ok")} style={{ minHeight: 52 }}>
            {busy ? "…" : mode === "forgot" ? a.sendLink : a.savePassword}
          </button>
          <p className="alt"><Link href={href(locale, "/login")}>{a.backLogin}</Link></p>
        </form>
      </div>
    </div>
  );
}
