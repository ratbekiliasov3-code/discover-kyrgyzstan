import { asset } from "./base";
/**
 * Real photos. Put a file into public/photos/ and add one line here.
 * Key = listing id or place slug, value = path. Without a line nothing is shown.
 * Example: "song-kul-nomads": "/photos/song-kul-nomads.jpg",
 */
const RAW: Record<string, string> = {
  "issyk-kul": "/photos/issyk-kul.jpg",
  "song-kul": "/photos/song-kul.jpg",
  "ala-kul": "/photos/ala-kul.jpg",
  "karakol": "/photos/karakol.jpg",
  "arslanbob": "/photos/arslanbob.jpg",
  "song-kul-nomads": "/photos/song-kul-nomads.jpg",
  "ala-kul-trek": "/photos/ala-kul-trek.jpg",
  "arslanbob-walnut": "/photos/arslanbob-walnut.jpg",
  "tamga-yurt-camp": "/photos/tamga-yurt-camp.jpg",
  "karakol-guesthouse": "/photos/karakol-guesthouse.jpg",
  "bishkek-hotel": "/photos/bishkek-hotel.jpg",
  "airport-transfer": "/photos/airport-transfer.jpg",
  "karakol-transfer": "/photos/karakol-transfer.jpg",
  "jeti-oguz-horse": "/photos/jeti-oguz-horse.jpg",
  "shyrdak-workshop": "/photos/shyrdak-workshop.jpg",
  "skazka-sunset": "/photos/skazka-sunset.jpg",
  "karakol-ski": "/photos/karakol-ski.jpg",
  "family-dinner": "/photos/family-dinner.jpg",
  "rent-4x4": "/photos/rent-4x4.jpg",
  "rent-sedan": "/photos/rent-sedan.jpg",
  "rent-minivan": "/photos/rent-minivan.jpg",
  "rent-tent": "/photos/rent-tent.jpg",
  "rent-sleeping-bag": "/photos/rent-sleeping-bag.jpg",
  "rent-ski": "/photos/rent-ski.jpg",
  "chunkurchak-bridge": "/photos/chunkurchak-bridge.jpg",
  "ala-archa": "/photos/ala-archa.jpg",
  "ala-archa-day": "/photos/ala-archa.jpg",
};

/** The same list with the folder prefix of the site (empty unless the site is hosted in a sub-folder). */
export const PHOTOS: Record<string, string> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, asset(v)]));

/** Extra photos from Wikimedia Commons: public/images/<id>-2.jpg and up (authors in public/images/CREDITS.md). */
const EXTRA: Record<string, number> = { "airport-transfer": 4, "ala-kul-trek": 4, "arslanbob-walnut": 4, "bishkek-hotel": 4, "family-dinner": 4, "guide-aibek": 4, "guide-nurzat": 4, "jeti-oguz-horse": 4, "karakol-guesthouse": 4, "karakol-ski": 4, "karakol-transfer": 4, "shyrdak-workshop": 4, "skazka-sunset": 4, "song-kul-nomads": 4, "tamga-yurt-camp": 4 };

/** All photos of an offer, our cover first. */
export function gallery(id: string): string[] {
  const more = Array.from({ length: EXTRA[id] ?? 0 }, (_, i) => asset(`/images/${id}-${i + 2}.jpg`));
  return PHOTOS[id] ? [PHOTOS[id], ...more] : more;
}
