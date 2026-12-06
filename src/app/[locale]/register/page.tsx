import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDict(isLocale(locale) ? locale : "en");
  return { title: t.nav.register, robots: { index: false } };
}

export default function Page() {
  return <Suspense><AuthForm mode="register" /></Suspense>;
}
