// Staff-only actions must be refused for ordinary users; the server computes the price.
import { check, client, done, newUser } from "./lib.mjs";

const a = await newUser("adm"), anon = client();
check("settings readable", !(await anon.from("site_settings").select("*")).error);
check("set_setting refused", !!(await a.c.rpc("set_setting", { p_key: "rates", p_value: {} })).error);
check("support: guest may write", !(await anon.from("support_requests").insert({ msg: "test from script", name: "t" })).error);
check("support: guest cannot read", ((await anon.from("support_requests").select("*")).data ?? []).length === 0);
check("support: user cannot read", ((await a.c.from("support_requests").select("*")).data ?? []).length === 0);
check("set_verified refused", !!(await a.c.rpc("set_verified", { p_user: a.id, p_on: true })).error);
check("admin_create_listing refused", !!(await a.c.rpc("admin_create_listing", { p_data: {}, p_host: "x" })).error);
check("transfer_listing refused", !!(await a.c.rpc("transfer_listing", { p_id: "x", p_email: "x@y.z" })).error);
check("set_review_hidden refused", !!(await a.c.rpc("set_review_hidden", { p_code: "x", p_hidden: true })).error);
check("profiles: only own visible", ((await a.c.from("profiles").select("id")).data ?? []).length === 1);
check("cannot verify yourself", !!(await a.c.from("profiles").update({ verified: true }).eq("id", a.id)).error);
check("mark_refunded refused", !!(await a.c.rpc("mark_refunded", { p_code: "x" })).error);
check("set_translation refused", !!(await a.c.rpc("set_translation", { p_id: "x", p_lang: "ky", p_title: "t", p_desc: "d" })).error);
check("audit log hidden from user", ((await a.c.from("audit_log").select("*")).data ?? []).length === 0);
check("audit log hidden from guest", ((await anon.from("audit_log").select("*")).data ?? []).length === 0);

// price rules (pure functions in the database)
const d = { price: 100, seasonal: "6,7,8 = 150\n12 = 80", extras: "Lunch = 15\nHorse = 20" };
check("season price July", (await anon.rpc("listing_unit_price", { d, on_date: "2027-07-10" })).data == 150);
check("season price December", (await anon.rpc("listing_unit_price", { d, on_date: "2027-12-01" })).data == 80);
check("base price March", (await anon.rpc("listing_unit_price", { d, on_date: "2027-03-01" })).data == 100);
check("extras sum", (await anon.rpc("listing_extras_price", { d, opts: ["Lunch", "Horse"] })).data == 35);
const rp = async (policy, days_left) => (await anon.rpc("refund_percent", { policy, days_left })).data;
check("refund moderate 8 days", (await rp("moderate", 8)) === 100);
check("refund moderate 4 days", (await rp("moderate", 4)) === 50);
check("refund moderate 1 day", (await rp("moderate", 1)) === 0);
check("refund flexible 2 days", (await rp("flexible", 2)) === 100);
check("refund strict 20 days", (await rp("strict", 20)) === 50);
check("refund strict 5 days", (await rp("strict", 5)) === 0);

// booking of a sample offer keeps the total; cancelling works; strangers cannot cancel
const b = await newUser("adm2");
const bk = await a.c.from("bookings").insert({ listing_id: "song-kul-nomads", date: "2027-08-10", travellers: 2, quantity: 1, total: 50 }).select("code,total,snapshot").single();
check("sample booking keeps total", bk.data?.total == 50);
check("booking keeps a copy of the conditions", bk.data?.snapshot?.cancel === "moderate");
check("stranger cannot cancel", !!(await b.c.rpc("cancel_booking", { p_code: bk.data.code })).error);
check("owner can cancel", !(await a.c.rpc("cancel_booking", { p_code: bk.data.code })).error);

// private documents
const file = new Blob(["%PDF-1.4 test"], { type: "application/pdf" });
const path = `${a.id}/t.pdf`;
check("docs: upload own folder", !(await a.c.storage.from("partner-docs").upload(path, file, { contentType: "application/pdf" })).error);
check("docs: other folder refused", !!(await a.c.storage.from("partner-docs").upload(`${b.id}/t.pdf`, file, { contentType: "application/pdf" })).error);
check("docs: owner can read", !!(await a.c.storage.from("partner-docs").createSignedUrl(path, 60)).data?.signedUrl);
check("docs: stranger cannot read", !(await b.c.storage.from("partner-docs").createSignedUrl(path, 60)).data?.signedUrl);
check("docs: guest cannot read", !(await anon.storage.from("partner-docs").createSignedUrl(path, 60)).data?.signedUrl);
check("docs: wrong file type refused", !!(await a.c.storage.from("partner-docs").upload(`${a.id}/x.exe`, new Blob(["x"]), { contentType: "application/x-msdownload" })).error);
await a.c.storage.from("partner-docs").remove([path]);
done();
