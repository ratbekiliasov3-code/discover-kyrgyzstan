import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLocale } from "@/i18n";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const x = getDict(isLocale(locale) ? locale : "en").more;
  return { title: x.help, description: x.helpSub };
}

const TOWNS = ["Bishkek", "Karakol", "Cholpon-Ata", "Naryn", "Kochkor", "Jalal-Abad", "Osh"];

export default async function HelpPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const x = getDict(locale).more;
  const numbers = [["112", x.unified], ["103", x.ambulance], ["102", x.police], ["101", x.fire]];
  return (
    <div className="wrap band help">
      <h1 className="page-h">{x.help}</h1>
      <p className="mute">{x.helpSub}</p>
      <h2>{x.call}</h2>
      <div className="sos">{numbers.map(([n, label]) => <a key={n} href={`tel:${n}`}><b>{n}</b><span>{label}</span></a>)}</div>
      <h2>{x.hospitals}</h2>
      <p className="mute">{x.onMap}</p>
      <div className="towns">{TOWNS.map((town) => <a className="pill" key={town} target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/hospital+${town}+Kyrgyzstan`}>{town}</a>)}</div>
      <h2>{x.mountains}</h2>
      <ul>{x.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
    </div>
  );
}
