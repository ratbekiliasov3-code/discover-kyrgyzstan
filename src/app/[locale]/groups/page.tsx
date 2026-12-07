import type { Metadata } from "next";
import { Groups } from "@/components/Groups";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").more.groupsH };
}

export default function Page() {
  return <Groups />;
}
