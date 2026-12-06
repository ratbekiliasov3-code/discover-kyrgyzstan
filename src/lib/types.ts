export type Locale = "en" | "ru" | "ky";
export type LStr = Record<Locale, string>;
export type LList = Record<Locale, string[]>;

export type Category = "tour" | "stay" | "guide" | "transfer" | "exp";
export type Region = "issyk-kul" | "naryn" | "jalal-abad" | "chuy";
export type Unit = "per_person" | "per_night" | "per_day" | "per_car";
export type Verification = "id" | "biz" | "docs";
export type Interest = "lakes" | "trekking" | "horses" | "nomad" | "food" | "ski";

export type SceneKind = "lake" | "peaks" | "meadow" | "canyon" | "forest" | "city";
export type SceneTime = "day" | "dusk" | "dawn" | "winter";
export type SceneItem = "" | "yurt" | "yurts" | "horse" | "car" | "felt" | "hero";

export interface SceneOpts {
  k: SceneKind;
  t?: SceneTime;
  it?: SceneItem;
  s: number;
  n?: number;
  hz?: number;
}

export interface Listing {
  id: string;
  cat: Category;
  title: LStr;
  place: LStr;
  region: Region;
  price: number; // USD
  unit: Unit;
  days?: number;
  rating: number;
  reviews: number;
  v: Verification[];
  host: string;
  lang: string;
  tags: Interest[];
  /** months 0–11 when the offer runs */
  season: number[];
  /** tour price already includes nights */
  stayIncl?: boolean;
  sc: SceneOpts;
  desc: LStr;
  inc: LList;
  itin?: LList;
}

export interface User {
  name: string;
  email: string;
  role: "traveller" | "partner";
  business?: string;
}

export interface ListingDraft {
  cat: Category;
  titleEn: string;
  titleRu: string;
  region: Region;
  place: string;
  descEn: string;
  descRu: string;
  includes: string;
  itinerary: string;
  price: number;
  unit: Unit;
  capacity: number;
  season: number[];
  languages: string[];
  photos: string[]; // file names (previews stay in memory)
  docs: Partial<Record<"id" | "registration" | "licence" | "insurance", string>>;
}

export interface PartnerListing extends ListingDraft {
  id: string;
  status: "review" | "live" | "draft";
  createdAt: string;
}
