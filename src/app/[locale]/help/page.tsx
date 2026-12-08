import type { Metadata } from "next";
import { Support } from "@/components/Support";
import { isLocale } from "@/i18n";
import { SUPPORT } from "@/i18n/support";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const s = SUPPORT[isLocale(locale) ? locale : "en"];
  return { title: s.title, description: s.sub };
}

export default function Page() {
  return <Support />;
}
