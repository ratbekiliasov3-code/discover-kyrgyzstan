"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { POINTS } from "./MapView";
import { formatDate } from "@/i18n";

type Day = { date: string; max: number; min: number; rain: number };

/** Live forecast, no key. Only the coordinates of the place are sent. */
export function Weather({ place }: { place: string }) {
  const { locale, t } = useApp();
  const [days, setDays] = useState<Day[] | null | "fail">(null);
  const point = POINTS[place];

  useEffect(() => {
    if (!point) return;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${point[0]}&longitude=${point[1]}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=Asia%2FBishkek`)
      .then((r) => r.json())
      .then(({ daily: d }) => setDays(d.time.map((date: string, i: number) => ({ date, max: Math.round(d.temperature_2m_max[i]), min: Math.round(d.temperature_2m_min[i]), rain: d.precipitation_probability_max[i] }))))
      .catch(() => setDays("fail"));
  }, [point]);

  if (!point || !days) return null;
  return (
    <section className="wx">
      <h2>{t.more.weatherH}</h2>
      {days === "fail" ? <p className="mute">{t.more.weatherFail}</p> : (
        <ul>{days.map((d) => <li key={d.date}><span className="mute">{formatDate(d.date, locale, "short").replace(/\s*\d{4}.*$/, "")}</span><b>{d.max}°</b><span>{d.min}°</span><span className="mute">☂ {d.rain}%</span></li>)}</ul>
      )}
      <p className="note">{t.more.weatherNote}</p>
    </section>
  );
}
