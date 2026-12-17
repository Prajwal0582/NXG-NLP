/**
 * Prototype-only: every scenario a reviewer can jump to from the floating Scenarios button.
 * Groups and labels follow the Figma handoff pages:
 *  - NLP: NXG v1.5 › "🎉 Final Delivery" (sections 02–10)
 *  - Pricing: Genie (Tiger team) › "Pricing - Delivery 🚚 2" (flows S1–S6)
 *  - Wireless license: file KLlasWhO7YkfJWYcDCLKR6 › "Wireless expiry.." (steps 1.1–6.4)
 *  - MIT enhancements: Pratik's flows (prototypes/mit-enhancements), rebuilt in house style
 * `ready: false` items are listed but not wired yet (shown as "Soon").
 */

export type ScenarioJumpId =
  | "reset"
  | "nlp-3.1"
  | "nlp-3.2"
  | "nlp-3.3"
  | "nlp-3.4"
  | "nlp-3.5"
  | "nlp-3.6"
  | "nlp-3.7"
  | "nlp-3.8"
  | "nlp-4.1"
  | "nlp-4.2"
  | "nlp-4.3"
  | "nlp-4.4"
  | "nlp-05"
  | "nlp-06"
  | "nlp-07"
  | "nlp-08"
  | "nlp-08b"
  | "nlp-09"
  | "nlp-10"
  | "pricing-s1"
  | "pricing-s1b"
  | "pricing-s2"
  | "pricing-s3a"
  | "pricing-s3b"
  | "pricing-s4a"
  | "pricing-s4b"
  | "pricing-s4c"
  | "pricing-s5"
  | "pricing-s6"
  | "pricing-s7"
  | "wl-1.1"
  | "wl-2.1"
  | "wl-3.1"
  | "wl-4.1"
  | "wl-5.1"
  | "wl-5.3"
  | "wl-6.1"
  | "wl-6.3"
  | "wl-6.4"
  | "mit-1.1"
  | "mit-1.2"
  | "mit-2.1"
  | "mit-3.1"
  | "mit-3.2"
  | "mu-1"
  | "mu-2"
  | "mu-2b"
  | "mu-3"
  | "mu-3b"
  | "mu-4"
  | "mu-5"
  | "mu-5b"
  | "mu-6"
  | "mu-6b"
  | "mu-7"
  | "mu-7b"
  | "mu-8"
  | "mu-9"
  | "mu-10";

export interface ScenarioItem {
  id: ScenarioJumpId;
  /** Figma number, e.g. "3.1" or "S2". */
  code: string;
  label: string;
  /** Where it opens / what state it sets. */
  hint: string;
  ready: boolean;
}

export interface ScenarioGroup {
  title: string;
  items: ScenarioItem[];
}

