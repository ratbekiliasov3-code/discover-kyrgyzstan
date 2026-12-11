// End-to-end check in a real browser: traveller, partner and admin walk through the whole site.
// Run from the project root: node tests/e2e.mjs
// It builds the site like GitHub Pages does, WITHOUT the database (demo mode, data stays in the test browser), so nothing real is touched.
// Needs Playwright. If it is installed somewhere else: PLAYWRIGHT=/path/to/playwright/index.mjs node tests/e2e.mjs
import { execSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
const PORT = 3419, BASE = `http://localhost:${PORT}`;

// Build the site the same way GitHub Pages does, but with an empty database address.
if (!process.env.SKIP_BUILD) {
  console.log("building the site (1-2 minutes)...");
  execSync("npm run build:static", { stdio: "pipe", env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", NEXT_PUBLIC_BASE_PATH: "", NEXT_PUBLIC_STATIC: "1" } });
}
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain", ".xml": "application/xml", ".webmanifest": "application/manifest+json" };
const server = createServer((req, res) => {
  let file = join("out", decodeURIComponent(req.url.split("?")[0]));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  const found = existsSync(file);
  if (!found) file = "out/404.html";
  res.writeHead(found ? 200 : 404, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(PORT, r));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.setDefaultTimeout(15000);
let errors = [];
page.on("pageerror", (e) => errors.push("page: " + e.message));
page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push("console: " + m.text().slice(0, 200)); });
// a missing file or request is reported with its address
page.on("response", (r) => { if (r.status() >= 400 && !r.url().includes("/api/ai")) errors.push(`${r.status()} ${r.url().replace(BASE, "")}`); });

let ok = 0;
const failed = [];
async function step(name, fn) {
  errors = [];
  try {
    await fn();
    if (errors.length) throw new Error([...new Set(errors)].slice(0, 3).join(" | "));
    ok++; console.log("ok  ", name);
  } catch (e) {
    failed.push(name); console.log("FAIL", name, "\n      ", e.message.split("\n").slice(0, 3).join(" "));
  }
}
const must = (cond, what) => { if (!cond) throw new Error(what); };
const go = (path) => page.goto(BASE + path, { waitUntil: "networkidle" });
const see = (locator) => locator.first().waitFor({ state: "visible" });
const store = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "[]"), key);
const tab = (i) => page.locator(".adm-nav button").nth(i).click();
const asDemo = async (i) => { await go("/ru/login"); await page.locator(".demo button").nth(i).click(); await page.waitForURL(/\/(explore|partner)/); };
const asTraveller = () => asDemo(0);
const asPartner = () => asDemo(1);

await go("/ru/login");
if ((await page.locator(".demo button").count()) !== 2) { console.log("Not in demo mode: stopping, so nothing is written to a real database."); process.exit(2); }

/* ---------- 1. every page opens ---------- */
const PAGES = ["", "/explore", "/listing/song-kul-nomads", "/place/song-kul", "/planner", "/map", "/compare", "/saved", "/cart", "/bookings",
  "/groups", "/help", "/investors", "/legal/terms", "/login", "/register", "/forgot", "/reset", "/partner", "/partner/new", "/admin"];
const links = new Set();
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 900 });
  for (const p of PAGES) {
    await step(`open ${p || "/"} at ${width}px`, async () => {
      const res = await go("/ru" + p);
      must(res.status() < 400, "status " + res.status());
      await see(page.locator("main"));
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      must(wide <= 1, `page scrolls sideways by ${wide}px`);
      (await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).forEach((h) => links.add(h.split("#")[0]));
    });
  }
}
await page.setViewportSize({ width: 1440, height: 900 });
for (const lang of ["en", "ky", "ar", "zh"]) {
  await step(`language ${lang}: home, catalogue, offer`, async () => {
    for (const p of ["", "/explore", "/listing/song-kul-nomads"]) { const res = await go(`/${lang}${p}`); must(res.status() < 400, p + " " + res.status()); await see(page.locator("h1")); }
  });
}
await step(`no broken internal links (${links.size})`, async () => {
  const bad = [];
  for (const h of links) { const r = await fetch(BASE + h); if (r.status >= 400) bad.push(`${h} ${r.status}`); }
  must(!bad.length, bad.slice(0, 8).join(", "));
});

