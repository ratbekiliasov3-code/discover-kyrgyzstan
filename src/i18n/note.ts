import { fb } from "@/lib/fallback";
/** Notifications to the traveller: the prototype shows the "email" here. */
export const NOTE = fb({
  en: { title: "Notifications", mail: "Email sent to you", confirmed: "Booking confirmed: {name}", declined: "Booking declined: {name}", paid: "Payment received: {name}", rejected: "Offer rejected: {name}", read: "Mark as read", none: "No notifications" },
  ru: { title: "Уведомления", mail: "Письмо отправлено вам", confirmed: "Бронь подтверждена: {name}", declined: "Бронь отклонена: {name}", paid: "Оплата получена: {name}", rejected: "Предложение отклонено: {name}", read: "Прочитано", none: "Уведомлений нет" },
  ky: { title: "Билдирмелер", mail: "Сизге кат жөнөтүлдү", confirmed: "Бронь ырасталды: {name}", declined: "Бронь четке кагылды: {name}", paid: "Төлөм алынды: {name}", rejected: "Сунуш четке кагылды: {name}", read: "Окулду", none: "Билдирме жок" },
});
