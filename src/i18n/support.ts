import { fb } from "@/lib/fallback";
/** Texts of the support page. Answers match the ones the corner chat gives. */
export const SUPPORT = fb({
  en: {
    title: "Support", sub: "Write to us about a booking, payment or your account",
    topic: "Topic", topics: ["Booking", "Payment", "Account", "Other"], name: "Name", contact: "Email or phone", msg: "Message", send: "Send message",
    sent: "Message saved", again: "Write another", note: "Prototype: messages stay in this browser and are not sent anywhere",
    faqH: "Common questions", inbox: "Support messages", empty: "No messages yet",
    faq: [
      ["How do I book?", "Open an offer, choose a date and the number of travellers, and send the request. The host confirms within a day."],
      ["When do I pay?", "After the host confirms. There is no fee for travellers."],
      ["Can I cancel?", "Free cancellation up to 7 days before the start. Later the host's terms apply, shown before you pay."],
      ["Where are my bookings?", "In My trips. Sign in with the email you booked with."],
    ],
  },
  ru: {
    title: "Техподдержка", sub: "Напишите нам о бронировании, оплате или аккаунте",
    topic: "Тема", topics: ["Бронирование", "Оплата", "Аккаунт", "Другое"], name: "Имя", contact: "Email или телефон", msg: "Сообщение", send: "Отправить",
    sent: "Обращение сохранено", again: "Написать ещё", note: "Прототип: обращения остаются в этом браузере и никуда не отправляются",
    faqH: "Частые вопросы", inbox: "Обращения в поддержку", empty: "Обращений пока нет",
    faq: [
      ["Как забронировать?", "Откройте предложение, выберите дату и число путешественников и отправьте заявку. Организатор подтверждает в течение суток."],
      ["Когда платить?", "После подтверждения организатором. Комиссии для путешественников нет."],
      ["Можно ли отменить?", "Бесплатно до 7 дней до начала. Позже действуют условия организатора, их показывают до оплаты."],
      ["Где мои бронирования?", "В разделе «Мои поездки». Войдите с той почтой, с которой бронировали."],
    ],
  },
  ky: {
    title: "Техникалык колдоо", sub: "Брондоо, төлөм же аккаунт боюнча бизге жазыңыз",
    topic: "Тема", topics: ["Брондоо", "Төлөм", "Аккаунт", "Башка"], name: "Аты", contact: "Email же телефон", msg: "Билдирүү", send: "Жөнөтүү",
    sent: "Кайрылуу сакталды", again: "Дагы жазуу", note: "Прототип: кайрылуулар ушул браузерде калат, эч жакка жөнөтүлбөйт",
    faqH: "Көп берилүүчү суроолор", inbox: "Колдоого кайрылуулар", empty: "Азырынча кайрылуу жок",
    faq: [
      ["Кантип брондойм?", "Сунушту ачып, күндү жана саякатчылардын санын тандап, өтүнмө жөнөтүңүз. Уюштуруучу бир сутканын ичинде ырастайт."],
      ["Качан төлөйм?", "Уюштуруучу ырастагандан кийин. Саякатчылар үчүн комиссия жок."],
      ["Жокко чыгарса болобу?", "Башталышына 7 күн калганга чейин акысыз. Андан кийин уюштуруучунун шарттары колдонулат, алар төлөмгө чейин көрсөтүлөт."],
      ["Брондорум кайда?", "«Менин сапарларым» бөлүмүндө. Брондогон почтаңыз менен кириңиз."],
    ],
  },
});
