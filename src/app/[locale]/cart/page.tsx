import type { Metadata } from "next";
import { Cart } from "@/components/Cart";
import { isLocale } from "@/i18n";
import { CART } from "@/i18n/cart";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: CART[isLocale(locale) ? locale : "en"].title, robots: { index: false } };
}

export default function Page() {
  return <Cart />;
}
