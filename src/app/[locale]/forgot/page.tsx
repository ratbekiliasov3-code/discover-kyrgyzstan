import type { Metadata } from "next";
import { PasswordForm } from "@/components/PasswordForm";
import { getDict, isLocale } from "@/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDict(isLocale(locale) ? locale : "en");
  return { title: t.auth.forgotH, robots: { index: false } };
}

export default function Page() {
  return <PasswordForm mode="forgot" />;
}
