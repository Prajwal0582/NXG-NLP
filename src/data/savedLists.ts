import type { ListPurchaseContext, ListSource } from "../types";

export interface SavedList {
  id: string;
  name: string;
  date: string;
  source: "smart" | "database";
  sourceLabel: string;
  records: number;
  /** Bought as a one-time list: no "Tap into…" banner on its detail. */
  purchased?: boolean;
  /** Smart Search lists: the prompt and the filters it applied (AI criteria card on the detail). */
  prompt?: string;
  filters?: { key?: string; value: string }[];
  /** Wireless expiry: created with Contact Method → Calling → Cell Phone. */
  cellPhone?: boolean;
  /** "View criteria" dialog rows. */
  criteria?: { key: string; value: string }[];
  /** Email campaign picker: total emails. */
  emails?: number;
}

export const INITIAL_SAVED_LISTS: SavedList[] = [
  {
    id: "healthcare-ca",
    name: "Healthcare business California",
    date: "created on Jan 05, 2024 10:00AM by Frank S",
    source: "smart",
    sourceLabel: "US Businesses: Smart Search",
    records: 10_240,
    prompt: "Show healthcare businesses in California with verified contacts",
  },
  {
    id: "bakeries-test-2",
    name: "Bakeries Test 2",
    date: "created on Jan 05, 2024 10:00AM by Frank S",
    source: "smart",
    sourceLabel: "US Businesses: Smart Search",
    records: 9_870,
    prompt: "Independent bakeries in Dallas with verified contacts",
    filters: [
      { key: "Industry", value: "Bakeries" },
      { key: "Location", value: "Dallas, TX" },
      { key: "Ownership", value: "Independent" },
      { key: "Contacts", value: "Verified email" },
    ],
  },
  {
    id: "restaurants",
    name: "Restaurants",
    date: "created on Feb 15, 2024 10:00AM by Frank S",
    source: "database",
    sourceLabel: "US Businesses",
    records: 10_412,
  },
];

/** Same rate as the list checkout without a fixed price (27,468 records = $3,000). */
export function estimateListPrice(records: number) {
  return Math.max(50, Math.round((records * 3000) / 27468));
}

export function compactCount(n: number) {
  return n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);
}

/** One decimal, as on the consumer cards in the wireless Figma: 12.2k, 5.1k, 558. */
export function compactCount1(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
}

export function listContext(
  source: ListSource,
  name: string,
  records: number,
  recommendBuyList: boolean,
): ListPurchaseContext {
  return {
    pricingMode: "purchase-list",
    source,
    query: name,
    scenarioId: source,
    listName: name,
    resultCount: records,
    estimatedPrice: estimateListPrice(records),
    recommendBuyList,
  };
}

export function savedListDate(now = new Date()) {
  const date = now.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }).replace(" ", "");
  return `created on ${date} ${time} by Jason`;
}
