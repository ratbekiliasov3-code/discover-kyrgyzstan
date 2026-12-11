export type Locale = "en" | "ru" | "ky" | "ar" | "zh";
/** Languages every text is written in. Arabic and Chinese fall back to English until they are translated. */
export type Base = "en" | "ru" | "ky";
export type LStr = Record<Locale, string>;
export type LList = Record<Locale, string[]>;

export type Category = "tour" | "stay" | "guide" | "transfer" | "exp" | "rent";
export type RentKind = "car" | "gear";
export type Region = "issyk-kul" | "naryn" | "jalal-abad" | "chuy" | "other";
export type Unit = "per_person" | "per_night" | "per_day" | "per_car" | "per_hour" | "per_group";
/** "verified": a partner offer the admin has approved. The other three belong to the sample offers. */
export type Verification = "id" | "biz" | "docs" | "verified";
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

export type CancelRule = "flexible" | "moderate" | "strict";
export type Difficulty = "easy" | "moderate" | "hard";

export interface Listing {
  /** how much money comes back when a paid booking is cancelled */
  cancel?: CancelRule;
  difficulty?: Difficulty;
  /** hotels: kind of room and how many there are */
  roomType?: string;
  rooms?: number;
  id: string;
  cat: Category;
  title: LStr;
  place: LStr;
  region: Region;
  regionName?: string; // the partner's own region, when region is "other"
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
  /** an all-inclusive package built by an agency or operator; multi-day tours with nights included count too */
  /** category the admin added; cat holds the built-in one it looks like */
  customCat?: string;
  catLabel?: LStr;
  format?: "package";
  /** smallest and largest group the offer takes */
  group?: [number, number];
  /** what the price does not cover */
  exc?: LList;
  /** paid options, price in USD per traveller */
  extras?: { id: string; name: LStr; price: number }[];
  /** price for children under 12, as a percentage of the adult price */
  kid?: number;
  /** a different price in some months, USD in the offer's own unit */
  seasonPrice?: { months: number[]; price: number }[];
  /** travellers (or units) the offer can take on one day */
  spots?: number;
}

export interface User {
  name: string;
  email: string;
  role: "traveller" | "partner";
  /** admin or moderator account (only known with Supabase) */
  staff?: boolean;
  /** a moderator has checked this partner */
  verified?: boolean;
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
  /** children under 12 among the travellers */
  kids?: number;
  /** paid options chosen, by name */
  opts?: string[];
  /** days or nights the booking covers, so the places stay held for all of them */
  days?: number;
  /** commission rate this booking was made with */
  rate?: number;
  /** bookings sent together from the cart */
  order?: string;
  /** bookings made together as one ready-made trip */
  trip?: { id: string; slug: string };
  /** traveller name, shown to the host */
  name?: string;
  /** after a paid booking is cancelled: money to give back and whether it was sent */
  refund?: number;
  refundStatus?: "due" | "done";
  /** cancellation rule the offer had when this was booked */
  cancelRule?: CancelRule;
}

export interface Review {
  /** hidden by a moderator (only staff and the author still see it) */
  hidden?: boolean;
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
  cancel?: CancelRule;
  difficulty?: Difficulty;
  roomType?: string;
  rooms?: number;
  /** translations the admin added */
  tr?: Partial<Record<"ky" | "ar" | "zh", { title: string; desc: string }>>;
  kind?: RentKind;
  deposit?: number;
  cat: Category;
  titleEn: string;
  titleRu: string;
  region: Region;
  regionName?: string;
  place: string;
  descEn: string;
  descRu: string;
  includes: string;
  itinerary: string;
  price: number;
  unit: Unit;
  capacity: number;
  customCat?: string;
  format?: "package";
  groupMin?: number;
  excludes?: string;
  /** one paid option per line: "Name = 15" */
  extras?: string;
  kid?: number;
  /** one per line: "6,7,8 = 30" (months 1–12 and the price) */
  seasonal?: string;
  spots?: number;
  season: number[];
  languages: string[];
  photos: string[]; // prototype: compressed data URLs, the first one is the cover
  docs: Partial<Record<"id" | "registration" | "licence" | "insurance", string>>;
}

export interface PartnerListing extends ListingDraft {
  /** business name shown to travellers once published */
  host?: string;
  id: string;
  status: "review" | "live" | "draft" | "paused" | "rejected" | "archive";
  /** shown to the partner when the moderator turns the offer down */
  reason?: string;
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
  kids?: number;
  opts?: string[];
  quantity: number;
  total: number;
}

/** A message to the traveller; in production it also goes out by email. */
export interface Note {
  email: string;
  kind: "confirmed" | "declined" | "paid";
  listingId: string;
  code: string;
  at: string;
  read?: boolean;
}
