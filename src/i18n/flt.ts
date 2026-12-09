import { fb } from "@/lib/fallback";
/** Extra catalogue filters. */
export const FLT = fb({
  en: { date: "Start date", people: "Travellers", anyN: "Any number", language: "Guide language", format: "Format", all: "All", single: "Separate service", pack: "All-inclusive package", free: "Free on this date", n: ["traveller", "travellers"] },
  ru: { date: "Дата начала", people: "Путешественников", anyN: "Любое число", language: "Язык хозяина", format: "Формат", all: "Все", single: "Отдельная услуга", pack: "Пакет «всё включено»", free: "Свободно на эту дату", n: ["человек", "человека", "человек"] },
  ky: { date: "Башталыш күнү", people: "Саякатчылар", anyN: "Каалаган сан", language: "Ээсинин тили", format: "Формат", all: "Баары", single: "Өзүнчө кызмат", pack: "«Баары камтылган» пакет", free: "Бул күнгө бош", n: ["адам"] },
  ar: { date: "تاريخ البداية", people: "المسافرون", anyN: "أي عدد", language: "لغة المرشد", format: "الصيغة", all: "الكل", single: "خدمة منفصلة", pack: "باقة شاملة كل شيء", free: "متاح في هذا التاريخ", n: ["مسافر", "مسافرون"] },
  zh: { date: "开始日期", people: "人数", anyN: "不限人数", language: "向导语言", format: "形式", all: "全部", single: "单项服务", pack: "全包套餐", free: "该日期有空位", n: ["位旅客"] },
});
