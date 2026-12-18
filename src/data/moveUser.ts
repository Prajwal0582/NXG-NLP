/**
 * NXG Move User tool (Super Admin) — prototype data.
 * Source: NXG/documents/Move user PRD.pdf. Notes: NXG/knowledge/move-user.md
 * In scope: Freemium → Subscription only. Users are searched by username (PRD 5.2), never by email.
 */
import type { SavedList } from "./savedLists";

export type AccountType = "Freemium" | "Subscription";
export type MoveStatus = "In Progress" | "Completed" | "Failed" | "Manual Resolution Required" | "Cancelled";
export type MoveOutcome = "success" | "failed" | "manual";

export interface MoveCandidate {
  username: string;
  name: string;
  email: string;
  account: string;
  accountType: AccountType;
  /** Data that moves with the user (PRD §4, §6). `imported: null` = import not enabled on the Freemium account. */
  data: { saved: number; imported: number | null; purchased: number; exports: number };
  /** Pre-move validation failure for this user / source account (PRD 5.4). */
  block?: string;
}

export interface DestinationAccount {
  name: string;
  id: string;
  type: AccountType;
  active: boolean;
  sharing: "Share None" | "Share All";
  maintenance?: boolean;
  /** Usernames already in this account. */
  members?: string[];
}

/** Draft copy, PRD 5.4 wording. Listed for review in knowledge/move-user.md. */
export const BLOCK = {
  notFreemium: "The source account is not a Freemium account. Only Freemium → Subscription moves are supported.",
  inAnotherMove: (id: string) => `This user is already included in another move (${id}).`,
  processing: "This user has a purchase or export currently being processed. Try again when it has finished.",
  sourceMaintenance: "The source account is currently in maintenance mode.",
  destNotActiveSub: "The destination must be an active Subscription account.",
  destMaintenance: "The destination account is currently in maintenance mode.",
  alreadyMember: "This user is already associated with the destination account.",
  sameAccount: "The source and destination accounts cannot be the same.",
};

const NAMED_USERS: MoveCandidate[] = [
  { username: "jsmith.insure", name: "John Smith", email: "john.smith@gmail.com", account: "John Smith", accountType: "Freemium", data: { saved: 6, imported: null, purchased: 2, exports: 4 } },
  // Same email, different username: why search is by username (PRD 5.2).
  { username: "jsmith.realty", name: "John Smith", email: "john.smith@gmail.com", account: "J Smith Realty", accountType: "Freemium", data: { saved: 2, imported: 1, purchased: 0, exports: 1 } },
  { username: "mlopez22", name: "Maria Lopez", email: "maria.lopez@outlook.com", account: "Maria Lopez", accountType: "Freemium", data: { saved: 3, imported: null, purchased: 1, exports: 2 }, block: BLOCK.processing },
  { username: "akhan.sales", name: "Aisha Khan", email: "aisha.khan@gmail.com", account: "Aisha Khan", accountType: "Freemium", data: { saved: 4, imported: null, purchased: 0, exports: 3 } },
  { username: "rgreen", name: "Ryan Green", email: "ryan.green@yahoo.com", account: "Ryan Green", accountType: "Freemium", data: { saved: 1, imported: null, purchased: 0, exports: 0 }, block: BLOCK.sourceMaintenance },
  { username: "tpatel", name: "Tara Patel", email: "tara.patel@smarthealth.com", account: "Smart Health", accountType: "Subscription", data: { saved: 9, imported: 2, purchased: 3, exports: 7 } },
];

const FIRST = ["James", "John", "Jennifer", "Jessica", "Joseph", "Julia", "Jason", "Jacob", "Jasmine", "Juan", "Karen", "Kevin", "Laura", "Michael", "Nancy", "Olivia", "Paul", "Rachel", "Sarah", "Thomas"];
const LAST = ["Johnson", "Jones", "Jackson", "Jenkins", "James", "Brown", "Davis", "Garcia", "Miller", "Moore", "Nguyen", "Parker", "Reed", "Turner", "Wright"];

/** Volume for search: a one-letter search like "j" matches hundreds of users (user, 18 Dec). */
const MORE_USERS: MoveCandidate[] = FIRST.flatMap((f, i) =>
  LAST.map((l, j) => {
    const n = (i * 7 + j * 3) % 10;
    return {
      username: `${f[0].toLowerCase()}${l.toLowerCase()}${n ? n : ""}`,
      name: `${f} ${l}`,
      email: `${f.toLowerCase()}.${l.toLowerCase()}@gmail.com`,
      account: `${f} ${l}`,
      accountType: "Freemium" as const,
      data: { saved: (i + j) % 9, imported: null, purchased: (i * j) % 4, exports: (i + 2 * j) % 6 },
    };
  }),
).filter((u, k, all) => !NAMED_USERS.some((x) => x.username === u.username) && all.findIndex((x) => x.username === u.username) === k);

export const MOVE_USERS: MoveCandidate[] = [...NAMED_USERS, ...MORE_USERS];

