import type { Locale } from "./types";
import { deep } from "./fallback";

/* Prepared answers shown while no Claude access is configured (presentations). */
type Topic = { keys: RegExp; answer: Record<Locale, string> };

const TOPICS: Topic[] = deep<Topic[]>([
  {
    keys: /visa|виза|визу|визы/i,
    answer: {
      en: "Citizens of many countries can visit Kyrgyzstan without a visa for a limited stay, others can apply for an e-visa. Rules depend on your passport, so check evisa.e-gov.kg or the nearest embassy before you travel.",
      ru: "Граждане многих стран въезжают в Кыргызстан без визы на ограниченный срок, остальные могут оформить электронную визу. Правила зависят от паспорта, поэтому перед поездкой проверьте на evisa.e-gov.kg или в посольстве.",
      ky: "Көп өлкөнүн жарандары Кыргызстанга чектелген мөөнөткө визасыз келе алат, калгандары электрондук виза алат. Эреже паспортуңузга жараша, андыктан сапардын алдында evisa.e-gov.kg сайтынан же элчиликтен текшериңиз.",
    },
  },
  {
    keys: /take|pack|взять|брать|алуу|алып/i,
    answer: {
      en: "For the mountains: warm layers, a waterproof jacket, broken-in boots, a hat, sunscreen, sunglasses, a water bottle and a small first-aid kit. Nights are cold even in July.",
      ru: "В горы возьмите тёплые слои, непромокаемую куртку, разношенные ботинки, шапку, крем от солнца, очки, бутылку воды и маленькую аптечку. Ночью холодно даже в июле.",
      ky: "Тоого жылуу кийим, суу өткөрбөгөн куртка, кийилип көнгөн бут кийим, баш кийим, күндөн коргоочу май, көз айнек, суу жана кичинекей дары кутусун алыңыз. Июлда да түнкүсүн суук.",
    },
  },
  {
    keys: /cold|weather|холод|погод|суук|аба/i,
    answer: {
      en: "Song-Kul lies at about 3,000 m. In September days are cool and nights drop below freezing, and many yurt camps close during the month. Check with the host before you go.",
      ru: "Сон-Куль лежит на высоте около 3000 м. В сентябре днём прохладно, ночью бывает ниже нуля, и многие юрточные лагеря в этом месяце закрываются. Уточните у хозяина перед выездом.",
      ky: "Соң-Көл болжол менен 3000 м бийиктикте. Сентябрда күндүз салкын, түнкүсүн аяз болот, көп боз үй лагерлери ушул айда жабылат. Жолго чыгаардан мурун кожоюндан тактаңыз.",
    },
  },
]);

const OTHER = deep<Record<Locale, string>>({
  en: "This is a demo with prepared answers. Ask about visas, what to pack for the mountains or the weather at Song-Kul.",
  ru: "Это демо с готовыми ответами. Спросите про визу, что взять в горы или погоду на Сон-Куле.",
  ky: "Бул даяр жооптору бар демо. Виза, тоого эмне алуу же Соң-Көлдөгү аба ырайы жөнүндө сураңыз.",
});

export const demoAnswer = (locale: Locale, question: string) =>
  TOPICS.find((x) => x.keys.test(question))?.answer[locale] ?? OTHER[locale];