/* ---------- 2. sign up ---------- */
await step("sign-up form refuses an empty form", async () => {
  await go("/ru/register");
  await page.locator("form button[type=submit]").click();
  must((await page.locator("[data-err=true]").count()) >= 3, "no error messages");
});
await step("traveller signs up", async () => {
  await page.locator("input[autocomplete=name]").fill("Тест Турист");
  await page.locator("input[type=email]").fill("traveller@test.example");
  await page.locator("input[autocomplete=new-password]").fill("password123");
  await page.locator("label.check input[type=checkbox]").check();
  await page.locator("form button[type=submit]").click();
  await page.waitForURL(/explore/);
});

/* ---------- 3. partner publishes an offer ---------- */
const TITLE = "Тест тур Баткен";
async function newOffer(title) {
  await go("/ru/partner/new");
  const next = () => page.locator(".wnav button[type=submit]").click();
  await next();
  must((await page.locator("[data-err=true]").count()) > 0, "empty step 1 was accepted");
  const titles = page.locator("label.in textarea");
  await titles.nth(0).fill(title);
  await titles.nth(1).fill(title);
  await page.locator(".row2 input").fill("Баткенская область");
  await page.locator(".row2 textarea").fill("Баткен\nАйгуль-Таш");
  await next();
  const areas = page.locator("form label.in textarea");
  await see(areas);
  await page.getByLabel(/Описание.*англ/i).fill("First paragraph.\n\nSecond paragraph.");
  await page.locator("form label.in", { hasText: /включено|входит/i }).locator("textarea").first().fill("Питание\nГид");
  await next();
  await page.locator("input[inputmode=decimal]").fill("50");
  await next();
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 800, height: 600 } });
  await page.locator(".drop input[type=file]").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: png });
  await see(page.locator(".thumb img"));
  await next();
  await page.locator("label.check input[type=checkbox]").check();
  await next();
  await see(page.locator("a.btn[href$='/partner/']"));
}
await step("partner creates an offer (5 steps, photo, own region)", async () => {
  await asPartner();
  await newOffer(TITLE);
  const mine = await store("dk-partner-listings");
  must(mine[0]?.status === "review", "status is " + mine[0]?.status);
  must(mine[0].region === "other" && mine[0].regionName === "Баткенская область", "own region not saved");
});
await step("offer is hidden until approved", async () => {
  await go("/ru/explore?q=" + encodeURIComponent(TITLE));
  must((await page.locator(".card").count()) === 0, "visible before approval");
});
await step("admin approves the offer", async () => {
  await go("/ru/admin");
  await tab(1);
  const card = page.locator(".adm-review").first();
  await see(card);
  must(await card.locator(".adm-decide button.btn").first().isDisabled(), "approve works before the checks are ticked");
  for (const box of await card.locator(".adm-checks input").all()) await box.check();
  await card.locator(".adm-decide button.btn").first().click();
  await page.locator(".adm-review").waitFor({ state: "detached" });
});
await step("offer is in the catalogue with the check mark", async () => {
  await go("/ru/explore?q=" + encodeURIComponent(TITLE));
  await see(page.locator(".card"));
  await see(page.locator(".card .badge"));
});
await step("offer is found by its own region name", async () => {
  await go("/ru/explore?q=" + encodeURIComponent("Баткенская"));
  await see(page.locator(".card"));
});

