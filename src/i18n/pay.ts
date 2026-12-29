import { fb } from "@/lib/fallback";
/** Demo card payment form. */
export const PAY = fb({
  en: { pay: "Pay", title: "Pay by card", demo: "Demo payment: no money is charged. Try 4242 4242 4242 4242", number: "Card number", expiry: "Valid until", cvc: "CVC", holder: "Name on card", submit: "Pay", bad: "Check the card details", declined: "The card was declined. Try another card", done: "Paid", doneP: "Demo payment went through", close: "Close", test: "Fill test card" },
  ru: { pay: "Оплатить", title: "Оплата картой", demo: "Демо-оплата: деньги не списываются. Попробуйте 4242 4242 4242 4242", number: "Номер карты", expiry: "Срок действия", cvc: "CVC", holder: "Имя на карте", submit: "Оплатить", bad: "Проверьте данные карты", declined: "Карта отклонена. Попробуйте другую карту", done: "Оплачено", doneP: "Демо-оплата прошла", close: "Закрыть", test: "Вставить тестовую карту" },
  ky: { pay: "Төлөө", title: "Карта менен төлөө", demo: "Демо төлөм: акча алынбайт. 4242 4242 4242 4242 сынап көрүңүз", number: "Карта номери", expiry: "Жарактуу мөөнөтү", cvc: "CVC", holder: "Картадагы аты", submit: "Төлөө", bad: "Карта маалыматын текшериңиз", declined: "Карта четке кагылды. Башка карта аракет кылыңыз", done: "Төлөндү", doneP: "Демо төлөм өттү", close: "Жабуу", test: "Сыноо картасын толтуруу" },
});

const luhn = (n: string) => { let s = 0; [...n].reverse().forEach((c, i) => { let d = +c; if (i % 2) { d *= 2; if (d > 9) d -= 9; } s += d; }); return s % 10 === 0; };

/** "ok", "bad" (typo) or "declined" (a card the demo refuses, 4000 0000 0000 0002). */
export function checkCard(number: string, expiry: string, cvc: string, holder: string): "ok" | "bad" | "declined" {
  const n = number.replace(/\s/g, "");
  const m = /^(\d\d)\s*\/\s*(\d\d)$/.exec(expiry.trim());
  if (!/^\d{13,19}$/.test(n) || !luhn(n) || !m || +m[1] < 1 || +m[1] > 12 || !/^\d{3,4}$/.test(cvc) || holder.trim().length < 2) return "bad";
  const now = new Date();
  if (2000 + +m[2] < now.getFullYear() || (2000 + +m[2] === now.getFullYear() && +m[1] < now.getMonth() + 1)) return "bad";
  return n === "4000000000000002" ? "declined" : "ok";
}