export const SCENARIO_GROUPS: ScenarioGroup[] = [
  {
    title: "Freemium",
    items: [
      { id: "nlp-3.1", code: "3.1", label: "New user — first search", hint: "Welcome, 20 of 20 free prompts, Smart Search home", ready: true },
      { id: "nlp-3.2", code: "3.2", label: "Feedback on a result", hint: "A result is open, 19 of 20 prompts", ready: true },
      { id: "nlp-3.3", code: "3.3", label: "Saving the generated list", hint: "A result is open; use Save list", ready: true },
      { id: "nlp-3.4", code: "3.4", label: "Saved lists", hint: "Business saved lists", ready: true },
      { id: "nlp-3.5", code: "3.5", label: "Upgrade / purchase entry points", hint: "A result is open; See options, Buy list", ready: true },
      { id: "nlp-3.6", code: "3.6", label: "5 or fewer prompts left", hint: "5 of 20 free prompts", ready: true },
      { id: "nlp-3.7", code: "3.7", label: "Prompts exhausted — new conversation", hint: "0 of 20, Smart Search home", ready: true },
      { id: "nlp-3.8", code: "3.8", label: "Prompts exhausted — mid-conversation", hint: "The last free prompt was just used", ready: true },
    ],
  },
  {
    title: "Subscriber",
    items: [
      { id: "nlp-4.1", code: "4.1", label: "New subscriber — first search", hint: "Welcome, 20 free prompts", ready: true },
      { id: "nlp-4.2", code: "4.2", label: "Existing subscriber", hint: "5 of 20 free prompts left", ready: true },
      { id: "nlp-4.3", code: "4.3", label: "Subscriber using credits", hint: "Free prompts used, 30 credits", ready: true },
      { id: "nlp-4.4", code: "4.4", label: "Credits exhausted", hint: "No prompts, no credits", ready: true },
    ],
  },
  {
    title: "Smart Search states",
    items: [
      { id: "nlp-05", code: "05", label: "Conversation naming", hint: "Untitled while processing; use the pen to rename", ready: true },
      { id: "nlp-06", code: "06", label: "Loading & returning to a conversation", hint: "First-prompt loading (A/B in options); type while busy", ready: true },
      { id: "nlp-07", code: "07", label: "Slow response — progressive timeout", hint: "Runs a nationwide search (~15s, ~60s, ~3 min)", ready: true },
      { id: "nlp-08", code: "08", label: "Model guidance — low result count", hint: "Vegan bakeries in Boise, ID", ready: true },
      { id: "nlp-08b", code: "08", label: "Model guidance — high result count", hint: "All healthcare businesses nationwide", ready: true },
      { id: "nlp-09", code: "09", label: "Manual Search ↔ Smart Search", hint: "Manual Search with the switch", ready: true },
      { id: "nlp-10", code: "10", label: "Internal admin", hint: "Accounts list; open Smart Health for NLP on/off, free prompts", ready: true },
    ],
  },
  {
    title: "Pricing",
    items: [
      { id: "pricing-s1", code: "S1", label: "Left nav See options → Pricing → Subscription", hint: "Freemium home, pricing open", ready: true },
      { id: "pricing-s1b", code: "S1b", label: "Build my list → Search → Buy list recommended", hint: "Pricing open; use Build my list", ready: true },
      { id: "pricing-s2", code: "S2", label: "Saved list → See options → Pricing", hint: "A saved list with the See options banner", ready: true },
      { id: "pricing-s3a", code: "S3A", label: "Search → Export → Upgrade account", hint: "Export configuration from a search", ready: true },
      { id: "pricing-s3b", code: "S3B", label: "Saved list → Export → Upgrade account", hint: "Export configuration from a saved list", ready: true },
      { id: "pricing-s4a", code: "S4A", label: "Activating — Search → Buy List", hint: "Subscription activating, search results", ready: true },
      { id: "pricing-s4b", code: "S4B", label: "Activating — Saved list → Buy List", hint: "Subscription activating, saved list", ready: true },
      { id: "pricing-s4c", code: "S4C", label: "Activating — Export configuration", hint: "Subscription activating, export", ready: true },
      { id: "pricing-s5", code: "S5", label: "Back / change plan from checkout", hint: "Pro annual checkout from a saved list", ready: true },
      { id: "pricing-s6", code: "S6", label: "Settings › Subscription → Upgrade account", hint: "Free account in Settings; Upgrade account opens Pricing in the drawer", ready: true },
      { id: "pricing-s7", code: "S7", label: "Buyer Intent filter on → Pricing", hint: "Buy list stays but shows Not available", ready: true },
    ],
  },
  {
    title: "Wireless license",
    items: [
      { id: "wl-1.1", code: "1.1", label: "Expired — Saved lists", hint: "Cell Phone lists faded; Learn more, kebab, View criteria (1.1–1.4)", ready: true },
      { id: "wl-2.1", code: "2.1", label: "Expired — Assigned leads", hint: "Faded cards; Learn more opens the message (2.1–2.2)", ready: true },
      { id: "wl-3.1", code: "3.1", label: "Expired — Tasks", hint: "Restricted rows show the message; no dialog", ready: true },
      { id: "wl-4.1", code: "4.1", label: "Expired — Contact Method", hint: "Filters open; no Cell Phone under Calling", ready: true },
      { id: "wl-5.1", code: "5.1", label: "Expired — Email campaign", hint: "Affected lists can still be picked (5.1–5.2)", ready: true },
      { id: "wl-5.3", code: "5.3", label: "Expired — Direct mail", hint: "Affected lists can still be picked (5.3–5.4)", ready: true },
      { id: "wl-6.1", code: "6.1", label: "Renewed — Saved lists", hint: "Everything back; Assigned leads tab is 6.2", ready: true },
      { id: "wl-6.3", code: "6.3", label: "Renewed — Tasks", hint: "All rows open again", ready: true },
      { id: "wl-6.4", code: "6.4", label: "Renewed — Contact Method", hint: "Landline and Cell Phone under Calling", ready: true },
    ],
  },
  {
    title: "MIT enhancements",
    items: [
      { id: "mit-1.1", code: "M1", label: "Additional services — Smart Search home", hint: "Freemium home with service cards; request a call", ready: true },
      { id: "mit-1.2", code: "M1b", label: "Additional services — Saved lists banner", hint: "Banner on Saved lists → services drawer", ready: true },
      { id: "mit-2.1", code: "M2", label: "Buyer Intent card — Manual Search results", hint: "Freemium, Restaurants search run; card → details → Pro checkout", ready: true },
      { id: "mit-3.1", code: "M3a", label: "What next? — after Manual Search save", hint: "Results ready; use Save list", ready: true },
      { id: "mit-3.2", code: "M3b", label: "What next? — after Smart Search save", hint: "A result is open; use Save list (first save: tour, then pop-up)", ready: true },
    ],
  },
  {
    title: "Move User (admin)",
    items: [
      { id: "mu-1", code: "U1", label: "Start a move", hint: "Search a user: jsmith, mlopez, tpatel, rgreen, akhan", ready: true },
      { id: "mu-2", code: "U2", label: "Review and confirm", hint: "jsmith.insure to X Company (Share None)", ready: true },
      { id: "mu-2b", code: "U2b", label: "Review — Share All destination", hint: "jsmith.insure to Smart Health, with the Share All warning", ready: true },
      { id: "mu-3", code: "U3", label: "Blocked — user", hint: "mlopez22 has an export being processed", ready: true },
      { id: "mu-3b", code: "U3b", label: "Blocked — destination", hint: "Northwind Insurance is not an active Subscription", ready: true },
      { id: "mu-4", code: "U4", label: "Move in progress", hint: "Stays open; pick how it ends, or Cancel move", ready: true },
      { id: "mu-5", code: "U5", label: "Completed", hint: "Move request with Completed status", ready: true },
      { id: "mu-5b", code: "U5b", label: "Email — move completed", hint: "What the Super Admin receives", ready: true },
      { id: "mu-6", code: "U6", label: "Failed — rolled back", hint: "Failure reason and rollback result", ready: true },
      { id: "mu-6b", code: "U6b", label: "Email — move failed", hint: "What the Super Admin receives", ready: true },
      { id: "mu-7", code: "U7", label: "Manual Resolution Required", hint: "Rollback failed; required manual action", ready: true },
      { id: "mu-7b", code: "U7b", label: "Email — manual action needed", hint: "What the Super Admin receives", ready: true },
      { id: "mu-8", code: "U8", label: "Cancelled move", hint: "Maintenance mode removed, nothing kept", ready: true },
      { id: "mu-9", code: "U9", label: "Move history", hint: "All move requests and their status", ready: true },
      { id: "mu-10", code: "U10", label: "Moved user — after login", hint: "John Smith in X Company with his lists", ready: true },
    ],
  },
];

/** Prompt used when a scenario opens straight on a result (matches the Figma result screens). */
export const SAMPLE_PROMPT = "Show healthcare businesses in California with verified contacts";
export const SLOW_PROMPT = "Find all healthcare businesses nationwide with more than 50 employees";
export const LOW_COUNT_PROMPT = "Find vegan bakeries in Boise, ID with 50+ employees and $5M+ revenue";
export const HIGH_COUNT_PROMPT = "Find all healthcare businesses nationwide";
