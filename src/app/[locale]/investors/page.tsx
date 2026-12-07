import type { Metadata } from "next";
import { Investors } from "@/components/Investors";
import { isLocale } from "@/i18n";
import { INV } from "@/i18n/inv";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const x = INV[isLocale(locale) ? locale : "en"];
  return { title: x.title, description: x.lead };
}

export default function Page() {
  return <Investors />;
}
