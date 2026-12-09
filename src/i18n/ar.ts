import { merge } from "@/lib/fallback";
import en, { type Dict } from "./en";

/** Arabic: the main navigation, categories and home page. Everything else shows English until it is translated. */
const ar = merge<Dict>(en, {
  meta: { title: "اكتشف قيرغيزستان: جولات وإقامة ومرشدون", desc: "احجز جولات ومخيمات اليورت وفنادق ومرشدين ونقلاً في قيرغيزستان من مضيفين محليين موثوقين." },
  tagline: "بلد واحد. منصة سفر واحدة.",
  nav: { tripsShort: "الرحلات", bookings: "رحلاتي", explore: "استكشف", planner: "مخطط الرحلة", business: "للأعمال", saved: "المحفوظات", login: "تسجيل الدخول", register: "إنشاء حساب", logout: "تسجيل الخروج", dashboard: "لوحة التحكم", language: "اللغة" },
  cats: { tour: "جولة", stay: "إقامة", guide: "مرشد", transfer: "نقل", exp: "تجربة", rent: "تأجير" },
  catsPlural: { tour: "الجولات", stay: "الإقامة", guide: "المرشدون", transfer: "النقل", exp: "التجارب", rent: "التأجير" },
  regions: { all: "كل قيرغيزستان", "issyk-kul": "إيسيك كول وكاراكول", naryn: "نارين وسونغ كول", "jalal-abad": "أرسلانبوب", chuy: "بيشكيك" },
  regionShort: { "issyk-kul": "إيسيك كول", naryn: "نارين", "jalal-abad": "جلال آباد", chuy: "تشوي" },
  units: { per_person: "للشخص", per_night: "لليلة", per_day: "لليوم", per_car: "للسيارة", per_hour: "للساعة", per_group: "للمجموعة" },
  months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  common: { save: "حفظ", sample: "بيانات تجريبية للنموذج.", total: "الإجمالي", allYear: "طوال العام" },
  home: { h1: "جولات وإقامة ومرشدون في أنحاء قيرغيزستان", sub: "مضيفون محليون موثوقون ورحلتك كاملة في مكان واحد.", everything: "الكل", search: "بحث", where: "أين", what: "ماذا", when: "متى", travellers: "المسافرون" },
});
export default ar;
