/** Ready-made trips assembled from catalogue offers. Prices always come from the offers. */
import { getListing } from "./api";
import { deep } from "./fallback";
import { ROUTES_AR, ROUTES_ZH } from "./places-tr";
import type { Listing, LStr } from "./types";

export interface RouteStep { id: string; day: number; nights?: number }
export interface Route { slug: string; photo: string; days: number; name: LStr; about: LStr; steps: RouteStep[] }

const SOURCE = ([
  {
    slug: "issyk-kul-3", photo: "issyk-kul", days: 3,
    name: { en: "3 days at Issyk-Kul", ru: "3 дня на Иссык-Куле", ky: "Ысык-Көлдө 3 күн" },
    about: { en: "A canyon at sunset, a night in a yurt and a horse ride", ru: "Каньон на закате, ночь в юрте и прогулка на лошадях", ky: "Күн батканда каньон, боз үйдө түн жана ат минүү" },
    steps: [{ id: "skazka-sunset", day: 1 }, { id: "tamga-yurt-camp", day: 1, nights: 1 }, { id: "jeti-oguz-horse", day: 2 }, { id: "karakol-guesthouse", day: 2, nights: 1 }, { id: "karakol-transfer", day: 3 }],
  },
  {
    slug: "nomad-week", photo: "song-kul-nomads", days: 5,
    name: { en: "In the steps of the nomads", ru: "По следам кочевников", ky: "Көчмөндөрдүн изи менен" },
    about: { en: "Bishkek, a family dinner, Song-Kul with herders and a felt workshop", ru: "Бишкек, ужин в семье, Сон-Куль у чабанов и мастер-класс по войлоку", ky: "Бишкек, үй-бүлөдө кечки тамак, Соң-Көл жана кийиз устаканасы" },
    steps: [{ id: "airport-transfer", day: 1 }, { id: "bishkek-hotel", day: 1, nights: 1 }, { id: "family-dinner", day: 1 }, { id: "song-kul-nomads", day: 2 }, { id: "shyrdak-workshop", day: 5 }],
  },
  {
    slug: "ala-kul-5", photo: "ala-kul-trek", days: 5,
    name: { en: "To Ala-Kul on foot", ru: "Пешком к Ала-Кулю", ky: "Ала-Көлгө жөө" },
    about: { en: "A night in Karakol and a four-day trek to a mountain lake", ru: "Ночь в Караколе и четырёхдневный треккинг к горному озеру", ky: "Караколдо бир түн жана тоо көлүнө төрт күндүк жөө жүрүш" },
    steps: [{ id: "karakol-guesthouse", day: 1, nights: 1 }, { id: "ala-kul-trek", day: 2 }],
  },
] as unknown as Route[]);

export const ROUTES: Route[] = SOURCE.map((r) => deep<Route>({ ...r, name: { ...r.name, ar: ROUTES_AR[r.slug]?.name, zh: ROUTES_ZH[r.slug]?.name }, about: { ...r.about, ar: ROUTES_AR[r.slug]?.about, zh: ROUTES_ZH[r.slug]?.about } }));

export const getRoute = (slug: string) => ROUTES.find((r) => r.slug === slug);

export function priceSteps(route: Route, travellers: number) {
  return route.steps.map((step) => {
    const l = getListing(step.id) as Listing;
    const quantity = l.unit === "per_person" ? travellers
      : l.unit === "per_night" ? (step.nights ?? 1) * Math.ceil(travellers / 2)
      : l.unit === "per_car" ? Math.ceil(travellers / 3) : 1;
    return { ...step, l, quantity, total: l.price * quantity };
  });
}

export const routeTotal = (route: Route, travellers: number) => priceSteps(route, travellers).reduce((sum, x) => sum + x.total, 0);
