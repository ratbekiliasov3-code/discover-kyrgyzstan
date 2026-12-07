"use client";
import Link from "next/link";
import { useApp } from "./Providers";
import { href } from "@/i18n";

/** Shortcuts to the map, group departures and comparison. */
export function Tools() {
  const { locale, t } = useApp();
  return (
    <nav className="tools" aria-label={t.explore.title}>
      <Link className="pill" href={href(locale, "/map")}>{t.more.mapH}</Link>
      <Link className="pill" href={href(locale, "/groups")}>{t.more.groupsH}</Link>
      <Link className="pill" href={href(locale, "/compare")}>{t.more.compareH}</Link>
    </nav>
  );
}
