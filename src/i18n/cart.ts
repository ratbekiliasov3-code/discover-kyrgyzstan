import { fb } from "@/lib/fallback";
/** Texts of the cart, order and payment status. */
export const CART = fb({
  en: {
    add: "Add to cart", added: "Added to cart", open: "Open cart", title: "Cart", sub: "Several services, one order. Each host confirms their own part",
    empty: "The cart is empty", emptyP: "Add tours, stays or transfers and send them all at once", toCatalogue: "Open the catalogue", remove: "Remove",
    send: "Send all requests", closed: "This date is closed, remove the item or choose another date", doneH: "Order sent", doneP: "Each host answers separately. Statuses are in My trips",
    order: "Order", orderCode: "Order number", items: ["service", "services", "services"], awaiting: "Awaiting payment", paid: "Paid", payNote: "Payment after the host confirms",
    partial: "Some services were declined. Keep the rest or cancel them below", payments: "Payments", noPayments: "Nothing waits for payment", markPaid: "Mark as paid", paidCount: "Paid",
  },
  ru: {
    add: "В корзину", added: "Добавлено в корзину", open: "Открыть корзину", title: "Корзина", sub: "Несколько услуг в одном заказе. Каждый хозяин подтверждает свою часть",
    empty: "В корзине пусто", emptyP: "Добавьте туры, жильё или трансферы и отправьте всё сразу", toCatalogue: "Открыть каталог", remove: "Убрать",
    send: "Отправить все заявки", closed: "Эта дата закрыта, уберите услугу или выберите другую дату", doneH: "Заказ отправлен", doneP: "Каждый хозяин отвечает отдельно. Статусы в разделе «Мои поездки»",
    order: "Заказ", orderCode: "Номер заказа", items: ["услуга", "услуги", "услуг"], awaiting: "Ожидает оплаты", paid: "Оплачено", payNote: "Оплата после подтверждения хозяином",
    partial: "Часть услуг отклонена. Оставшиеся можно сохранить или отменить ниже", payments: "Оплаты", noPayments: "Ничего не ждёт оплаты", markPaid: "Отметить оплаченным", paidCount: "Оплачено",
  },
  ky: {
    add: "Себетке", added: "Себетке кошулду", open: "Себетти ачуу", title: "Себет", sub: "Бир заказда бир нече кызмат. Ар бир ээси өз бөлүгүн ырастайт",
    empty: "Себет бош", emptyP: "Турларды, жайларды же трансферлерди кошуп, баарын бир убакта жөнөтүңүз", toCatalogue: "Каталогду ачуу", remove: "Алып салуу",
    send: "Бардык өтүнмөлөрдү жөнөтүү", closed: "Бул күн жабык, кызматты алып салыңыз же башка күн тандаңыз", doneH: "Заказ жөнөтүлдү", doneP: "Ар бир ээси өзүнчө жооп берет. Статустар «Менин сапарларым» бөлүмүндө",
    order: "Заказ", orderCode: "Заказ номери", items: ["кызмат", "кызмат", "кызмат"], awaiting: "Төлөм күтүлүүдө", paid: "Төлөндү", payNote: "Төлөм ээси ырастагандан кийин",
    partial: "Кээ бир кызматтар четке кагылды. Калгандарын сактап же төмөндө жокко чыгарыңыз", payments: "Төлөмдөр", noPayments: "Төлөм күткөн эч нерсе жок", markPaid: "Төлөндү деп белгилөө", paidCount: "Төлөндү",
  },
});
