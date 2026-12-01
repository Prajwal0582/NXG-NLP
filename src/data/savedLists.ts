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
}

export const INITIAL_SAVED_LISTS: SavedList[] = [
  {
    id: "bakeries-test",
    name: "Bakeries Test",
    date: "created on Jan 05, 2024 10:00AM by Frank S",
    source: "smart",
    sourceLabel: "US Businesses: Smart recommendation",
    records: 10_240,
    prompt: "Bakeries in Texas with more than 10 employees",
    filters: [
      { key: "Industry", value: "Bakeries" },
      { key: "Location", value: "Texas" },
      { key: "Employees", value: "More than 10" },
    ],
  },
  {
    id: "bakeries-test-2",
    name: "Bakeries Test 2",
    date: "created on Jan 05, 2024 10:00AM by Frank S",
    source: "smart",
    sourceLabel: "US Businesses: Smart recommendation",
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
