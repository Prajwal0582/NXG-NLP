/** Mock rows for the Search for leads table. Names and values follow the Figma results screens. */
import type { IntentDatabase } from "./intentCrossSell";

export interface ResultRow {
  name: string;
  /** Consumer: street shown before the city. */
  street?: string;
  city: string;
  phone: string;
  badge?: "verified" | "warning";
  customer?: boolean;
  details: string[];
  contact: string;
  role: string;
  email: string;
}

const biz = (name: string, city: string, phone: string, details: string[], contact: string, role: string, badge?: ResultRow["badge"]): ResultRow => ({
  name,
  city,
  phone,
  details,
  contact,
  role,
  badge,
  email: "Get email address",
});

const BUSINESS: ResultRow[] = [
  biz("AJ Bakery", "Dallas, TX", "(999) 809-7654", ["Restaurants 8021-01", "Less than $500,000", "51-100"], "Jane Smith", "CEO", "verified"),
  biz("Auntie Annie’s Pretzels", "Dallas, TX", "(999) 809-7655", ["Restaurants 8021-01", "Less than $500,000", "51-100"], "Jon Jones", "CEO", "verified"),
  biz("Breadwinner’s Cafe & Bakery", "Dallas, TX", "(999) 809-7656", ["Restaurants 8021-01", "$500,000 - $1 Million", "20-49"], "Frank Miller", "Owner", "verified"),
  biz("Cinnabon", "Plano, TX", "(999) 809-7657", ["Restaurants 8021-01", "$1 - $2.5 Million", "51-100"], "Julie Thompson", "General Manager"),
  biz("Corner Bakery Cafe", "Irving, TX", "(999) 809-7658", ["Restaurants 8021-01", "$1 - $2.5 Million", "20-49"], "John Williams", "CEO", "verified"),
  biz("Deep Ellum Diner", "Dallas, TX", "(999) 809-7659", ["Restaurants 8021-01", "Less than $500,000", "10-19"], "Pamela Brown", "Owner"),
  biz("Eastside Grill", "Garland, TX", "(999) 809-7660", ["Restaurants 8021-01", "$500,000 - $1 Million", "20-49"], "Tony Garcia", "Manager", "verified"),
  biz("Frisco Smokehouse", "Frisco, TX", "(999) 809-7661", ["Restaurants 8021-01", "$2.5 - $5 Million", "51-100"], "Laura Davis", "CEO", "verified"),
  biz("Golden Wok", "Arlington, TX", "(999) 809-7662", ["Restaurants 8021-01", "Less than $500,000", "5-9"], "Kevin Lee", "Owner"),
  biz("Harvest Kitchen", "McKinney, TX", "(999) 809-7663", ["Restaurants 8021-01", "$1 - $2.5 Million", "20-49"], "Megan Clark", "General Manager", "verified"),
];

const home = (name: string, contact: string, role: string, badge?: ResultRow["badge"], customer = false): ResultRow => ({
  name,
  street: "1234 Main St, Apt #1000",
  city: "Dallas, TX 73737",
  phone: "(999) 809-7654",
  details: ["$100,000 - $250,000", "$500,000 - $1 Million"],
  contact,
  role,
  badge,
  customer,
  email: `${contact.split(" ")[0].toLowerCase()}@smilezone.com`,
});

const CONSUMER: ResultRow[] = [
  home("Smith", "Jane Smith", "Female"),
  home("Jones", "Tony Jones", "Male", "verified"),
  home("Williams", "John Williams", "Male", "warning"),
  home("Brown", "Pamela Brown", "Female", "warning", true),
  home("Jones", "Maria Jones", "Female", "verified", true),
  home("Garcia", "Luis Garcia", "Male", "verified"),
  home("Davis", "Laura Davis", "Female"),
  home("Miller", "Frank Miller", "Male", "verified"),
  home("Wilson", "Megan Wilson", "Female"),
  home("Moore", "Kevin Moore", "Male", "verified"),
];

const mask = (s: string) => s.split(" ").map((w) => (w.length < 2 ? w : w[0] + "*".repeat(w.length - 1))).join(" ");

/** Freemium sees masked rows until they subscribe or buy the list. */
export function resultRows(dataset: IntentDatabase, masked: boolean): ResultRow[] {
  const rows = dataset === "consumer" ? CONSUMER : BUSINESS;
  if (!masked) return rows;
  return rows.map((r) => ({
    ...r,
    name: mask(r.name),
    street: r.street && "*** **** **, ***",
    phone: `${r.phone.slice(0, 5)} ***-****`,
    contact: mask(r.contact),
    email: "Unlock with full access",
    badge: undefined,
    customer: false,
  }));
}

export interface ResultTotals {
  records: number;
  contacts: string;
  emails: string;
}

/** Whole database, before a search. */
export const DATABASE_TOTALS: Record<IntentDatabase, ResultTotals> = {
  business: { records: 18_456_211, contacts: "34,259,293", emails: "18,330,585" },
  consumer: { records: 124_440_115, contacts: "318,554,426", emails: "187,585,349" },
};

export const SEARCH_TOTALS: Record<IntentDatabase, ResultTotals> = {
  business: { records: 37_610, contacts: "54,637", emails: "30.4K" },
  consumer: { records: 12_931, contacts: "10,837", emails: "11,861" },
};

/** Wireless license scenarios (Figma 4.1 / 6.4). */
export const STATE_TOTALS: ResultTotals = { records: 16_750_901, contacts: "11,349,278", emails: "4,717,942" };
