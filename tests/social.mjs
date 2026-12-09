// Saved offers, cart, messages, reviews: who can see and change what.
import { check, client, done, newUser, tag } from "./lib.mjs";

const a = await newUser("soc1"), b = await newUser("soc2"), anon = client();
check("saved add", !(await a.c.from("saved").insert({ listing_id: "x1" })).error);
check("saved a sees", (await a.c.from("saved").select("*")).data.length === 1);
check("saved b blind", (await b.c.from("saved").select("*")).data.length === 0);
check("saved fake owner refused", !!(await b.c.from("saved").insert({ listing_id: "x2", user_id: a.id })).error);
check("cart add", !(await a.c.from("cart_items").insert({ id: "c" + tag, listing_id: "x1", date: "2027-01-01", item: { a: 1 } })).error);
check("cart duplicate refused", !!(await a.c.from("cart_items").insert({ id: "d" + tag, listing_id: "x1", date: "2027-01-01", item: {} })).error);
check("cart b blind", (await b.c.from("cart_items").select("*")).data.length === 0);
check("message send", !(await a.c.rpc("send_message", { p_listing: "x1", p_text: "hello" })).error);
check("message direct insert refused", !!(await a.c.from("messages").insert({ listing_id: "x1", traveller: a.id, email: "e", text: "t" })).error);
check("message b blind", (await b.c.from("messages").select("*")).data.length === 0);
check("message anon refused", !!(await anon.rpc("send_message", { p_listing: "x1", p_text: "hi" })).error);
check("reply by stranger refused", !!(await b.c.rpc("reply_message", { p_listing: "x1", p_email: a.email, p_text: "fake" })).error);
check("review without booking refused", !!(await a.c.from("reviews").insert({ code: "DK-NOPE", rating: 5, text: "long enough text" })).error);
const bk = await a.c.from("bookings").insert({ listing_id: "song-kul-nomads", date: "2027-06-01", travellers: 1, quantity: 1, total: 10 }).select("code").single();
check("review of unconfirmed booking refused", !!(await a.c.from("reviews").insert({ code: bk.data.code, rating: 5, text: "long enough text" })).error);
check("reviews readable by anyone", !(await anon.from("reviews").select("code")).error);
done();
