/** Approximate points: [latitude, longitude]. Check them before launch. */
export const POINTS: Record<string, [number, number]> = {
  "Issyk-Kul": [42.649, 77.082],
  "Song-Kul": [41.84, 75.13],
  "Ala-Kul": [42.315, 78.54],
  Karakol: [42.49, 78.39],
  Arslanbob: [41.34, 72.94],
  Bishkek: [42.875, 74.59],
  Tamga: [42.15, 77.55],
  Tosor: [42.17, 77.42],
  "Jeti-Oguz": [42.34, 78.23],
  "Ala-Archa": [42.565, 74.484],
  Chunkurchak: [42.63, 74.62],
  Kochkor: [42.215, 75.76],
};

/** OpenStreetMap embed: no key and no extra packages. */
export function MapView({ place, title }: { place: string; title: string }) {
  const p = POINTS[place];
  if (!p) return null;
  const [lat, lon] = p;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.6},${lat - 0.3},${lon + 0.6},${lat + 0.3}&layer=mapnik&marker=${lat},${lon}`;
  return <iframe className="map" src={src} title={title} loading="lazy" />;
}
