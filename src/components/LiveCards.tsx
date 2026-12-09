"use client";
import { useEffect, useState } from "react";
import { ListingCard } from "./ListingCard";
import { loadPublished } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";
import type { Category, Listing } from "@/lib/types";

/** Offers that partners published, placed at the start of a category row on the home page. */
export function LiveCards({ cat }: { cat: Category }) {
  const [list, setList] = useState<Listing[]>([]);
  useEffect(() => { if (hasSupabase) loadPublished().then(setList); }, []);
  return <>{list.filter((x) => x.cat === cat).map((x) => <div role="listitem" key={x.id}><ListingCard l={x} /></div>)}</>;
}
