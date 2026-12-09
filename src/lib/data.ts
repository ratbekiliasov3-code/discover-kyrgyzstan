import type { Listing, LStr } from "./types";
import { deep } from "./fallback";
import { KY } from "./data-ky";
import { AR, ZH } from "./data-tr";

/**
 * SAMPLE DATA for the prototype. Replace with the backend (see lib/api.ts).
 * Prices in USD.
 */

const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const SUMMER = [5, 6, 7, 8];
const WARM = [4, 5, 6, 7, 8, 9];

type Two<T> = { en: T; ru: T };
type Source = Omit<Listing, "title" | "place" | "desc" | "inc" | "itin"> & {
  title: Two<string>; place: Two<string>; desc: Two<string>; inc: Two<string[]>; itin?: Two<string[]>;
};

const SOURCE: Source[] = [
  {
    id: "song-kul-nomads", cat: "tour", region: "naryn", price: 240, unit: "per_person", days: 3, rating: 4.9, reviews: 128,
    v: ["id", "biz", "docs"], host: "Nomad Trails KG", lang: "EN, RU", tags: ["lakes", "nomad", "horses"], season: SUMMER, stayIncl: true,
    sc: { k: "lake", it: "yurts", t: "dusk", s: 4 },
    title: { en: "Song-Kul lake: 3 days with nomad families", ru: "Сон-Куль: 3 дня с семьями кочевников" },
    place: { en: "Song-Kul", ru: "Сон-Куль" },
    desc: {
      en: "Drive over the Kalmak-Ashuu pass to a high alpine lake at 3,016 m. Sleep in a family yurt camp, ride along the shore and watch the herds come home at sunset.",
      ru: "Дорога через перевал Калмак-Ашуу к высокогорному озеру на высоте 3016 м. Ночёвки в семейном юрточном лагере, конная прогулка вдоль берега и закат, когда табуны возвращаются домой.",
    },
    inc: {
      en: ["Transport from Kochkor", "2 nights in a yurt camp", "All meals", "Horse ride, 2 hours", "English-speaking guide", "Park fee"],
      ru: ["Трансфер из Кочкора", "2 ночи в юрточном лагере", "Полное питание", "Конная прогулка, 2 часа", "Англоязычный гид", "Сбор за въезд"],
    },
    itin: {
      en: ["Kochkor to Song-Kul via Kalmak-Ashuu pass, settle in the camp, dinner with the family", "Horse ride along the north shore, felt-making demo, free afternoon", "Sunrise at the lake, return to Kochkor by 14:00"],
      ru: ["Из Кочкора на Сон-Куль через перевал Калмак-Ашуу, заселение в лагерь, ужин с семьёй", "Конная прогулка по северному берегу, мастер-класс по войлоку, свободное время", "Рассвет на озере, возвращение в Кочкор к 14:00"],
    },
  },
  {
    id: "chunkurchak-bridge", cat: "tour", region: "chuy", price: 60, unit: "per_person", days: 1, rating: 4.8, reviews: 37,
    v: ["id"], host: "Chuy Day Trips", lang: "EN, RU", tags: ["nomad", "food"], season: ALL,
    sc: { k: "peaks", s: 17 },
    title: { en: "Sky Bridge and Supara ethno complex, day trip", ru: "Небесный мост и этнокомплекс Супара, тур на день" },
    place: { en: "Chunkurchak", ru: "Чункурчак" },
    desc: {
      en: "A day in the Chunkurchak gorge, about an hour from Bishkek: a walk across the suspension bridge between the rocks, then the Supara ethno complex with yurts and national food. The bridge may be closed in strong wind or rain.",
      ru: "День в ущелье Чункурчак, примерно в часе от Бишкека: прогулка по подвесному мосту между скалами, затем этнокомплекс Супара с юртами и национальной кухней. При сильном ветре и дожде мост могут закрыть.",
    },
    inc: {
      en: ["Transport from Bishkek and back", "Guide", "Bridge ticket and lunch are paid separately"],
      ru: ["Дорога из Бишкека и обратно", "Гид", "Проход по мосту и обед оплачиваются отдельно"],
    },
    itin: {
      en: ["Leave Bishkek in the morning, Sky Bridge, Supara ethno complex, back by evening"],
      ru: ["Утром выезд из Бишкека, Небесный мост, этнокомплекс Супара, вечером возвращение"],
    },
  },
  {
    id: "ala-archa-day", cat: "tour", region: "chuy", price: 35, unit: "per_person", days: 1, rating: 4.8, reviews: 54,
    v: ["id"], host: "Chuy Day Trips", lang: "EN, RU", tags: ["trekking"], season: ALL,
    sc: { k: "peaks", s: 23 },
    title: { en: "Ala-Archa gorge, day hike from Bishkek", ru: "Ущелье Ала-Арча: поход на день из Бишкека" },
    place: { en: "Ala-Archa", ru: "Ала-Арча" },
    desc: {
      en: "A day in the national park about an hour from Bishkek: an easy walk along the river among juniper and spruce, with views of the snowy peaks.",
      ru: "День в национальном парке примерно в часе от Бишкека: лёгкая прогулка вдоль реки среди арчи и елей с видом на снежные вершины.",
    },
    inc: {
      en: ["Transport from Bishkek and back", "Guide", "Park fee and food are paid separately"],
      ru: ["Дорога из Бишкека и обратно", "Гид", "Вход в парк и питание оплачиваются отдельно"],
    },
    itin: {
      en: ["Leave Bishkek in the morning, walk in the gorge, back in the afternoon"],
      ru: ["Утром выезд из Бишкека, прогулка по ущелью, днём возвращение"],
    },
  },
  {
    id: "ala-kul-trek", cat: "tour", region: "issyk-kul", price: 310, unit: "per_person", days: 4, rating: 4.8, reviews: 96,
    v: ["id", "biz", "docs"], host: "Tien Shan Treks", lang: "EN, RU, DE", tags: ["trekking", "lakes"], season: [6, 7, 8], stayIncl: true,
    sc: { k: "peaks", t: "dawn", s: 9, n: 5 },
    title: { en: "Ala-Kul pass trek from Karakol", ru: "Трек через перевал Ала-Куль из Каракола" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: {
      en: "The classic Karakol trek: a turquoise glacial lake at 3,560 m, the 3,860 m pass and a soak in the Altyn-Arashan hot springs on the way down.",
      ru: "Классический маршрут из Каракола: бирюзовое ледниковое озеро на 3560 м, перевал 3860 м и горячие источники Алтын-Арашан на спуске.",
    },
    inc: {
      en: ["Certified mountain guide", "Tents and camping gear", "All meals on the trail", "Porter or horse for bags", "Hot springs entry"],
      ru: ["Сертифицированный горный гид", "Палатки и снаряжение", "Питание на маршруте", "Носильщик или лошадь для багажа", "Вход на горячие источники"],
    },
    itin: {
      en: ["Karakol gorge to Sirota camp, 5 h walk", "Climb to Ala-Kul lake, camp by the shore", "Ala-Kul pass, descend to Altyn-Arashan, hot springs", "Walk out to Ak-Suu, drive back to Karakol"],
      ru: ["Каракольское ущелье, лагерь Сирота, 5 часов пешком", "Подъём к озеру Ала-Куль, ночёвка на берегу", "Перевал Ала-Куль, спуск в Алтын-Арашан, источники", "Выход в Ак-Суу, переезд в Каракол"],
    },
  },
  {
    id: "tamga-yurt-camp", cat: "stay", region: "issyk-kul", price: 45, unit: "per_night", rating: 4.7, reviews: 212,
    v: ["id", "biz"], host: "Tamga Shore Camp", lang: "EN, RU", tags: ["lakes", "nomad"], season: WARM,
    sc: { k: "lake", it: "yurt", t: "day", s: 12 },
    title: { en: "Yurt camp on the south shore of Issyk-Kul", ru: "Юрточный лагерь на южном берегу Иссык-Куля" },
    place: { en: "Tamga", ru: "Тамга" },
    desc: {
      en: "Twelve guest yurts 200 m from a quiet beach, with views of the Terskey Ala-Too. Breakfast of fresh bread, kaymak and apricot jam.",
      ru: "Двенадцать гостевых юрт в 200 м от тихого пляжа с видом на Терскей Ала-Тоо. На завтрак свежий хлеб, каймак и абрикосовое варенье.",
    },
    inc: {
      en: ["Breakfast", "Private yurt for 2", "Shared showers with hot water", "Free parking", "Wi-Fi in the dining yurt"],
      ru: ["Завтрак", "Отдельная юрта на двоих", "Общий душ с горячей водой", "Бесплатная парковка", "Wi-Fi в юрте-столовой"],
    },
  },
  {
    id: "karakol-guesthouse", cat: "stay", region: "issyk-kul", price: 28, unit: "per_night", rating: 4.6, reviews: 340,
    v: ["id", "biz", "docs"], host: "Family Asanov", lang: "EN, RU", tags: ["trekking", "ski"], season: ALL,
    sc: { k: "peaks", t: "winter", s: 21 },
    title: { en: "Tien Shan guesthouse, Karakol", ru: "Гостевой дом «Тянь-Шань», Каракол" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: {
      en: "A family guesthouse ten minutes from the town centre. Gear storage for trekkers and skiers, laundry and an early breakfast on request.",
      ru: "Семейный гостевой дом в десяти минутах от центра. Хранение снаряжения для трекеров и лыжников, прачечная, ранний завтрак по запросу.",
    },
    inc: {
      en: ["Breakfast", "Private room with bathroom", "Gear storage", "Laundry", "Trek and ski desk"],
      ru: ["Завтрак", "Номер с ванной комнатой", "Хранение снаряжения", "Прачечная", "Помощь с треками и лыжами"],
    },
  },
  {
    id: "bishkek-hotel", cat: "stay", region: "chuy", price: 78, unit: "per_night", rating: 4.5, reviews: 187,
    v: ["id", "biz", "docs"], host: "Ala-Too Boutique", lang: "EN, RU", tags: ["food"], season: ALL,
    sc: { k: "city", t: "dawn", s: 31 },
    title: { en: "Boutique hotel near Ala-Too Square", ru: "Бутик-отель у площади Ала-Тоо" },
    place: { en: "Bishkek", ru: "Бишкек" },
    desc: {
      en: "Twenty rooms in the centre of Bishkek, close to the main museums and a short ride to Osh Bazaar. Mountain views from the top floor.",
      ru: "Двадцать номеров в центре Бишкека, рядом главные музеи, до Ошского базара несколько минут езды. С верхнего этажа видны горы.",
    },
    inc: {
      en: ["Breakfast buffet", "Airport pickup on request", "24-hour reception", "Rooftop terrace", "Air conditioning"],
      ru: ["Завтрак «шведский стол»", "Встреча в аэропорту по запросу", "Круглосуточная стойка", "Терраса на крыше", "Кондиционер"],
    },
  },
  {
    id: "guide-aibek", cat: "guide", region: "issyk-kul", price: 70, unit: "per_day", rating: 4.9, reviews: 64,
    v: ["id", "docs"], host: "Aibek T.", lang: "EN, RU, KG", tags: ["trekking", "ski"], season: ALL,
    sc: { k: "peaks", it: "horse", t: "day", s: 44 },
    title: { en: "Aibek, mountain guide in Karakol", ru: "Айбек, горный гид в Караколе" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: {
      en: "Eleven years in the Terskey Ala-Too. Day hikes, multi-day treks and ski touring in winter. First aid certified.",
      ru: "Одиннадцать лет в горах Терскей Ала-Тоо. Однодневные походы, многодневные треки и ски-тур зимой. Сертификат первой помощи.",
    },
    inc: {
      en: ["Route planning", "First aid kit", "Satellite messenger", "Pick-up in Karakol"],
      ru: ["Планирование маршрута", "Аптечка", "Спутниковый трекер", "Встреча в Караколе"],
    },
  },
  {
    id: "guide-nurzat", cat: "guide", region: "chuy", price: 55, unit: "per_day", rating: 4.8, reviews: 51,
    v: ["id", "docs"], host: "Nurzat K.", lang: "EN, DE, RU", tags: ["food", "nomad"], season: ALL,
    sc: { k: "city", t: "dusk", s: 52 },
    title: { en: "Nurzat, culture and food guide in Bishkek", ru: "Нурзат, гид по культуре и кухне в Бишкеке" },
    place: { en: "Bishkek", ru: "Бишкек" },
    desc: {
      en: "Bazaars, Soviet mosaics, the history museum and the best samsa in town. Day trips to Burana Tower and Ala-Archa.",
      ru: "Базары, советская мозаика, исторический музей и лучшая самса в городе. Поездки на башню Бурана и в Ала-Арчу.",
    },
    inc: {
      en: ["Walking tour plan", "Bazaar tasting", "Museum tips", "Day trip options"],
      ru: ["Пешеходный маршрут", "Дегустация на базаре", "Советы по музеям", "Варианты однодневных поездок"],
    },
  },
  {
    id: "airport-transfer", cat: "transfer", region: "chuy", price: 18, unit: "per_car", rating: 4.7, reviews: 420,
    v: ["id", "biz", "docs"], host: "Silk Road Cars", lang: "EN, RU", tags: [], season: ALL,
    sc: { k: "city", it: "car", t: "day", s: 61 },
    title: { en: "Manas airport to Bishkek, private car", ru: "Аэропорт Манас — Бишкек, индивидуальный трансфер" },
    place: { en: "Bishkek", ru: "Бишкек" },
    desc: {
      en: "Meet and greet at arrivals with a name sign, 30 minutes to the city. Flight tracking included, free waiting for 60 minutes.",
      ru: "Встреча в зоне прилёта с табличкой, 30 минут до города. Отслеживание рейса, 60 минут бесплатного ожидания.",
    },
    inc: {
      en: ["Up to 3 passengers", "Flight tracking", "60 min free waiting", "Child seat on request"],
      ru: ["До 3 пассажиров", "Отслеживание рейса", "60 минут ожидания бесплатно", "Детское кресло по запросу"],
    },
  },
  {
    id: "karakol-transfer", cat: "transfer", region: "issyk-kul", price: 95, unit: "per_car", rating: 4.8, reviews: 156,
    v: ["id", "biz", "docs"], host: "Silk Road Cars", lang: "EN, RU", tags: [], season: ALL,
    sc: { k: "lake", it: "car", t: "day", s: 66 },
    title: { en: "Bishkek to Karakol, private car", ru: "Бишкек — Каракол, индивидуальный трансфер" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: {
      en: "Door to door along the north shore of Issyk-Kul, about 6 hours with stops in Cholpon-Ata or at the petroglyphs.",
      ru: "От двери до двери по северному берегу Иссык-Куля, около 6 часов с остановками в Чолпон-Ате или у петроглифов.",
    },
    inc: {
      en: ["Up to 3 passengers", "Two stops on the way", "Bottled water", "Insurance"],
      ru: ["До 3 пассажиров", "Две остановки в пути", "Вода", "Страховка"],
    },
  },
  {
    id: "jeti-oguz-horse", cat: "exp", region: "issyk-kul", price: 35, unit: "per_person", days: 1, rating: 4.9, reviews: 203,
    v: ["id", "biz"], host: "Jeti-Oguz Riders", lang: "EN, RU", tags: ["horses"], season: WARM,
    sc: { k: "canyon", it: "horse", t: "day", s: 72 },
    title: { en: "Horse ride in Jeti-Oguz gorge", ru: "Конная прогулка в ущелье Джети-Огуз" },
    place: { en: "Jeti-Oguz", ru: "Джети-Огуз" },
    desc: {
      en: "Three hours past the Seven Bulls red rocks to the Valley of Flowers viewpoint. Calm horses, beginners welcome.",
      ru: "Три часа мимо красных скал «Семь быков» к смотровой над Долиной цветов. Спокойные лошади, подходит новичкам.",
    },
    inc: { en: ["Horse and helmet", "Local horseman", "Tea and bread at the viewpoint"], ru: ["Лошадь и шлем", "Местный проводник", "Чай и хлеб на смотровой"] },
  },
  {
    id: "shyrdak-workshop", cat: "exp", region: "naryn", price: 25, unit: "per_person", days: 1, rating: 4.8, reviews: 88,
    v: ["id", "biz"], host: "Kochkor Felt Co-op", lang: "EN, RU", tags: ["nomad"], season: ALL,
    sc: { k: "meadow", it: "felt", t: "day", s: 81 },
    title: { en: "Shyrdak felt-making workshop in Kochkor", ru: "Мастер-класс по ширдаку в Кочкоре" },
    place: { en: "Kochkor", ru: "Кочкор" },
    desc: {
      en: "Make a small felt piece with the women who make shyrdak rugs, learn what the patterns mean and take your work home.",
      ru: "Сделайте небольшое изделие из войлока вместе с мастерицами ширдаков, узнайте значение узоров и заберите работу с собой.",
    },
    inc: { en: ["All materials", "Your felt piece to keep", "Tea and boorsok"], ru: ["Все материалы", "Изделие остаётся у вас", "Чай и боорсоки"] },
  },
  {
    id: "arslanbob-walnut", cat: "tour", region: "jalal-abad", price: 180, unit: "per_person", days: 2, rating: 4.7, reviews: 73,
    v: ["id", "biz", "docs"], host: "Arslanbob Community Tourism", lang: "EN, RU, UZ", tags: ["trekking", "food"], season: WARM, stayIncl: true,
    sc: { k: "forest", t: "day", s: 91 },
    title: { en: "Arslanbob walnut forest and waterfalls", ru: "Арсланбоб: ореховый лес и водопады" },
    place: { en: "Arslanbob", ru: "Арсланбоб" },
    desc: {
      en: "Walk through the largest wild walnut forest in the world to the 80 m waterfall, stay with an Uzbek-Kyrgyz family in the village.",
      ru: "Прогулка через крупнейший в мире дикий ореховый лес к 80-метровому водопаду, ночёвка в семье в селе.",
    },
    inc: { en: ["Homestay, 1 night", "All meals", "Local guide", "Waterfall hike"], ru: ["Ночь в семье", "Полное питание", "Местный гид", "Поход к водопаду"] },
    itin: {
      en: ["Arrive in Arslanbob, walk through the walnut forest, dinner with the family", "Hike to the big waterfall, lunch in the village, depart"],
      ru: ["Приезд в Арсланбоб, прогулка по ореховому лесу, ужин в семье", "Поход к большому водопаду, обед в селе, отъезд"],
    },
  },
  {
    id: "skazka-sunset", cat: "exp", region: "issyk-kul", price: 30, unit: "per_person", days: 1, rating: 4.6, reviews: 141,
    v: ["id"], host: "South Shore Walks", lang: "EN, RU", tags: ["trekking"], season: WARM,
    sc: { k: "canyon", t: "dusk", s: 101 },
    title: { en: "Skazka canyon sunset hike", ru: "Закат в каньоне Сказка" },
    place: { en: "Tosor", ru: "Тосор" },
    desc: {
      en: "An easy two-hour walk through red clay formations, timed for the light on the lake at sunset.",
      ru: "Лёгкая двухчасовая прогулка среди красных глиняных скал, к закатному свету над озером.",
    },
    inc: { en: ["Guide", "Head torch", "Transport from Tamga"], ru: ["Гид", "Налобный фонарь", "Трансфер из Тамги"] },
  },
  {
    id: "karakol-ski", cat: "exp", region: "issyk-kul", price: 60, unit: "per_person", days: 1, rating: 4.7, reviews: 59,
    v: ["id", "biz"], host: "Karakol Ski Desk", lang: "EN, RU", tags: ["ski"], season: [11, 0, 1, 2],
    sc: { k: "peaks", t: "winter", s: 111 },
    title: { en: "Ski day at Karakol ski base", ru: "День на горнолыжной базе Каракол" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: {
      en: "Lift pass, ski or board rental and transport from town. Slopes up to 3,040 m among the spruce forest.",
      ru: "Ски-пасс, прокат лыж или сноуборда и трансфер из города. Трассы до 3040 м среди елового леса.",
    },
    inc: { en: ["Day lift pass", "Ski or snowboard rental", "Transfer from Karakol"], ru: ["Ски-пасс на день", "Прокат лыж или сноуборда", "Трансфер из Каракола"] },
  },
  {
    id: "family-dinner", cat: "exp", region: "chuy", price: 22, unit: "per_person", days: 1, rating: 4.9, reviews: 176,
    v: ["id"], host: "Family Toktosunov", lang: "EN, RU", tags: ["food", "nomad"], season: ALL,
    sc: { k: "meadow", it: "yurt", t: "dusk", s: 121 },
    title: { en: "Kyrgyz dinner with a family in Bishkek", ru: "Кыргызский ужин в семье в Бишкеке" },
    place: { en: "Bishkek", ru: "Бишкек" },
    desc: {
      en: "Beshbarmak, plov and boorsok at a family table, with the story of each dish and a toast or two.",
      ru: "Бешбармак, плов и боорсоки за семейным столом, с историей каждого блюда и парой тостов.",
    },
    inc: { en: ["Three-course dinner", "Tea and dessert", "Recipe card"], ru: ["Ужин из трёх блюд", "Чай и десерт", "Карточка с рецептом"] },
  },
  {
    id: "rent-4x4", cat: "rent", kind: "car", deposit: 300, region: "issyk-kul", price: 75, unit: "per_day", rating: 4.8, reviews: 41,
    v: ["id", "biz"], host: "Mountain Wheels", lang: "EN, RU", tags: [], season: ALL, sc: { k: "city", s: 1 },
    title: { en: "4x4 off-road car, Karakol", ru: "Внедорожник 4x4, Каракол" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: { en: "For mountain roads to Song-Kul or Engilchek. Pick up in Karakol.", ru: "Для горных дорог к Сон-Кулю и дальним ущельям. Выдача в Караколе." },
    inc: { en: ["Third-party insurance", "Spare wheel", "Unlimited mileage"], ru: ["Страховка ответственности", "Запасное колесо", "Пробег без ограничений"] },
  },
  {
    id: "rent-sedan", cat: "rent", kind: "car", deposit: 200, region: "chuy", price: 40, unit: "per_day", rating: 4.6, reviews: 87,
    v: ["id", "biz"], host: "Bishkek Auto Rent", lang: "EN, RU", tags: [], season: ALL, sc: { k: "city", s: 1 },
    title: { en: "Sedan with automatic gearbox, Bishkek", ru: "Седан с автоматом, Бишкек" },
    place: { en: "Bishkek", ru: "Бишкек" },
    desc: { en: "For city and paved roads. Airport delivery on request.", ru: "Для города и асфальтовых дорог. Подача в аэропорт по запросу." },
    inc: { en: ["Third-party insurance", "300 km per day"], ru: ["Страховка ответственности", "300 км в сутки"] },
  },
  {
    id: "rent-minivan", cat: "rent", kind: "car", deposit: 300, region: "chuy", price: 90, unit: "per_day", rating: 4.7, reviews: 33,
    v: ["id", "biz"], host: "Bishkek Auto Rent", lang: "EN, RU", tags: [], season: ALL, sc: { k: "city", s: 1 },
    title: { en: "Minivan for 7 with a driver", ru: "Минивэн на 7 мест с водителем" },
    place: { en: "Bishkek", ru: "Бишкек" },
    desc: { en: "A driver who knows the mountain roads. Good for a family or a small group.", ru: "Водитель знает горные дороги. Удобно для семьи или небольшой группы." },
    inc: { en: ["Driver", "Fuel up to 200 km per day"], ru: ["Водитель", "Топливо до 200 км в сутки"] },
  },
  {
    id: "rent-tent", cat: "rent", kind: "gear", deposit: 50, region: "issyk-kul", price: 9, unit: "per_day", rating: 4.8, reviews: 64,
    v: ["id", "biz"], host: "Karakol Gear", lang: "EN, RU", tags: [], season: WARM, sc: { k: "city", s: 1 },
    title: { en: "Two-person trekking tent", ru: "Двухместная треккинговая палатка" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: { en: "A three-season tent for the Ala-Kul and Jyrgalan routes.", ru: "Трёхсезонная палатка для маршрутов на Ала-Куль и в Жыргалан." },
    inc: { en: ["Tent and pegs", "Ground sheet"], ru: ["Палатка и колышки", "Подстилка под дно"] },
  },
  {
    id: "rent-sleeping-bag", cat: "rent", kind: "gear", deposit: 30, region: "issyk-kul", price: 5, unit: "per_day", rating: 4.7, reviews: 52,
    v: ["id", "biz"], host: "Karakol Gear", lang: "EN, RU", tags: [], season: WARM, sc: { k: "city", s: 1 },
    title: { en: "Warm sleeping bag and mat", ru: "Тёплый спальник и коврик" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: { en: "Comfort down to -5 °C, washed after every trip.", ru: "Комфорт до -5 °C, стирается после каждой поездки." },
    inc: { en: ["Sleeping bag", "Foam mat"], ru: ["Спальный мешок", "Пенка"] },
  },
  {
    id: "rent-ski", cat: "rent", kind: "gear", deposit: 100, region: "issyk-kul", price: 18, unit: "per_day", rating: 4.6, reviews: 29,
    v: ["id", "biz"], host: "Karakol Gear", lang: "EN, RU", tags: [], season: [11, 0, 1, 2], sc: { k: "city", s: 1 },
    title: { en: "Ski or snowboard set", ru: "Комплект лыж или сноуборд" },
    place: { en: "Karakol", ru: "Каракол" },
    desc: { en: "Set for the Karakol ski base, fitted to your height.", ru: "Комплект для горнолыжной базы Каракол, подбирается по росту." },
    inc: { en: ["Skis or board", "Boots", "Poles"], ru: ["Лыжи или доска", "Ботинки", "Палки"] },
  },
];

const L3 = (en: string, ru: string, ky: string) => ({ en, ru, ky });
/** Group size, prices by season, child prices, paid options and places per day. */
const ENRICH: Record<string, Partial<Listing>> = deep({
  "song-kul-nomads": {
    group: [2, 10], kid: 60, spots: 16, seasonPrice: [{ months: [6, 7], price: 270 }],
    exc: { en: ["Flights and visas", "Travel insurance", "Alcohol", "Tips"], ru: ["Авиабилеты и визы", "Страховка", "Алкоголь", "Чаевые"], ky: ["Авиабилеттер жана визалар", "Камсыздандыруу", "Алкоголь", "Чайпул"] },
    extras: [{ id: "horse", name: L3("Extra horse ride, 2 hours", "Дополнительная конная прогулка, 2 часа", "Кошумча атчан жүрүү, 2 саат"), price: 20 }, { id: "felt", name: L3("Felt-making workshop", "Мастер-класс по валянию войлока", "Кийиз жасоо сабагы"), price: 12 }],
  },
  "ala-kul-trek": {
    group: [2, 8], spots: 12, seasonPrice: [{ months: [7, 8], price: 340 }],
    exc: { en: ["Personal gear", "Travel insurance", "Alcohol"], ru: ["Личное снаряжение", "Страховка", "Алкоголь"], ky: ["Жеке жабдуу", "Камсыздандыруу", "Алкоголь"] },
    extras: [{ id: "porter", name: L3("Porter for your bag", "Носильщик для рюкзака", "Рюкзакка ташуучу"), price: 45 }],
  },
  "arslanbob-walnut": {
    group: [2, 8], kid: 70, spots: 14, seasonPrice: [{ months: [8, 9], price: 200 }],
    exc: { en: ["Travel insurance", "Personal expenses"], ru: ["Страховка", "Личные расходы"], ky: ["Камсыздандыруу", "Жеке чыгымдар"] },
  },
  "chunkurchak-bridge": { group: [1, 12], kid: 50, spots: 24, extras: [{ id: "photo", name: L3("Photo session at the bridge", "Фотосессия на мосту", "Көпүрөдө фотосессия"), price: 10 }] },
  "ala-archa-day": { group: [1, 12], kid: 50, spots: 24 },
  "tamga-yurt-camp": { spots: 24, kid: 50, seasonPrice: [{ months: [6, 7], price: 55 }] },
  "jeti-oguz-horse": { group: [1, 8], kid: 50, spots: 10, extras: [{ id: "photo", name: L3("Photo session on horseback", "Фотосессия верхом", "Атта фотосессия"), price: 10 }] },
  "shyrdak-workshop": { group: [1, 10], kid: 50, spots: 12 },
  "skazka-sunset": { kid: 50, spots: 20 },
  "family-dinner": { group: [1, 8], kid: 50, spots: 12 },
});

export const LISTINGS: Listing[] = deep(SOURCE.map((x) => {
  const k = KY[x.id], a = AR[x.id], z = ZH[x.id];
  return {
    ...x,
    title: { ...x.title, ky: k.title, ar: a?.title, zh: z?.title },
    place: { ...x.place, ky: k.place, ar: a?.place, zh: z?.place },
    desc: { ...x.desc, ky: k.desc, ar: a?.desc, zh: z?.desc },
    inc: { ...x.inc, ky: k.inc, ar: a?.inc, zh: z?.inc },
    itin: x.itin && { ...x.itin, ky: k.itin ?? x.itin.ru, ar: a?.itin, zh: z?.itin },
    ...ENRICH[x.id],
  };
}));

export const SAMPLE_REVIEWS: { name: LStr; text: LStr }[] = deep([
  { name: { en: "Laura, Germany", ru: "Лаура, Германия", ky: "Лаура, Германия" }, text: { en: "Everything matched the listing. The host met us on time and the food was excellent.", ru: "Всё совпало с описанием. Хозяин встретил вовремя, еда была отличной.", ky: "Баары сүрөттөмөгө туура келди. Кожоюн убагында тосуп алды, тамак эң сонун болду." } },
  { name: { en: "Kenji, Japan", ru: "Кэндзи, Япония", ky: "Кэндзи, Япония" }, text: { en: "Well organised and honest about the weather. Would book this host again.", ru: "Хорошая организация и честно предупредили о погоде. Забронирую снова.", ky: "Жакшы уюштурулган, аба ырайы тууралуу чынын айтышты. Дагы брондойм." } },
  { name: { en: "Amira, UAE", ru: "Амира, ОАЭ", ky: "Амира, БАЭ" }, text: { en: "Clean, safe and friendly. Paying by card through the platform was easy.", ru: "Чисто, безопасно и дружелюбно. Оплатить картой через платформу было просто.", ky: "Таза, коопсуз жана достук маанай. Платформа аркылуу карта менен төлөө оңой болду." } },
  { name: { en: "Tom, UK", ru: "Том, Великобритания", ky: "Том, Улуу Британия" }, text: { en: "Great value. The guide spoke good English and knew every family on the way.", ru: "Отличное соотношение цены и качества. Гид хорошо говорит по-английски и знает всех по пути.", ky: "Баасына татыктуу. Гид англисче жакшы сүйлөйт жана жолдогу ар бир үй-бүлөнү тааныйт." } },
]);

export const tr = (s: LStr, locale: keyof LStr) => s[locale];

export function seasonText(l: { season: number[] }, months: string[], allYear: string) {
  return l.season.length === 12 ? allYear : l.season.map((m) => months[m]).join(", ");
}
