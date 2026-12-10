import { fb } from "@/lib/fallback";
/** Admin texts: users, commissions, categories, home page, moderation. */
export const ADM = fb({
  en: {
    noPartner: "No partner account with this email. Nothing was published: fix the email or leave the field empty", onBehalfHost: "Business name shown to travellers", onBehalfEmail: "Partner account email to hand the offer to (optional)",
    reviews: "Reviews", hide: "Hide", show: "Show", hiddenTag: "hidden", verify: "Verify", verified: "Verified", unverify: "Remove check", addFor: "Add an offer for a partner", noReviews: "No reviews yet",
    gate: { h: "Admin only", p: "This page is for administrators. Sign in with an admin account to continue.", login: "Sign in", wait: "Checking access" },
    tabs: { title: "Admin panel", overview: "Overview", review: "Moderation", pay: "Payments", rates: "Commission", catalog: "Catalogue", people: "People", find: "Search partner" },
    events: "Events (Google Analytics)", users: "Users", noUsers: "Nobody has registered in this browser yet", role: { traveller: "Traveller", partner: "Partner" },
    rates: "Commission", ratesSub: "Base rate is 12%. A partner's rate beats the category's. A booking keeps the rate it was made with", base: "Base", cat: "By category", host: "By partner", save: "Save", saved: "Saved",
    cats: "Categories", catsSub: "Add a category without code. It appears in the partner form and in the catalogue", catName: "Name", base2: "Looks like", add: "Add category", remove: "Remove",
    home: "Home page text", homeSub: "Headline and line under it in the first banner. Empty fields keep the original text", h1: "Headline", sub: "Line under it",
    reasonFor: "Reason shown to the partner", sendReject: "Reject", noReason: "Write the reason first", noRights: "Only a moderator can do this. Sign in with an admin account.", others: "Paused, rejected and archived",
  },
  ru: {
    noPartner: "Нет партнёра с таким email. Ничего не опубликовано: исправьте email или оставьте поле пустым", onBehalfHost: "Название бизнеса для туристов", onBehalfEmail: "Email аккаунта партнёра, чтобы передать ему (необязательно)",
    reviews: "Отзывы", hide: "Скрыть", show: "Показать", hiddenTag: "скрыт", verify: "Проверить", verified: "Проверен", unverify: "Снять проверку", addFor: "Добавить объявление за партнёра", noReviews: "Отзывов пока нет",
    gate: { h: "Только для админа", p: "Эта страница для администраторов. Войдите под админским аккаунтом.", login: "Войти", wait: "Проверяем доступ" },
    tabs: { title: "Админ-панель", overview: "Обзор", review: "Проверка", pay: "Оплаты", rates: "Комиссия", catalog: "Каталог", people: "Люди", find: "Поиск партнёра" },
    events: "События (Google Analytics)", users: "Пользователи", noUsers: "В этом браузере пока никто не регистрировался", role: { traveller: "Путешественник", partner: "Партнёр" },
    rates: "Комиссия", ratesSub: "Базовая ставка 12%. Ставка партнёра важнее ставки категории. Бронь хранит ту ставку, с которой была создана", base: "Базовая", cat: "По категориям", host: "По партнёрам", save: "Сохранить", saved: "Сохранено",
    cats: "Категории", catsSub: "Добавьте категорию без кода. Она появится в форме партнёра и в каталоге", catName: "Название", base2: "Похожа на", add: "Добавить категорию", remove: "Удалить",
    home: "Текст главной", homeSub: "Заголовок и строка под ним в первом баннере. Пустые поля оставляют исходный текст", h1: "Заголовок", sub: "Строка под ним",
    reasonFor: "Причина для партнёра", sendReject: "Отклонить", noReason: "Сначала напишите причину", noRights: "Это может сделать только модератор. Войдите под админским аккаунтом.", others: "На паузе, отклонённые и архив",
  },
  ky: {
    noPartner: "Мындай email менен өнөктөш жок. Эч нерсе жарыяланган жок: email дарегин оңдоңуз же талааны бош калтырыңыз", onBehalfHost: "Туристтерге көрүнө турган бизнес аталышы", onBehalfEmail: "Өнөктөштүн аккаунтунун email дареги (милдеттүү эмес)",
    reviews: "Пикирлер", hide: "Жашыруу", show: "Көрсөтүү", hiddenTag: "жашыруун", verify: "Текшерүү", verified: "Текшерилди", unverify: "Текшерүүнү алуу", addFor: "Өнөктөш үчүн жарыя кошуу", noReviews: "Азырынча пикир жок",
    gate: { h: "Админ үчүн гана", p: "Бул барак администраторлор үчүн. Админ аккаунту менен кириңиз.", login: "Кирүү", wait: "Мүмкүнчүлүк текшерилүүдө" },
    tabs: { title: "Админ панель", overview: "Сереп", review: "Текшерүү", pay: "Төлөмдөр", rates: "Комиссия", catalog: "Каталог", people: "Адамдар", find: "Өнөктөштү издөө" },
    events: "Окуялар (Google Analytics)", users: "Колдонуучулар", noUsers: "Бул браузерде азырынча эч ким катталган эмес", role: { traveller: "Саякатчы", partner: "Өнөктөш" },
    rates: "Комиссия", ratesSub: "Базалык ставка 12%. Өнөктөштүн ставкасы категориянын ставкасынан маанилүү. Бронь түзүлгөн ставканы сактайт", base: "Базалык", cat: "Категория боюнча", host: "Өнөктөш боюнча", save: "Сактоо", saved: "Сакталды",
    cats: "Категориялар", catsSub: "Кодсуз категория кошуңуз. Ал өнөктөш формасында жана каталогдо көрүнөт", catName: "Аталышы", base2: "Окшош", add: "Категория кошуу", remove: "Өчүрүү",
    home: "Башкы беттин тексти", homeSub: "Биринчи баннердеги аталыш жана анын астындагы сап. Бош талаалар баштапкы текстти калтырат", h1: "Аталыш", sub: "Астындагы сап",
    reasonFor: "Өнөктөш үчүн себеп", sendReject: "Четке кагуу", noReason: "Алгач себебин жазыңыз", noRights: "Муну модератор гана жасай алат. Админ аккаунту менен кириңиз.", others: "Тындырылган, четке кагылган жана архив",
  },
});
