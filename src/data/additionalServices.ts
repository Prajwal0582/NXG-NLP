import {
  INTENT_ADDON_SUPPORT_PHONE,
  INTENT_ADDON_SUPPORT_TEL,
} from "./intentCrossSell";

/** Centralized sales number — reuse across Additional Services UI. */
export const ADDITIONAL_SERVICES_PHONE = INTENT_ADDON_SUPPORT_PHONE;
export const ADDITIONAL_SERVICES_TEL = INTENT_ADDON_SUPPORT_TEL;

/**
 * How the Saved Lists notification dismissal persists.
 * Change strategy later without rewriting UI: "session" | "days" | "backend".
 */
export const SERVICES_NOTIFICATION_DISMISSAL = {
  strategy: "session" as "session" | "days" | "backend",
  /** Used when strategy === "days". */
  days: 14,
  storageKey: "sg-addl-services-notif-dismissed",
};

export type AdditionalServiceCardId =
  | "email-direct-mail"
  | "meta-ads"
  | "lookalike"
  | "search-web";

/** Interests selectable in request-a-call forms. */
export type ServiceInterestId =
  | "email"
  | "direct-mail"
  | "meta-display"
  | "retargeting"
  | "lookalike"
  | "sem"
  | "seo"
  | "website"
  | "help-choose";

export interface AdditionalServiceOption {
  id: AdditionalServiceCardId;
  analyticsKey: string;
  /** Compact category label (landing cards + drawer eyebrow). */
  category: string;
  /** Fuller service title used in the drawer. */
  title: string;
  /** One-line / short description for landing cards. */
  shortDescription: string;
  /** Longer introduction for the Saved Lists drawer. */
  detailedDescription: string;
  benefits: string[];
  /** Form interest ids to preselect when Request a call is opened. */
  preselectInterests: ServiceInterestId[];
  a11yLabel: string;
}

export const ADDITIONAL_SERVICES: AdditionalServiceOption[] = [
  {
    id: "email-direct-mail",
    analyticsKey: "managed_campaigns",
    category: "Managed campaigns",
    title: "Email and direct mail, managed for you",
    shortDescription: "We can help design, send, and track your email, postcard, or letter campaigns.",
    detailedDescription: "We plan, create, deliver, and track email and direct mail campaigns for you.",
    benefits: [
      "Campaign planning based on your audience and goals",
      "Email, postcards, or letters designed and delivered",
      "Performance tracking to understand engagement",
    ],
    preselectInterests: ["email", "direct-mail"],
    a11yLabel: "managed campaigns",
  },
  {
    id: "meta-ads",
    analyticsKey: "digital_advertising",
    category: "Digital advertising",
    title: "Meta ads, display, and retargeting",
    shortDescription: "Reach customers on Meta and across the web, then reconnect with interested audiences.",
    detailedDescription: "Reach customers across Meta and the web, then reconnect with interested audiences.",
    benefits: [
      "Audience targeting using relevant customer data",
      "Display and Meta advertising across digital channels",
      "Retargeting to re-engage interested audiences",
    ],
    preselectInterests: ["meta-display", "retargeting"],
    a11yLabel: "digital advertising",
  },
  {
    id: "lookalike",
    analyticsKey: "lookalike_audiences",
    category: "Audience expansion",
    title: "Find more people like your best customers",
    shortDescription: "Build lookalike audiences from your saved lists or customer data.",
    detailedDescription: "Use your customer data or saved lists to find similar audiences.",
    benefits: [
      "Build lookalike audiences from existing customer data",
      "Expand beyond the contacts already in your list",
      "Focus marketing on audiences with relevant characteristics",
    ],
    preselectInterests: ["lookalike"],
    a11yLabel: "lookalike audiences",
  },
  {
    id: "search-web",
    analyticsKey: "search_and_web",
    category: "Search and web",
    title: "Search marketing and websites",
    shortDescription: "Improve search visibility and create web experiences that help customers take action.",
    detailedDescription: "Help customers discover your business through search and the web.",
    benefits: [
      "SEM support for paid-search visibility",
      "SEO services to improve organic discoverability",
      "Website services that support your marketing goals",
    ],
    preselectInterests: ["sem", "seo", "website"],
    a11yLabel: "search marketing and websites",
  },
];

