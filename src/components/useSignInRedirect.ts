"use client";
import { useRouter } from "next/navigation";
import { useApp } from "./Providers";
import { href } from "@/i18n";
import { needsSignIn } from "@/lib/api";
import { BASE } from "@/lib/base";

/** For a failed booking: when the cause is "not signed in", go to the sign-in page and come back. Returns true if it did. */
export function useSignInRedirect() {
  const { locale } = useApp();
  const router = useRouter();
  return (e: unknown) => {
    if (!needsSignIn(e)) return false;
    // path and query: offer pages are /offer?id=...
    router.push(href(locale, "/login?next=" + encodeURIComponent(window.location.pathname.slice(BASE.length) + window.location.search)));
    return true;
  };
}