const NAMED_DESTINATIONS: DestinationAccount[] = [
  { name: "X Company", id: "25910318", type: "Subscription", active: true, sharing: "Share None" },
  { name: "Smart Health", id: "25910245", type: "Subscription", active: true, sharing: "Share All", members: ["tpatel"] },
  { name: "Northwind Insurance", id: "25910422", type: "Subscription", active: false, sharing: "Share None" },
  { name: "Blue Ridge Realty", id: "25910630", type: "Subscription", active: true, sharing: "Share None", maintenance: true },
  { name: "Maria Lopez", id: "25910511", type: "Freemium", active: true, sharing: "Share None" },
];

const COMPANY = ["Summit", "Harbor", "Pioneer", "Evergreen", "Keystone", "Lakeside", "Redwood", "Granite", "Meridian", "Beacon", "Cedar", "Atlas"];
const KIND = ["Insurance", "Realty", "Health", "Logistics", "Dental", "Marketing"];

export const DESTINATIONS: DestinationAccount[] = [
  ...NAMED_DESTINATIONS,
  ...COMPANY.flatMap((c, i) =>
    KIND.map((k, j) => ({
      name: `${c} ${k}`,
      id: String(25911000 + i * 37 + j * 5),
      type: "Subscription" as const,
      active: (i + j) % 7 !== 3,
      sharing: (i + j) % 4 === 0 ? ("Share All" as const) : ("Share None" as const),
    })),
  ),
];

/** Why this user can't be moved, if anything (PRD 5.4). `history` adds moves made in this session. */
export function userBlock(user: MoveCandidate, history: MoveRecord[]): string | undefined {
  if (user.accountType !== "Freemium") return BLOCK.notFreemium;
  const open = history.find((r) => r.username === user.username && r.status === "In Progress");
  if (open) return BLOCK.inAnotherMove(open.id);
  return user.block;
}

/** The user as they are now: after a completed move they sit in the destination account. */
export function currentUser(user: MoveCandidate, history: MoveRecord[]): MoveCandidate {
  const done = history.find((r) => r.username === user.username && r.status === "Completed");
  return done ? { ...user, account: done.destination, accountType: "Subscription" } : user;
}

/** Destination role (PRD 5.3.5). Role names to confirm. */
export const ROLES = ["User", "Admin"];

export function destinationBlock(user: MoveCandidate, dest: DestinationAccount): string | undefined {
  if (dest.name === user.account) return BLOCK.sameAccount;
  if (dest.type !== "Subscription" || !dest.active) return BLOCK.destNotActiveSub;
  if (dest.members?.includes(user.username)) return BLOCK.alreadyMember;
  if (dest.maintenance) return BLOCK.destMaintenance;
  return undefined;
}

/** Example failure, to confirm with the PRD owner. */
export const FAILURE_REASON = "Purchased Lists could not be transferred.";
export const MANUAL_ACTION = "Restore the user's access to the Freemium account and remove the user from the destination account.";

export interface MoveRecord {
  id: string;
  username: string;
  email: string;
  source: string;
  destination: string;
  role: string;
  status: MoveStatus;
  started: string;
  finished?: string;
  reason?: string;
  rollback?: string;
  manualAction?: string;
}

export const MOVE_HISTORY: MoveRecord[] = [
  { id: "MR-20261216-0042", username: "akhan.sales", email: "aisha.khan@gmail.com", source: "Aisha Khan", destination: "X Company", role: "User", status: "In Progress", started: "Dec 16, 2026 4:05 PM" },
  { id: "MR-20261215-0031", username: "dwilson", email: "dwilson@gmail.com", source: "Dan Wilson", destination: "Smart Health", role: "User", status: "Completed", started: "Dec 15, 2026 10:12 AM", finished: "Dec 15, 2026 10:14 AM" },
  { id: "MR-20261212-0019", username: "lchen.agent", email: "lisa.chen@gmail.com", source: "Lisa Chen", destination: "X Company", role: "Admin", status: "Failed", started: "Dec 12, 2026 2:30 PM", finished: "Dec 12, 2026 2:33 PM", reason: FAILURE_REASON, rollback: "Rolled back. The user remains in the Freemium account." },
  { id: "MR-20261210-0007", username: "bnorris", email: "b.norris@aol.com", source: "Ben Norris", destination: "Smart Health", role: "User", status: "Manual Resolution Required", started: "Dec 10, 2026 9:01 AM", finished: "Dec 10, 2026 9:06 AM", reason: FAILURE_REASON, rollback: "Rollback could not be completed.", manualAction: MANUAL_ACTION },
];

/** The moved user's lists in X Company after login (moved-user view). */
export const MOVED_USER_LISTS: SavedList[] = [
  { id: "mv-auto", name: "Auto insurance leads Austin", date: "created on Nov 02, 2026 10:00AM by John Smith", source: "database", sourceLabel: "US Consumers", records: 4_210 },
  { id: "mv-home", name: "New homeowners Travis County", date: "created on Oct 21, 2026 3:12PM by John Smith", source: "database", sourceLabel: "US Consumers", records: 1_860, purchased: true },
  { id: "mv-biz", name: "Small businesses Round Rock", date: "created on Oct 09, 2026 9:40AM by John Smith", source: "database", sourceLabel: "US Businesses", records: 920 },
];

export const MOVED_USER = { name: "John Smith", email: "john.smith@gmail.com", account: "X Company" };

let seq = 57;
export function nextMoveId() {
  seq += 1;
  return `MR-20261217-${String(seq).padStart(4, "0")}`;
}

export function nowLabel() {
  const d = new Date();
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
