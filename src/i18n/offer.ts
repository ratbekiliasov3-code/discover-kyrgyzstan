import { fb } from "@/lib/fallback";
/** Texts for packages, flexible prices, places and the extra fields of the partner form. */
export const OFFER = fb({
  en: {
    pack: "All-inclusive package", group: "Group", groupOf: "{a}–{b} travellers", notIncluded: "Not included", extras: "Optional extras", extraPer: "per traveller",
    kids: "Children under 12", adults: "Adults", kidNote: "Children under 12 pay {p}% of the adult price", seasonNote: "Price changes with the season", hours: "Hours",
    left: "Places left: {n}", noPlaces: "No places left on these dates", groupWarn: "This offer takes {a}–{b} travellers", full: "Not enough places on this date, the booking cannot be confirmed", opts: "Options",
    form: {
      more: "Format, group and prices", format: "Format", single: "Separate service", pack: "All-inclusive package", groupMin: "Smallest group", kid: "Child price, % of adult (empty: no child price)", spots: "Places per day (empty: no limit)",
      excludes: "Not included, one per line", extras: "Paid options, one per line: Name = price", extrasPh: "Horse ride = 20\nPhoto session = 10", seasonal: "Other prices by season, one per line: months = price", seasonalPh: "6,7,8 = 280",
      packHint: "Describe the days under “Day by day”, what is included and what is not. The price is for the whole package.",
    },
  },
  ru: {
    pack: "Пакет «всё включено»", group: "Группа", groupOf: "{a}–{b} человек", notIncluded: "Не входит в цену", extras: "Дополнительные опции", extraPer: "за человека",
    kids: "Дети до 12 лет", adults: "Взрослые", kidNote: "Дети до 12 лет платят {p}% от цены взрослого", seasonNote: "Цена меняется по сезону", hours: "Часы",
    left: "Осталось мест: {n}", noPlaces: "На эти даты мест нет", groupWarn: "Предложение для группы {a}–{b} человек", full: "На эту дату не хватает мест, бронь нельзя подтвердить", opts: "Опции",
    form: {
      more: "Формат, группа и цены", format: "Формат", single: "Отдельная услуга", pack: "Пакет «всё включено»", groupMin: "Минимум в группе", kid: "Цена для ребёнка, % от взрослой (пусто: нет детской цены)", spots: "Мест в день (пусто: без ограничения)",
      excludes: "Не входит в цену, по одному в строке", extras: "Платные опции, по одной в строке: Название = цена", extrasPh: "Конная прогулка = 20\nФотосессия = 10", seasonal: "Другие цены по сезонам, по одной в строке: месяцы = цена", seasonalPh: "6,7,8 = 280",
      packHint: "Опишите дни в «По дням», что входит и что не входит. Цена указывается за весь пакет.",
    },
  },
  ky: {
    pack: "«Баары камтылган» пакет", group: "Топ", groupOf: "{a}–{b} адам", notIncluded: "Баага кирбейт", extras: "Кошумча опциялар", extraPer: "бир адамга",
    kids: "12 жашка чейинки балдар", adults: "Чоңдор", kidNote: "12 жашка чейинки балдар чоңдун баасынын {p}% төлөйт", seasonNote: "Баа сезонго жараша өзгөрөт", hours: "Саат",
    left: "Бош орун: {n}", noPlaces: "Бул күндөргө бош орун жок", groupWarn: "Сунуш {a}–{b} адамдык топко", full: "Бул күнгө орун жетпейт, брондууну ырастоого болбойт", opts: "Опциялар",
    form: {
      more: "Формат, топ жана баалар", format: "Формат", single: "Өзүнчө кызмат", pack: "«Баары камтылган» пакет", groupMin: "Топтогу эң аз адам", kid: "Бала баасы, чоңдун %ы (бош: бала баасы жок)", spots: "Күнүнө орун (бош: чектөөсүз)",
      excludes: "Баага кирбейт, ар бири бир сапта", extras: "Акы төлөнүүчү опциялар: Аталышы = баасы", extrasPh: "Атчан жүрүү = 20\nФотосессия = 10", seasonal: "Сезон боюнча башка баалар: айлар = баасы", seasonalPh: "6,7,8 = 280",
      packHint: "Күндөрдү «Күндөр боюнча» бөлүмүндө, эмне кирерин жана кирбесин сүрөттөңүз. Баа бүт пакетке.",
    },
  },
  ar: {
    pack: "باقة شاملة كل شيء", group: "المجموعة", groupOf: "{a}–{b} مسافرين", notIncluded: "غير مشمول", extras: "إضافات اختيارية", extraPer: "للمسافر",
    kids: "الأطفال دون 12 عامًا", adults: "البالغون", kidNote: "يدفع الأطفال دون 12 عامًا {p}% من سعر البالغ", seasonNote: "يتغير السعر حسب الموسم", hours: "الساعات",
    left: "الأماكن المتبقية: {n}", noPlaces: "لا توجد أماكن متبقية في هذه التواريخ", groupWarn: "يستقبل هذا العرض {a}–{b} مسافرين", full: "لا توجد أماكن كافية في هذا التاريخ، ولا يمكن تأكيد الحجز", opts: "الخيارات",
    form: {
      more: "الصيغة والمجموعة والأسعار", format: "الصيغة", single: "خدمة منفصلة", pack: "باقة شاملة كل شيء", groupMin: "أصغر مجموعة", kid: "سعر الطفل، % من سعر البالغ (فارغ: لا سعر للطفل)", spots: "الأماكن في اليوم (فارغ: بلا حد)",
      excludes: "غير مشمول، عنصر في كل سطر", extras: "خيارات مدفوعة، عنصر في كل سطر: الاسم = السعر", extrasPh: "ركوب الخيل = 20\nجلسة تصوير = 10", seasonal: "أسعار أخرى حسب الموسم، سطر لكل موسم: الأشهر = السعر", seasonalPh: "6,7,8 = 280",
      packHint: "صف الأيام تحت «يومًا بيوم» وما هو مشمول وما ليس مشمولًا. السعر للباقة كاملة.",
    },
  },
  zh: {
    pack: "全包套餐", group: "团体", groupOf: "{a}–{b} 位旅客", notIncluded: "不包含", extras: "可选附加项", extraPer: "每位旅客",
    kids: "12 岁以下儿童", adults: "成人", kidNote: "12 岁以下儿童按成人价格的 {p}% 收费", seasonNote: "价格随季节变化", hours: "小时",
    left: "剩余名额：{n}", noPlaces: "这些日期已无名额", groupWarn: "此服务接待 {a}–{b} 位旅客", full: "该日期名额不足，订单无法确认", opts: "选项",
    form: {
      more: "形式、团体与价格", format: "形式", single: "单项服务", pack: "全包套餐", groupMin: "最小成团人数", kid: "儿童价，占成人价的 %（留空：无儿童价）", spots: "每日名额（留空：不限）",
      excludes: "不包含项，每行一项", extras: "付费选项，每行一项：名称 = 价格", extrasPh: "骑马 = 20\n拍照 = 10", seasonal: "按季节的其他价格，每行一项：月份 = 价格", seasonalPh: "6,7,8 = 280",
      packHint: "在“每日行程”中写明每天安排、包含和不包含的内容。价格为整个套餐的价格。",
    },
  },
});
