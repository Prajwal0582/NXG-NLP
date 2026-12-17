/**
 * Wireless license expiry (prototype).
 * Figma: file KLlasWhO7YkfJWYcDCLKR6, page "Wireless expiry.." 31268:58048 (flow section 31277:61528).
 * Notes: NXG/review/wireless-license-expiry.md
 *
 * One account state drives everything: the Wireless license is "active" or "expired".
 * A list is affected when it was created with Contact Method → Calling → Cell Phone (`cellPhone: true`).
 * Its assigned leads and tasks are affected too. Nothing else changes.
 */
import type { SavedList } from "./savedLists";

export type WirelessLicense = "active" | "expired";

/** Approved copy. In the dialog the first sentence is the title, the rest the body. */
export const WIRELESS_TITLE = "Your Wireless license has expired";
export const WIRELESS_BODY = "Contact your Sales Rep to renew your license and regain access to this saved list.";
export const WIRELESS_MESSAGE = `${WIRELESS_TITLE}. ${WIRELESS_BODY}`;

/** Kebab, license active (Figma 31275:194279) and expired (31277:61936). */
export const KEBAB_ACTIVE = [
  "Manage Leads",
  "Create Email campaign",
  "Suppress List",
  "Group by",
  "View report",
  "View criteria",
  "Clone criteria",
  "Rename list",
  "Delete list",
];
export const KEBAB_EXPIRED = ["Create Email campaign", "View criteria", "Rename list", "Delete list"];

function list(
  id: string,
  name: string,
  date: string,
  records: number,
  extra: Partial<SavedList> = {},
): SavedList {
  return {
    id,
    name,
    date: `created on ${date}`,
    source: "database",
    sourceLabel: "US Consumers",
    records,
    criteria: [
      { key: "Contact Method", value: "Custom - Mailing" },
      { key: "State", value: "Texas" },
    ],
    ...extra,
  };
}

/** Consumer saved lists from Figma 1.1 (31275:193917). Two are Cell Phone lists. */
export const WIRELESS_LISTS: SavedList[] = [
  list("dallas-cell", "Dallas cell phone leads", "Dec 15, 2026 at 1:19PM by Frank S", 558, {
    cellPhone: true,
    emails: 120,
    criteria: [
      { key: "Contact Method", value: "Custom - Calling, Cell Phone" },
      { key: "City", value: "Dallas, TX" },
    ],
  }),
  list("austin-homeowners", "Homeowners in Austin", "Dec 14, 2026 at 10:00AM by Dane B", 12_200, { emails: 3_200 }),
  list("tx-movers", "New movers in Texas", "Dec 10, 2026 at 9:42AM by Frank S", 5_100, { emails: 1_400 }),
  list("plano", "Plano families", "Dec 3, 2026 at 3:55PM by Frank S", 2_700, { emails: 908 }),
  list("roofing", "Roofing call list", "Nov 24, 2026 at 11:30AM by Dane B", 1_200, {
    cellPhone: true,
    emails: 264,
    criteria: [
      { key: "Contact Method", value: "Custom - Calling, Cell Phone" },
      { key: "City", value: "Houston, TX" },
    ],
  }),
  list("high-income", "High income households", "Nov 18, 2026 at 2:05PM by Frank S", 14_300, { emails: 4_800 }),
  list("denver", "Denver homeowners", "Oct 22, 2026 at 12:25PM by Dane B", 908),
  list("phoenix", "Retirees in Phoenix", "Oct 22, 2026 at 12:23PM by Frank S", 3_400),
  list("pool", "Pool owners", "Oct 9, 2026 at 4:10PM by Christopher S", 2_100),
  list("spring", "Spring mailer", "Sep 28, 2026 at 7:01AM by Frank S", 6_800),
  list("houston-renters", "Houston renters", "Sep 22, 2026 at 3:58PM by Dane B", 4_500),
  list("pets", "Pet owners", "Aug 14, 2026 at 4:57PM by Frank S", 9_900),
];

export interface AssignedLeadsList {
  id: string;
  name: string;
  date: string;
  cellPhone?: boolean;
  customers: number;
  worked: number;
  unworked: number;
}

/** Figma 2.1 (31279:1642). */
export const ASSIGNED_LEADS: AssignedLeadsList[] = [
  { id: "dallas-cell", name: "Dallas cell phone leads", date: "created on Dec 15, 2026 at 1:19PM", cellPhone: true, customers: 2, worked: 5, unworked: 3 },
  { id: "austin-homeowners", name: "Homeowners in Austin", date: "created on Dec 14, 2026 at 10:00AM", customers: 20, worked: 50, unworked: 30 },
  { id: "tx-movers", name: "New movers in Texas", date: "created on Dec 10, 2026 at 9:42AM", customers: 8, worked: 20, unworked: 12 },
  { id: "roofing", name: "Roofing call list", date: "created on Nov 24, 2026 at 11:30AM", cellPhone: true, customers: 10, worked: 25, unworked: 15 },
  { id: "denver", name: "Denver homeowners", date: "created on Oct 22, 2026 at 12:25PM", customers: 4, worked: 10, unworked: 6 },
  { id: "phoenix", name: "Retirees in Phoenix", date: "created on Oct 22, 2026 at 12:23PM", customers: 12, worked: 30, unworked: 18 },
];

export interface TaskRow {
  id: string;
  due: string;
  overdue?: boolean;
  subject: string;
  household: string;
  phone: string;
  contact: string;
  gender: string;
  assignee: string;
  /** Lead comes from a Cell Phone list. */
  cellPhone?: boolean;
}

/** Figma 3.1 (31279:2676) expired; 6.3 (31283:5015) restored. */
export const TASKS: TaskRow[] = [
  { id: "t1", due: "Overdue, Nov 18, 2026", overdue: true, subject: "Send mailer", household: "Sabo", phone: "(402) 555-0188", contact: "Brooke Sabo", gender: "Female", assignee: "FS" },
  { id: "t2", due: "Due tomorrow, Dec 17, 2026", subject: "Call back about quote", household: "Ellery", phone: "(214) 555-0142", contact: "Marcus Ellery", gender: "Male", assignee: "FS", cellPhone: true },
  { id: "t3", due: "Dec 18, 2026", subject: "Schedule visit", household: "Woodall", phone: "(205) 555-0142", contact: "Thomas Woodall", gender: "Male", assignee: "FS" },
  { id: "t4", due: "Dec 18, 2026", subject: "Confirm appointment", household: "Ortiz", phone: "(214) 555-0176", contact: "Lena Ortiz", gender: "Female", assignee: "FS", cellPhone: true },
  { id: "t5", due: "Dec 19, 2026", subject: "Share brochure", household: "Kirkland", phone: "(479) 555-0119", contact: "Dana Kirkland", gender: "Female", assignee: "FS" },
  { id: "t6", due: "Dec 22, 2026", subject: "Follow up on quote", household: "Chamaria", phone: "(479) 555-0163", contact: "Raj Chamaria", gender: "Male", assignee: "FS" },
];
