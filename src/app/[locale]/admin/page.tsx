import type { Metadata } from "next";
import { Admin } from "@/components/Admin";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").more.admin, robots: { index: false } };
}

export default function Page() {
  return <Admin />;
}
