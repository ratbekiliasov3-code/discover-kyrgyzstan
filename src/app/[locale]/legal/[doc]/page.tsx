import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALES, getDict, isLocale } from "@/i18n";
import { LEGAL, LEGAL_DOCS, type LegalDoc } from "@/lib/legal";

type Props = { params: Promise<{ locale: string; doc: string }> };
const isDoc = (s: string): s is LegalDoc => (LEGAL_DOCS as readonly string[]).includes(s);

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.flatMap((locale) => LEGAL_DOCS.map((doc) => ({ locale, doc })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, doc } = await params;
  return isLocale(locale) && isDoc(doc) ? { title: LEGAL[doc].title[locale] } : {};
}

export default async function LegalPage({ params }: Props) {
  const { locale, doc } = await params;
  if (!isLocale(locale) || !isDoc(doc)) notFound();
  const t = getDict(locale);
  return (
    <div className="wrap band legal">
      <h1 className="page-h">{LEGAL[doc].title[locale]}</h1>
      <p className="proto">{t.extra.draft}</p>
      {LEGAL[doc].parts.map((x) => <section key={x.h.en}><h2>{x.h[locale]}</h2><p>{x.p[locale]}</p></section>)}
    </div>
  );
}
