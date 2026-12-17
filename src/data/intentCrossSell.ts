/**
 * Buyer Intent / Purchase Signals contextual cross-sell.
 * Centralized copy, mock ownership flags, and stable prototype match counts.
 */

export type IntentCrossSellVariant = "buyer-intent" | "purchase-signals";
export type IntentDatabase = "business" | "consumer";

/** Prototype feature flags — flip these to demo ownership / eligibility. */
export const INTENT_CROSS_SELL_FLAGS = {
  /** When true, freemium eligibility also requires the App `isFreemium` prop. */
  requireFreemium: true,
  /** User already owns Buyer Intent add-on. */
  hasBuyerIntent: false,
  /** User already owns Purchase Signals add-on. */
  hasPurchaseSignals: false,
};

export interface IntentCrossSellCopy {
  variant: IntentCrossSellVariant;
  database: IntentDatabase;
  featureName: string;
  entityPlural: string;
  /** Shared compact headline for the inline recommendation. */
  cardHeadline: string;
  /** Single-line explanation after the emphasized matched count. */
  cardDescription: (matched: number, total: number) => { before: string; after: string };
  cardDescriptionFallback: string;
  cardCta: string;
  modalTitle: string;
  modalSupporting: string;
  /** Short line under the matched count, e.g. "show Buyer Intent this month". */
  modalInsightDescriptor: string;
  modalExplanation: string;
  modalAddonStatement: string;
  modalAdvisorLead: string;
  modalPrimaryCta: string;
  modalSecondaryCta: string;
}

export const INTENT_CROSS_SELL_COPY: Record<IntentCrossSellVariant, IntentCrossSellCopy> = {
  "buyer-intent": {
    variant: "buyer-intent",
    database: "business",
    featureName: "Buyer Intent",
    entityPlural: "businesses",
    cardHeadline: "See who’s showing intent",
    cardDescription: (_matched, total) => ({
      before: "About ",
      after: ` of these ${total.toLocaleString()} businesses show Buyer Intent this month. Choose the topics you sell to narrow signals to what matters most.`,
    }),
    cardDescriptionFallback:
      "Buyer Intent can help prioritize businesses showing recent interest in products or services like yours.",
    cardCta: "View intent",
    modalTitle: "Prioritize businesses showing Buyer Intent",
    modalSupporting:
      "Buyer Intent uses recent signals to help you identify businesses that may be actively researching products or services like yours.",
    modalInsightDescriptor: "show Buyer Intent this month",
    modalExplanation:
      "Choose the topics relevant to what you sell to narrow these signals to the businesses that matter most.",
    modalAddonStatement: "Buyer Intent is an optional add-on.",
    modalAdvisorLead: "Talk to an advisor to activate it:",
    modalPrimaryCta: "Add Buyer Intent",
    modalSecondaryCta: "Not now",
  },
  "purchase-signals": {
    variant: "purchase-signals",
    database: "consumer",
    featureName: "Purchase Signals",
    entityPlural: "households",
    cardHeadline: "See who’s showing intent",
    cardDescription: (_matched, total) => ({
      before: "About ",
      after: ` of these ${total.toLocaleString()} households show Purchase Signals this month. Choose the topics you sell to narrow signals to what matters most.`,
    }),
    cardDescriptionFallback:
      "Purchase Signals can help identify households showing relevant purchase behavior.",
    cardCta: "View signals",
    modalTitle: "Identify households showing Purchase Signals",
    modalSupporting:
      "Purchase Signals uses recent behavior to help you identify households that may be interested in products or services like yours.",
    modalInsightDescriptor: "show Purchase Signals this month",
    modalExplanation:
      "Select the topics relevant to your offer to narrow these signals to the households that matter most.",
    modalAddonStatement: "Purchase Signals is an optional add-on.",
    modalAdvisorLead: "Talk to an advisor to activate it:",
    modalPrimaryCta: "Add Purchase Signals",
    modalSecondaryCta: "Not now",
  },
};

export function variantForDatabase(database: IntentDatabase): IntentCrossSellVariant {
  return database === "consumer" ? "purchase-signals" : "buyer-intent";
}

/** Stable 32-bit hash so the same search context always yields the same counts. */
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Prototype result totals — vary lightly by search term; never hardcoded to concept-only values. */
export function deriveResultTotal(term: string, database: IntentDatabase): number {
  const base = database === "consumer" ? 18_220 : 37_610;
  const h = hashString(`${database}|${term.trim().toLowerCase()}`);
  const delta = (h % 7_001) - 3_500;
  return Math.max(120, base + delta);
}

/**
 * Believable matched signal count for the current result set.
 * Always > 0, never exceeds total, stable for the same search key.
 */
export function deriveMatchedSignalCount(
  total: number,
  searchKey: string,
  variant: IntentCrossSellVariant,
): number | null {
  if (!Number.isFinite(total) || total <= 0) return null;
  const h = hashString(`${variant}|${searchKey}`);
  const ratioBase = variant === "buyer-intent" ? 0.19 : 0.21;
  const ratio = ratioBase + (h % 9) / 100;
  const matched = Math.round(total * ratio);
  return Math.max(1, Math.min(total - 1, matched));
}

export function ownsAddon(variant: IntentCrossSellVariant): boolean {
  return variant === "buyer-intent"
    ? INTENT_CROSS_SELL_FLAGS.hasBuyerIntent
    : INTENT_CROSS_SELL_FLAGS.hasPurchaseSignals;
}

export function isEligibleForIntentCrossSell(opts: {
  isFreemium: boolean;
  hasResults: boolean;
  totalCount: number;
  variant: IntentCrossSellVariant;
  dismissed: boolean;
  isLoading: boolean;
}): boolean {
  if (opts.isLoading) return false;
  if (!opts.hasResults) return false;
  if (opts.totalCount <= 0) return false;
  if (opts.dismissed) return false;
  if (INTENT_CROSS_SELL_FLAGS.requireFreemium && !opts.isFreemium) return false;
  if (ownsAddon(opts.variant)) return false;
  return true;
}

/** Analytics hooks — no library in this prototype; call sites stay centralized. */
export type IntentCrossSellEvent =
  | "intent_cross_sell_impression"
  | "intent_cross_sell_opened"
  | "intent_cross_sell_dismissed"
  | "intent_cross_sell_not_now"
  | "intent_cross_sell_add_selected";

export interface IntentCrossSellEventProps {
  feature: "buyer_intent" | "purchase_signals";
  database: IntentDatabase;
  total_result_count: number;
  matched_signal_count: number | null;
  search_context?: string;
}

export function trackIntentCrossSell(
  event: IntentCrossSellEvent,
  props: IntentCrossSellEventProps,
): void {
  // TODO: wire to product analytics when available.
  if (typeof window !== "undefined" && (window as Window & { __NXG_DEBUG_ANALYTICS__?: boolean }).__NXG_DEBUG_ANALYTICS__) {
    // eslint-disable-next-line no-console
    console.debug("[intent-cross-sell]", event, props);
  }
}

export function analyticsFeature(variant: IntentCrossSellVariant): IntentCrossSellEventProps["feature"] {
  return variant === "buyer-intent" ? "buyer_intent" : "purchase_signals";
}

/** Advisor / support line used elsewhere in the shell footer. */
export const INTENT_ADDON_SUPPORT_PHONE = "877.708.3844";
export const INTENT_ADDON_SUPPORT_TEL = "8777083844";
