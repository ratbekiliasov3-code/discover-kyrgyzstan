import { Suspense } from "react";
import type { Metadata } from "next";
import { ListingForm } from "@/components/ListingForm";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getDict(isLocale(locale) ? locale : "en").form.title, robots: { index: false } };
}

export default function Page() {
  return <Suspense><ListingForm /></Suspense>;
}
