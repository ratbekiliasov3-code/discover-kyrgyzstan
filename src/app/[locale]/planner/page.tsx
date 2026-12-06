import type { Metadata } from "next";
import { Planner } from "@/components/Planner";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").planner.title };
}

export default function Page() {
  return <Planner />;
}