/* ---------- 4. booking: traveller -> partner -> admin ---------- */
let offerUrl;
await step("traveller opens the offer and books it", async () => {
  await asTraveller();
  await go("/ru/explore?q=" + encodeURIComponent(TITLE));
  await page.locator(".card h3 a").first().click();
  await see(page.locator("#book"));
  offerUrl = page.url().replace(BASE, "");
  must((await page.locator("main").innerText()).includes("Баткенская область"), "own region missing on the offer page");
  await page.locator("#book > button.btn").first().click();
  await see(page.locator(".code"));
});
await step("traveller sends a question to the host", async () => {
  await go(offerUrl);
  await page.locator(".host ~ * button.btn.ghost, section:has(.host) button.btn.ghost").first().click();
  await page.locator("dialog textarea, [role=dialog] textarea").fill("Есть ли трансфер?");
  await page.locator("dialog .mrow button.btn:not(.ghost), [role=dialog] .mrow button.btn:not(.ghost)").click();
  must((await store("dk-messages")).length > 0, "message not saved");
});
await step("partner sees the request and confirms it", async () => {
  await asPartner();
  await go("/ru/partner");
  await tab(1);
  await see(page.locator(".reqs .req"));
  await page.locator(".reqs .req .req-act button.btn.sm:not(.ghost)").first().click();
  await see(page.locator(".reqs .req .st.ok"));
});
await step("partner answers the question", async () => {
  await page.locator(".thread input").first().fill("Да, трансфер есть.");
  await page.locator(".thread form button").first().click();
  await see(page.locator(".msgs li.host-m"));
});
await step("admin marks the booking as paid", async () => {
  await go("/ru/admin");
  await tab(2);
  await page.locator(".adm-sec .req button").first().click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("dk-bookings")).some((b) => b.pay === "paid"));
});
await step("traveller sees confirmed and paid", async () => {
  await asTraveller();
  await go("/ru/bookings");
  must((await page.locator(".trip .st.ok").count()) >= 2, "no confirmed + paid labels");
});
await step("traveller cancels, admin records the refund", async () => {
  await page.locator(".trip-end button").first().click();
  await page.locator("dialog .btn.dark, [role=dialog] .btn.dark").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("dk-bookings"))[0].status === "cancelled");
  const b = (await store("dk-bookings"))[0];
  if (!b.refund) return;
  await go("/ru/admin");
  await tab(2);
  await page.locator(".adm-sec .req button").last().click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("dk-bookings"))[0].refundStatus === "done");
});

/* ---------- 5. rejection ---------- */
await step("admin rejects an offer, partner sees the reason", async () => {
  await asPartner();
  await newOffer("Тест отклонить");
  await go("/ru/admin");
  await tab(1);
  await page.locator(".adm-decide input:not([type=checkbox])").first().fill("Плохое фото");
  await page.locator(".adm-decide button.btn.ghost").first().click();
  await page.locator(".adm-review").waitFor({ state: "detached" });
  await go("/ru/partner");
  await tab(2);
  must((await page.locator(".mylist").innerText()).includes("Плохое фото"), "reason not shown");
});

/* ---------- 6. saved, cart, admin settings ---------- */
await step("save an offer, it appears in Saved", async () => {
  await asTraveller();
  await go("/ru/explore");
  const heart = page.locator(".card button[aria-pressed]").first();
  if ((await heart.getAttribute("aria-pressed")) === "false") await heart.click();
  await go("/ru/saved");
  await see(page.locator(".card"));
});
await step("add to cart and send the request", async () => {
  await go("/ru/listing/song-kul-nomads");
  await page.locator("#book > button.btn.ghost").click();
  await go("/ru/cart");
  await see(page.locator(".cart-l li"));
  await page.locator("aside.book > button.btn").click();
  await see(page.locator(".code"));
});
await step("admin adds a category, it appears in the top menu", async () => {
  await go("/ru/admin");
  await tab(4);
  await page.locator(".adm-grid3 input").nth(1).fill("Рыбалка");
  await page.locator(".adm-form button[type=submit]").click();
  await go("/ru");
  must((await page.locator("header").innerText()).includes("Рыбалка"), "category tab missing");
});
await step("every admin tab opens", async () => {
  await go("/ru/admin");
  for (let i = 0; i < 7; i++) { await tab(i); await see(page.locator(".adm-sec")); }
});

console.log(`\n${ok} passed, ${failed.length} failed`);
await browser.close();
server.close();
process.exit(failed.length ? 1 : 0);
