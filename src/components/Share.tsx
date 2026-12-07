"use client";
import { useState } from "react";
import { useApp } from "./Providers";

export function Share({ title }: { title: string }) {
  const { t } = useApp();
  const [copied, setCopied] = useState(false);
  const text = () => `${title}\n${window.location.href}`;
  const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
  const copy = async () => {
    try { await navigator.clipboard.writeText(text()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };
  return (
    <div className="share">
      <span className="mute">{t.extra.share}</span>
      <button className="btn ghost sm" onClick={() => open(`https://wa.me/?text=${encodeURIComponent(text())}`)}>WhatsApp</button>
      <button className="btn ghost sm" onClick={() => open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(title)}`)}>Telegram</button>
      <button className="btn ghost sm" onClick={copy} aria-live="polite">{copied ? t.extra.copied : t.extra.copy}</button>
    </div>
  );
}
