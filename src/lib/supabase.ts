/**
 * Supabase client (browser only). The two values are public by design:
 * what a visitor may read or change is decided by the row rules in docs/supabase.sql.
 * Never put the service_role key here or in any NEXT_PUBLIC variable.
 * Without both variables the site keeps working in demo mode (accounts in the browser).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabase = Boolean(URL && KEY);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (!hasSupabase || typeof window === "undefined") return null;
  client ??= createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
