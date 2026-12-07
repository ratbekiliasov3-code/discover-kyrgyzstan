/** Browser side of the AI features. */
import { useEffect, useState } from "react";

/** false when there is no key or the site is a static export. */
export function useAiEnabled() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/ai").then((r) => (r.ok ? r.json() : null)).then((d) => setOn(Boolean(d?.enabled))).catch(() => setOn(false));
  }, []);
  return on;
}

export async function askAi<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(res.status === 429 ? "limit" : "failed");
  return res.json() as Promise<T>;
}
