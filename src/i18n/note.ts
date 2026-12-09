import { fb } from "@/lib/fallback";
/** Notifications to the traveller: the prototype shows the "email" here. */
export const NOTE = fb({
  en: { title: "Notifications", mail: "Email sent to you", confirmed: "Booking confirmed: {name}", declined: "Booking declined: {name}", paid: "Payment received: {name}", rejected: "Offer rejected: {name}", read: "Mark as read", none: "No notifications" },
  ru: { title: "Уведомления", mail: "Письмо отправлено вам", confirmed: "Бронь подтверждена: {name}", declined: "Бронь отклонена: {name}", paid: "Оплата получена: {name}", rejected: "Предложение отклонено: {name}", read: "Прочитано", none: "Уведомлений нет" },
  ky: { title: "Билдирмелер", mail: "Сизге кат жөнөтүлдү", confirmed: "Бронь ырасталды: {name}", declined: "Бронь четке кагылды: {name}", paid: "Төлөм алынды: {name}", rejected: "Сунуш четке кагылды: {name}", read: "Окулду", none: "Билдирме жок" },
  ar: { title: "الإشعارات", mail: "تم إرسال بريد إليك", confirmed: "تم تأكيد الحجز: {name}", declined: "تم رفض الحجز: {name}", paid: "تم استلام الدفع: {name}", rejected: "تم رفض العرض: {name}", read: "تعليم كمقروء", none: "لا توجد إشعارات" },
  zh: { title: "通知", mail: "已向你发送邮件", confirmed: "订单已确认：{name}", declined: "订单被拒绝：{name}", paid: "已收到付款：{name}", rejected: "服务被拒绝：{name}", read: "标为已读", none: "没有通知" },
});
