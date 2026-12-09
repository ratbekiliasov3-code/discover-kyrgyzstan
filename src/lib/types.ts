export type Locale = "en" | "ru" | "ky";
export type LStr = Record<Locale, string>;
export type LList = Record<Locale, string[]>;

export type Category = "tour" | "stay" | "guide" | "transfer" | "exp" | "rent";
export type RentKind = "car" | "gear";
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
  /** rentals only */
  kind?: RentKind;
  deposit?: number;
  /** photos uploaded by a partner, the first one is the cover */
  photos?: string[];
}

export interface User {
  name: string;
  email: string;
  role: "traveller" | "partner";
  business?: string;
  phone?: string;
}

export interface Booking {
  code: string;
  listingId: string;
  date: string;
  travellers: number;
  quantity: number;
  total: number;
  /** account that booked; empty for a guest */
  email: string;
  status: "sent" | "confirmed" | "declined" | "cancelled";
  /** payment, kept apart from the booking status; set once the host confirms */
  pay?: "awaiting" | "paid";
  /** commission rate this booking was made with */
  rate?: number;
  /** bookings sent together from the cart */
  order?: string;
  /** bookings made together as one ready-made trip */
  trip?: { id: string; slug: string };
  /** traveller name, shown to the host */
  name?: string;
}

export interface Review {
  code: string;
  listingId: string;
  name: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface Message {
  listingId: string;
  email: string;
  text: string;
  createdAt: string;
  /** set on the host's answer */
  fromHost?: boolean;
}

export interface ListingDraft {
  kind?: RentKind;
  deposit?: number;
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
  photos: string[]; // prototype: compressed data URLs, the first one is the cover
  docs: Partial<Record<"id" | "registration" | "licence" | "insurance", string>>;
}

export interface PartnerListing extends ListingDraft {
  /** business name shown to travellers once published */
  host?: string;
  id: string;
  status: "review" | "live" | "draft";
  createdAt: string;
}

/** A service waiting in the cart. The price is copied here, so later changes do not touch it. */
export interface CartItem {
  id: string;
  listingId: string;
  date: string;
  /** nights or days the service takes */
  days: number;
  travellers: number;
  quantity: number;
  total: number;
}
