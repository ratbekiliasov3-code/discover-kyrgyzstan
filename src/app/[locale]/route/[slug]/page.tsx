import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RouteBooking } from "@/components/RouteBooking";
import { LOCALES, getDict, isLocale, plural } from "@/i18n";
import { PHOTOS } from "@/lib/photos";
import { ROUTES, getRoute } from "@/lib/routes";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.flatMap((locale) => ROUTES.map((r) => ({ locale, slug: r.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const r = getRoute(slug);
  return r && isLocale(locale) ? { title: r.name[locale], description: r.about[locale] } : {};
}

export default async function RoutePage({ params }: Props) {
  const { locale, slug } = await params;
  const r = getRoute(slug);
  if (!r || !isLocale(locale)) notFound();
  const t = getDict(locale);
  return (
    <div className="wrap band">
      <h1 className="page-h">{r.name[locale]}</h1>
      <p className="mute">{r.days} {plural(locale, r.days, t.pl.day)} · {r.about[locale]}</p>
      {PHOTOS[r.photo] && <img className="det-photo" src={PHOTOS[r.photo]} alt="" />}
      <RouteBooking slug={slug} />
    </div>
  );
}
