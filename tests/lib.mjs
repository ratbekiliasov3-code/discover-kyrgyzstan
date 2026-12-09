// Shared helpers for the database checks. Run from the project root: node tests/<file>.mjs
// They read .env.local, create throw-away accounts named dk.<something>@gmail.com and only use the public (publishable) key.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

const env = Object.fromEntries(
  fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n").filter((l) => l.includes("=")).map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
export const client = () => createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
export const tag = Math.random().toString(36).slice(2, 7);

let ok = 0, bad = 0;
export const check = (name, cond) => { if (cond) ok++; else { bad++; console.log("FAIL", name); } };
export const done = () => { console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0); };

export async function newUser(label, role = "traveller") {
  const c = client();
  const { error } = await c.auth.signUp({ email: `dk.${label}${tag}@gmail.com`, password: "Test-12345", options: { data: { name: label, role } } });
  if (error) throw new Error(error.message);
  const { data } = await c.auth.getUser();
  return { c, id: data.user.id, email: `dk.${label}${tag}@gmail.com` };
}
