import type { Metadata } from "next";
import { Compare } from "@/components/Compare";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").more.compareH };
}

export default function Page() {
  return <Compare />;
}