/** @deprecated Landing cards previously used title/description — prefer category/shortDescription. */
export type LegacyServiceFields = {
  title: string;
  description: string;
};

export const SERVICE_INTEREST_OPTIONS: { id: ServiceInterestId; label: string }[] = [
  { id: "email", label: "Email campaigns" },
  { id: "direct-mail", label: "Direct mail campaigns" },
  { id: "meta-display", label: "Meta ads and web display" },
  { id: "retargeting", label: "Retargeting" },
  { id: "lookalike", label: "Lookalike audiences" },
  { id: "sem", label: "SEM" },
  { id: "seo", label: "SEO" },
  { id: "website", label: "Website services" },
  { id: "help-choose", label: "Help me choose" },
];

export const SERVICE_GOAL_OPTIONS = [
  "Reach more potential customers",
  "Re-engage an existing audience",
  "Promote a product or service",
  "Generate more leads",
  "Improve search visibility",
  "Build or improve a website",
  "Help me choose",
] as const;

export type ServiceGoalOption = (typeof SERVICE_GOAL_OPTIONS)[number] | "";

export const SERVICE_REVENUE_OPTIONS = [
  "Prefer not to say",
  "Under $1M",
  "$1M–$5M",
  "$5M–$25M",
  "$25M–$100M",
  "Over $100M",
] as const;

export type AdditionalServicesEvent =
  | "additional_services_viewed"
  | "service_request_call_selected"
  | "service_request_form_opened"
  | "service_request_submitted"
  | "service_request_failed"
  | "saved_lists_services_notification_impression"
  | "saved_lists_services_notification_opened"
  | "saved_lists_services_notification_dismissed"
  | "additional_services_drawer_opened"
  | "additional_services_drawer_closed"
  | "additional_service_request_selected"
  | "service_request_form_started"
  | "service_request_succeeded";

export interface AdditionalServicesEventProps {
  service?: AdditionalServiceCardId | ServiceInterestId | "shared";
  /** Services drawer: every service picked when Request a call was sent. */
  services?: AdditionalServiceCardId[];
  database_mode?: "business" | "consumer";
  source?: "nlp_landing_page" | "saved_lists_notification" | "knowledge_hub";
  current_search_present?: boolean;
  saved_list_count?: number;
  user_plan?: string;
}

export function trackAdditionalServices(
  event: AdditionalServicesEvent,
  props: AdditionalServicesEventProps = {},
): void {
  if (
    typeof window !== "undefined" &&
    (window as Window & { __NXG_DEBUG_ANALYTICS__?: boolean }).__NXG_DEBUG_ANALYTICS__
  ) {
    // eslint-disable-next-line no-console
    console.debug("[additional-services]", event, props);
  }
}

export function isServicesNotificationDismissed(): boolean {
  try {
    const raw = sessionStorage.getItem(SERVICES_NOTIFICATION_DISMISSAL.storageKey);
    if (!raw) return false;
    if (SERVICES_NOTIFICATION_DISMISSAL.strategy === "session") return raw === "1";
    if (SERVICES_NOTIFICATION_DISMISSAL.strategy === "days") {
      const until = Number(raw);
      return Number.isFinite(until) && Date.now() < until;
    }
    return raw === "1";
  } catch {
    return false;
  }
}

export function dismissServicesNotification(): void {
  try {
    if (SERVICES_NOTIFICATION_DISMISSAL.strategy === "days") {
      const until = Date.now() + SERVICES_NOTIFICATION_DISMISSAL.days * 24 * 60 * 60 * 1000;
      sessionStorage.setItem(SERVICES_NOTIFICATION_DISMISSAL.storageKey, String(until));
      return;
    }
    sessionStorage.setItem(SERVICES_NOTIFICATION_DISMISSAL.storageKey, "1");
  } catch {
    /* storage blocked */
  }
}

/** @deprecated Prefer AdditionalServiceCardId */
export type AdditionalServiceId = AdditionalServiceCardId;
