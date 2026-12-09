import type { LStr, LList, Region } from "./types";
import { deep } from "./fallback";
import { PLACES_AR, PLACES_ZH } from "./places-tr";

/** Destination pages. `offers` are the listing ids shown on the page and counted on the home tile. */
export interface Place {
  slug: string;
  region: Region;
  name: LStr;
  short: LStr;
  about: LStr;
  facts: { season: LStr; height?: LStr; road: LStr };
  todo: LList;
  offers: string[];
}

const SOURCE = ([
  {
    slug: "issyk-kul", region: "issyk-kul",
    name: { en: "Issyk-Kul", ru: "Иссык-Куль", ky: "Ысык-Көл" },
    short: { en: "Lake and beaches", ru: "Озеро и пляжи", ky: "Көл жана пляждар" },
    about: {
      en: "A large mountain lake that never freezes. The north shore has the resort towns, the south shore is quieter, with yurt camps and red canyons.",
      ru: "Большое горное озеро, которое не замерзает. На северном берегу курортные города, на южном тише: юрточные лагеря и красные каньоны.",
      ky: "Тоңбогон чоң тоо көлү. Түндүк жээгинде курорттук шаарлар, түштүк жээги тынчыраак: боз үй лагерлери жана кызыл капчыгайлар.",
    },
    facts: {
      season: { en: "June to September, swimming in July and August", ru: "Июнь–сентябрь, купаются в июле и августе", ky: "Июнь–сентябрь, июль жана августта сууга түшүшөт" },
      height: { en: "About 1,600 m", ru: "Около 1600 м", ky: "Болжол менен 1600 м" },
      road: { en: "About 4 hours by car from Bishkek to Cholpon-Ata", ru: "Около 4 часов на машине из Бишкека до Чолпон-Аты", ky: "Бишкектен Чолпон-Атага унаа менен 4 саатка жакын" },
    },
    todo: { en: ["Swim and rest on the beach", "Walk in Skazka canyon", "Sleep in a yurt"], ru: ["Купаться и отдыхать на пляже", "Погулять в каньоне Сказка", "Переночевать в юрте"], ky: ["Сууга түшүп, пляжда эс алуу", "«Жомок» капчыгайында сейилдөө", "Боз үйдө түнөө"] },
    offers: ["tamga-yurt-camp", "skazka-sunset", "karakol-transfer", "jeti-oguz-horse"],
  },
  {
    slug: "song-kul", region: "naryn",
    name: { en: "Song-Kul", ru: "Сон-Куль", ky: "Соң-Көл" },
    short: { en: "Yurts at 3,016 m", ru: "Юрты на высоте 3016 м", ky: "3016 м бийиктиктеги боз үйлөр" },
    about: {
      en: "A high lake among summer pastures. Herder families live here in yurts through the warm months. Nights are cold even in July.",
      ru: "Высокогорное озеро среди летних пастбищ. В тёплые месяцы здесь живут в юртах семьи чабанов. Ночи холодные даже в июле.",
      ky: "Жайлоолордун ортосундагы бийик тоо көлү. Жылуу айларда мында малчы үй-бүлөлөр боз үйдө жашайт. Июлда да түндөр суук.",
    },
    facts: {
      season: { en: "June to September", ru: "Июнь–сентябрь", ky: "Июнь–сентябрь" },
      height: { en: "3,016 m", ru: "3016 м", ky: "3016 м" },
      road: { en: "Usually through Kochkor, most of a day from Bishkek", ru: "Обычно через Кочкор, из Бишкека почти целый день", ky: "Көбүнчө Кочкор аркылуу, Бишкектен дээрлик бир күндүк жол" },
    },
    todo: { en: ["Ride a horse along the shore", "Stay with a herder family", "See felt being made"], ru: ["Проехать верхом вдоль берега", "Пожить в семье чабанов", "Увидеть, как делают войлок"], ky: ["Жээк бойлоп ат минүү", "Малчы үй-бүлөдө конок болуу", "Кийиз жасоону көрүү"] },
    offers: ["song-kul-nomads", "shyrdak-workshop"],
  },
  {
    slug: "ala-kul", region: "issyk-kul",
    name: { en: "Ala-Kul", ru: "Ала-Куль", ky: "Ала-Көл" },
    short: { en: "Glacial lake trek", ru: "Трек к ледниковому озеру", ky: "Мөңгү көлүнө треккинг" },
    about: {
      en: "A turquoise lake below the glaciers, reached only on foot. The usual route starts near Karakol and ends at the Altyn-Arashan hot springs.",
      ru: "Бирюзовое озеро под ледниками, добраться можно только пешком. Обычный маршрут начинается у Каракола и заканчивается у источников Алтын-Арашан.",
      ky: "Мөңгүлөрдүн этегиндеги көгүлтүр көл, жөө гана жетүүгө болот. Адаттагы маршрут Караколдон башталып, Алтын-Арашандын булактарында аяктайт.",
    },
    facts: {
      season: { en: "July to September", ru: "Июль–сентябрь", ky: "Июль–сентябрь" },
      height: { en: "About 3,560 m", ru: "Около 3560 м", ky: "Болжол менен 3560 м" },
      road: { en: "On foot from near Karakol, 3 to 4 days round", ru: "Пешком от окрестностей Каракола, весь маршрут 3–4 дня", ky: "Караколдун жанынан жөө, бүт маршрут 3–4 күн" },
    },
    todo: { en: ["Cross the Ala-Kul pass", "Camp by the lake", "Soak in the hot springs"], ru: ["Пройти перевал Ала-Куль", "Переночевать у озера", "Искупаться в горячих источниках"], ky: ["Ала-Көл ашуусун ашуу", "Көл жээгинде түнөө", "Ысык булакка түшүү"] },
    offers: ["ala-kul-trek", "guide-aibek", "karakol-guesthouse", "karakol-transfer"],
  },
  {
    slug: "karakol", region: "issyk-kul",
    name: { en: "Karakol", ru: "Каракол", ky: "Каракол" },
    short: { en: "Treks and skiing", ru: "Треки и лыжи", ky: "Треккинг жана лыжа" },
    about: {
      en: "The base town at the eastern end of Issyk-Kul. Treks into the Terskey Ala-Too start here in summer, and the ski base works in winter.",
      ru: "Город-база на восточном конце Иссык-Куля. Летом отсюда выходят в треки по Терскей Ала-Тоо, зимой работает горнолыжная база.",
      ky: "Ысык-Көлдүн чыгыш четиндеги шаар. Жайында Тескей Ала-Тоого жүрүштөр ушул жерден башталат, кышында лыжа базасы иштейт.",
    },
    facts: {
      season: { en: "All year: treks in summer, skiing December to March", ru: "Круглый год: летом треки, лыжи с декабря по март", ky: "Жыл бою: жайында треккинг, декабрдан мартка чейин лыжа" },
      road: { en: "About 6 hours by car from Bishkek", ru: "Около 6 часов на машине из Бишкека", ky: "Бишкектен унаа менен 6 саатка жакын" },
    },
    todo: { en: ["Walk the mountain gorges", "Ski among spruce forest", "Ride to Jeti-Oguz"], ru: ["Пройтись по горным ущельям", "Покататься среди елей", "Съездить в Джети-Огуз"], ky: ["Тоо капчыгайларын кыдыруу", "Карагайлардын арасында лыжа тебүү", "Жети-Өгүзгө баруу"] },
    offers: ["karakol-guesthouse", "guide-aibek", "karakol-ski", "ala-kul-trek", "karakol-transfer", "jeti-oguz-horse"],
  },
  {
    slug: "ala-archa", region: "chuy",
    name: { en: "Ala-Archa", ru: "Ала-Арча", ky: "Ала-Арча" },
    short: { en: "Gorge near Bishkek", ru: "Ущелье рядом с Бишкеком", ky: "Бишкектин жанындагы капчыгай" },
    about: {
      en: "A national park in a mountain gorge south of Bishkek: a fast river, juniper forest and glaciers above. The easiest way to see the high mountains in one day.",
      ru: "Национальный парк в горном ущелье к югу от Бишкека: быстрая река, арчовый лес и ледники наверху. Самый простой способ увидеть высокие горы за один день.",
      ky: "Бишкектин түштүгүндөгү тоо капчыгайында жайгашкан улуттук парк: шар аккан дарыя, арча токою жана жогоруда мөңгүлөр. Бийик тоолорду бир күндө көрүүнүн эң оңой жолу.",
    },
    facts: {
      season: { en: "All year, high trails June to September", ru: "Круглый год, верхние тропы с июня по сентябрь", ky: "Жыл бою, жогорку жолдор июндан сентябрга чейин" },
      road: { en: "About 1 hour by car from Bishkek", ru: "Около 1 часа на машине из Бишкека", ky: "Бишкектен унаа менен 1 саатка жакын" },
    },
    todo: { en: ["Walk along the river", "Hike to the waterfall", "Have a picnic with a mountain view"], ru: ["Прогуляться вдоль реки", "Дойти до водопада", "Устроить пикник с видом на горы"], ky: ["Дарыя бойлоп сейилдөө", "Шаркыратмага жөө баруу", "Тоо көрүнүшү менен пикник уюштуруу"] },
    offers: ["ala-archa-day", "airport-transfer", "rent-sedan"],
  },
  {
    slug: "arslanbob", region: "jalal-abad",
    name: { en: "Arslanbob", ru: "Арсланбоб", ky: "Арсланбап" },
    short: { en: "Walnut forest", ru: "Ореховый лес", ky: "Жаңгак токою" },
    about: {
      en: "A mountain village in the south, surrounded by a wild walnut forest. Guests usually stay with local families.",
      ru: "Горное село на юге, окружённое диким ореховым лесом. Гости обычно живут в местных семьях.",
      ky: "Түштүктөгү жапайы жаңгак токою курчаган тоо айылы. Коноктор көбүнчө жергиликтүү үй-бүлөлөрдө жашайт.",
    },
    facts: {
      season: { en: "May to October, walnut harvest in autumn", ru: "Май–октябрь, осенью сбор орехов", ky: "Май–октябрь, күзүндө жаңгак терүү" },
      road: { en: "By car from Jalal-Abad or Osh", ru: "На машине из Джалал-Абада или Оша", ky: "Жалал-Абаддан же Оштон унаа менен" },
    },
    todo: { en: ["Walk in the walnut forest", "Hike to the waterfalls", "Stay with a village family"], ru: ["Погулять по ореховому лесу", "Дойти до водопадов", "Пожить в сельской семье"], ky: ["Жаңгак токоюнда сейилдөө", "Шаркыратмаларга жөө баруу", "Айылдагы үй-бүлөдө жашоо"] },
    offers: ["arslanbob-walnut"],
  },
] as unknown as Place[]);

const tr = (p: Place): Place => {
  const a = PLACES_AR[p.slug], z = PLACES_ZH[p.slug];
  const L = (x: LStr, k: "name" | "short" | "about"): LStr => ({ ...x, ar: a?.[k], zh: z?.[k] } as LStr);
  return deep<Place>({
    ...p,
    name: L(p.name, "name"), short: L(p.short, "short"), about: L(p.about, "about"),
    facts: { season: { ...p.facts.season, ar: a?.season, zh: z?.season }, height: p.facts.height && { ...p.facts.height, ar: a?.height, zh: z?.height }, road: { ...p.facts.road, ar: a?.road, zh: z?.road } },
    todo: { ...p.todo, ar: a?.todo, zh: z?.todo },
  });
};
export const PLACES: Place[] = SOURCE.map(tr);

export const getPlace = (slug: string) => PLACES.find((p) => p.slug === slug);
