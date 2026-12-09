import type { LStr } from "./types";
import { deep } from "./fallback";

/** DRAFT texts that describe how the product is meant to work. A lawyer must check them before launch. */
export const LEGAL_DOCS = ["terms", "privacy", "refunds"] as const;
export type LegalDoc = (typeof LEGAL_DOCS)[number];

export const LEGAL = deep<Record<LegalDoc, { title: LStr; parts: { h: LStr; p: LStr }[] }>>({
  terms: {
    title: { en: "Terms of use", ru: "Условия использования", ky: "Колдонуу шарттары" },
    parts: [
      { h: { en: "What the platform does", ru: "Что делает платформа", ky: "Платформа эмне кылат" },
        p: { en: "Discover Kyrgyzstan connects travellers with local hosts. The host provides the service and is responsible for it.", ru: "Discover Kyrgyzstan соединяет путешественников с местными хозяевами. Услугу оказывает хозяин, и он за неё отвечает.", ky: "Discover Kyrgyzstan саякатчыларды жергиликтүү кожоюндар менен байланыштырат. Кызматты кожоюн көрсөтөт жана ал үчүн жооп берет." } },
      { h: { en: "Booking", ru: "Бронирование", ky: "Брондоо" },
        p: { en: "A booking is a request. It becomes confirmed when the host accepts it. You pay only after confirmation.", ru: "Бронирование — это заявка. Оно считается подтверждённым, когда хозяин его принял. Оплата только после подтверждения.", ky: "Брондоо — бул өтүнмө. Кожоюн кабыл алганда ырасталган болуп эсептелет. Төлөм ырасталгандан кийин гана." } },
      { h: { en: "Fees", ru: "Комиссия", ky: "Комиссия" },
        p: { en: "Travellers pay no booking fee. Partners pay a commission on each completed booking.", ru: "Путешественники не платят сбор за бронирование. Партнёры платят комиссию с каждого состоявшегося бронирования.", ky: "Саякатчылар брондоо жыйымын төлөбөйт. Өнөктөштөр ар бир ишке ашкан брондоодон комиссия төлөйт." } },
      { h: { en: "Reviews", ru: "Отзывы", ky: "Пикирлер" },
        p: { en: "Only a traveller who completed a trip can review it.", ru: "Отзыв может оставить только тот, кто съездил в эту поездку.", ky: "Пикирди ошол сапарга барган киши гана калтыра алат." } },
    ],
  },
  privacy: {
    title: { en: "Privacy", ru: "Конфиденциальность", ky: "Купуялуулук" },
    parts: [
      { h: { en: "What is stored now", ru: "Что хранится сейчас", ky: "Азыр эмне сакталат" },
        p: { en: "This is a prototype. Your account, saved offers, bookings and messages stay in this browser. Passwords are not saved.", ru: "Это прототип. Аккаунт, избранное, бронирования и сообщения остаются в этом браузере. Пароли не сохраняются.", ky: "Бул прототип. Аккаунт, тандалгандар, брондоолор жана билдирүүлөр ушул браузерде калат. Сырсөздөр сакталбайт." } },
      { h: { en: "Outside services", ru: "Внешние сервисы", ky: "Тышкы кызматтар" },
        p: { en: "Fonts load from Google Fonts and maps from OpenStreetMap and weather forecasts from Open-Meteo. These services see your IP address.", ru: "Шрифты загружаются из Google Fonts, карты из OpenStreetMap, прогноз погоды из Open-Meteo. Эти сервисы видят ваш IP-адрес.", ky: "Шрифттер Google Fonts, карталар OpenStreetMap, аба ырайы Open-Meteo кызматынан жүктөлөт. Бул кызматтар IP дарегиңизди көрөт." } },
      { h: { en: "AI features", ru: "Функции AI", ky: "AI функциялары" },
        p: { en: "When you use the AI planner, the assistant or the description helper, the text you type is sent to Anthropic to get an answer. Do not enter passport or card details.", ru: "Когда вы пользуетесь AI-планировщиком, помощником или составителем описаний, введённый текст отправляется в Anthropic, чтобы получить ответ. Не вводите паспортные данные и номера карт.", ky: "AI пландоочуну, жардамчыны же сүрөттөмө жазгычты колдонгондо, жазган текстиңиз жооп алуу үчүн Anthropic'ке жөнөтүлөт. Паспорт маалыматын жана карта номерин жазбаңыз." } },
      { h: { en: "How to delete your data", ru: "Как удалить данные", ky: "Маалыматты кантип өчүрүү керек" },
        p: { en: "Clear the site data in your browser settings.", ru: "Очистите данные сайта в настройках браузера.", ky: "Браузердин жөндөөлөрүнөн сайттын маалыматын тазалаңыз." } },
    ],
  },
  refunds: {
    title: { en: "Cancellation and refunds", ru: "Отмена и возврат денег", ky: "Жокко чыгаруу жана акчаны кайтаруу" },
    parts: [
      { h: { en: "Free cancellation", ru: "Бесплатная отмена", ky: "Акысыз жокко чыгаруу" },
        p: { en: "You can cancel free of charge up to 7 days before the date.", ru: "Отменить бесплатно можно не позднее чем за 7 дней до даты.", ky: "Белгиленген күнгө 7 күн калганга чейин акысыз жокко чыгарууга болот." } },
      { h: { en: "If the host declines or cancels", ru: "Если хозяин отказал или отменил", ky: "Кожоюн баш тартса же жокко чыгарса" },
        p: { en: "You pay nothing. Money already paid is returned in full.", ru: "Вы ничего не платите. Уже оплаченное возвращается полностью.", ky: "Эч нерсе төлөбөйсүз. Төлөнгөн акча толук кайтарылат." } },
    ],
  },
});
