import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferBody } from "@/components/OfferView";
import { isLocale } from "@/i18n";
import { fetchLive } from "@/lib/server-listings";

type Params = Promise<{ locale: string; id: string }>;

// Partner offers appear after the site was built, so their pages are made on the first visit and refreshed every minute.
export const dynamicParams = true;
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  const l = (await fetchLive()).find((x) => x.id === id);
  if (!l || !isLocale(locale)) return { robots: { index: false } };
  const photo = l.photos?.[0];
  return {
    title: l.title[locale], description: l.desc[locale].slice(0, 160),
    openGraph: { title: l.title[locale], description: l.desc[locale].slice(0, 160), ...(photo && { images: [photo] }) },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { locale, id } = await params;
  const l = (await fetchLive()).find((x) => x.id === id);
  if (!l || !isLocale(locale)) notFound();
  return <OfferBody l={l} />;
}
