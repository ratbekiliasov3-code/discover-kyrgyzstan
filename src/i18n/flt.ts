import { fb } from "@/lib/fallback";
/** Extra catalogue filters. */
export const FLT = fb({
  en: { date: "Start date", people: "Travellers", anyN: "Any number", language: "Guide language", format: "Format", all: "All", single: "Separate service", pack: "All-inclusive package", free: "Free on this date", n: ["traveller", "travellers"] },
  ru: { date: "Дата начала", people: "Путешественников", anyN: "Любое число", language: "Язык хозяина", format: "Формат", all: "Все", single: "Отдельная услуга", pack: "Пакет «всё включено»", free: "Свободно на эту дату", n: ["человек", "человека", "человек"] },
  ky: { date: "Башталыш күнү", people: "Саякатчылар", anyN: "Каалаган сан", language: "Ээсинин тили", format: "Формат", all: "Баары", single: "Өзүнчө кызмат", pack: "«Баары камтылган» пакет", free: "Бул күнгө бош", n: ["адам"] },
});
