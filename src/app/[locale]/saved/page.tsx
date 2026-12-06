import { Suspense } from "react";
import type { Metadata } from "next";
import { Explore } from "@/components/Explore";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").explore.savedTitle, robots: { index: false } };
}

export default function Page() {
  return <Suspense><Explore savedOnly /></Suspense>;
}
