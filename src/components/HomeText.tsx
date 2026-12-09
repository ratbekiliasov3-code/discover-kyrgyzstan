"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { getHomeTexts, loadSettings } from "@/lib/admin";

/** A home page line the admin may have changed. The server draws the original, the browser swaps in the saved one. */
export function HomeText({ id, children }: { id: "h1" | "sub"; children: string }) {
  const { locale } = useApp();
  const [text, setText] = useState(children);
  useEffect(() => { loadSettings().then(() => setText(getHomeTexts()[`${id}.${locale}`]?.trim() || children)); }, [id, locale, children]);
  return <>{text}</>;
}
