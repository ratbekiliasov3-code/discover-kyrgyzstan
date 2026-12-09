import { fb } from "@/lib/fallback";
/** Texts of the finance blocks and the export. */
export const FIN = fb({
  en: {
    title: "Finance", sub: "Confirmed bookings and what you receive after the platform commission", gross: "Confirmed sales", fee: "Commission", mine: "Yours", open: "Awaiting payment", paidOut: "Received",
    cols: ["Date", "Service", "Total", "Commission", "To you", "Payment"], empty: "Confirmed bookings will appear here", feeNote: "Commission is saved with each booking and does not change later",
    stats: "Statistics", bookings: "Bookings", confirmed: "Confirmed", lost: "Declined or cancelled", waiting: "Waiting for the host", gmv: "Order volume", income: "Commission income", incomeSub: "of which paid", avg: "Average order",
    byCat: "Sales by category", export: "Download CSV", exportNote: "Opens in Excel",
    csv: ["Code", "Order", "Date", "Service", "Category", "Traveller", "Email", "Travellers", "Total", "Rate", "Commission", "Partner", "Booking", "Payment"],
    status: { sent: "Waiting", confirmed: "Confirmed", declined: "Declined", cancelled: "Cancelled" }, pay: { awaiting: "Awaiting payment", paid: "Paid", none: "" },
  },
  ru: {
    title: "Финансы", sub: "Подтверждённые брони и то, что вы получаете после комиссии платформы", gross: "Подтверждено на сумму", fee: "Комиссия", mine: "Вам", open: "Ожидает оплаты", paidOut: "Получено",
    cols: ["Дата", "Услуга", "Сумма", "Комиссия", "Вам", "Оплата"], empty: "Здесь появятся подтверждённые брони", feeNote: "Комиссия сохраняется вместе с бронью и потом не меняется",
    stats: "Статистика", bookings: "Брони", confirmed: "Подтверждено", lost: "Отклонено или отменено", waiting: "Ждут хозяина", gmv: "Объём заказов", income: "Доход с комиссии", incomeSub: "из них оплачено", avg: "Средний заказ",
    byCat: "Продажи по категориям", export: "Скачать CSV", exportNote: "Открывается в Excel",
    csv: ["Код", "Заказ", "Дата", "Услуга", "Категория", "Турист", "Email", "Человек", "Сумма", "Ставка", "Комиссия", "Партнёру", "Бронь", "Оплата"],
    status: { sent: "Ожидает", confirmed: "Подтверждена", declined: "Отклонена", cancelled: "Отменена" }, pay: { awaiting: "Ожидает оплаты", paid: "Оплачено", none: "" },
  },
  ky: {
    title: "Каржы", sub: "Ырасталган брондор жана платформа комиссиясынан кийин алганыңыз", gross: "Ырасталган сатуу", fee: "Комиссия", mine: "Сизге", open: "Төлөм күтүлүүдө", paidOut: "Алынды",
    cols: ["Күнү", "Кызмат", "Сумма", "Комиссия", "Сизге", "Төлөм"], empty: "Ырасталган брондор бул жерде көрүнөт", feeNote: "Комиссия бронь менен кошо сакталат жана кийин өзгөрбөйт",
    stats: "Статистика", bookings: "Брондор", confirmed: "Ырасталды", lost: "Четке кагылган же жокко чыгарылган", waiting: "Ээсин күтүүдө", gmv: "Заказдардын көлөмү", income: "Комиссиядан киреше", incomeSub: "анын ичинде төлөндү", avg: "Орточо заказ",
    byCat: "Категория боюнча сатуу", export: "CSV жүктөө", exportNote: "Excelде ачылат",
    csv: ["Код", "Заказ", "Күнү", "Кызмат", "Категория", "Саякатчы", "Email", "Адам", "Сумма", "Ставка", "Комиссия", "Өнөктөшкө", "Бронь", "Төлөм"],
    status: { sent: "Күтүүдө", confirmed: "Ырасталды", declined: "Четке кагылды", cancelled: "Жокко чыгарылды" }, pay: { awaiting: "Төлөм күтүлүүдө", paid: "Төлөндү", none: "" },
  },
});
