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
  ar: {
    add: "أضف إلى السلة", added: "تمت الإضافة إلى السلة", open: "افتح السلة", title: "السلة", sub: "عدة خدمات في طلب واحد. يؤكد كل مضيف جزءه",
    empty: "السلة فارغة", emptyP: "أضف جولات أو إقامة أو نقلًا وأرسلها كلها دفعة واحدة", toCatalogue: "افتح الكتالوج", remove: "إزالة",
    send: "أرسل كل الطلبات", closed: "هذا التاريخ مغلق، أزل العنصر أو اختر تاريخًا آخر", doneH: "تم إرسال الطلب", doneP: "يرد كل مضيف على حدة. الحالات في رحلاتي",
    order: "الطلب", orderCode: "رقم الطلب", items: ["خدمة", "خدمات"], awaiting: "بانتظار الدفع", paid: "مدفوع", payNote: "الدفع بعد تأكيد المضيف",
    partial: "تم رفض بعض الخدمات. احتفظ بالباقي أو ألغِه أدناه", payments: "المدفوعات", noPayments: "لا شيء بانتظار الدفع", markPaid: "تعليم كمدفوع", paidCount: "مدفوع",
  },
  zh: {
    add: "加入购物车", added: "已加入购物车", open: "打开购物车", title: "购物车", sub: "多项服务合并为一个订单。每位主人确认各自的部分",
    empty: "购物车是空的", emptyP: "添加旅行团、住宿或接送，一次全部发送", toCatalogue: "打开目录", remove: "移除",
    send: "发送全部请求", closed: "该日期已关闭，请移除此项或选择其他日期", doneH: "订单已发送", doneP: "每位主人会分别回复。状态可在“我的行程”中查看",
    order: "订单", orderCode: "订单号", items: ["项服务"], awaiting: "等待付款", paid: "已付款", payNote: "主人确认后再付款",
    partial: "部分服务被拒绝。你可以保留其余服务，或在下方取消", payments: "付款", noPayments: "没有待付款项", markPaid: "标为已付款", paidCount: "已付款",
  },
});
