"use client";
import { useApp } from "./Providers";
import { money } from "@/i18n";

/** A price inside a server component, so it follows the currency switch. */
export function Money({ usd }: { usd: number }) {
  const { locale } = useApp();
  return <>{money(usd, locale)}</>;
}
