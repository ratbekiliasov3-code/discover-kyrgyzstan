import type { Metadata } from "next";
import { Bookings } from "@/components/Bookings";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").trips.title, robots: { index: false } };
}

export default function Page() {
  return <Bookings />;
}
