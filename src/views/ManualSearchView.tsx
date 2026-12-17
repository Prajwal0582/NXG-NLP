import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { CheckboxLabel, Radio } from "../components/admin/AdminParts";
import { InfoIcon as ContactInfoIcon } from "../components/wireless/WirelessParts";
import emptyIllustration from "../assets/manual-search-empty.png";
import PageBanner from "../components/PageBanner";
import SaveListModal from "../components/SaveListModal";
import IntentCrossSellCard from "../components/IntentCrossSellCard";
import IntentDetailsModal from "../components/IntentDetailsModal";
import {
  analyticsFeature,
  deriveMatchedSignalCount,
  isEligibleForIntentCrossSell,
  trackIntentCrossSell,
  variantForDatabase,
  type IntentDatabase,
  type IntentCrossSellVariant,
} from "../data/intentCrossSell";

/** The last search, kept in App so Export configuration / checkout can come back to the results. */
export interface SearchSnapshot {
  term: string;
  kind: "industry" | "business";
}

interface ManualSearchViewProps {
  onBack: () => void;
  onPlans: () => void;
  onSmartSearch: () => void;
  isFreemium: boolean;
  /** Subscription order being verified: banner offers "Buy List" straight to checkout. */
  subscriptionActivating: boolean;
  initialSearch?: SearchSnapshot | null;
  onSearch: (search: SearchSnapshot | null) => void;
  /** Banner "See options" → pricing for this search. */
  onSeeOptions: (term: string, records: number) => void;
  onBuyList: (term: string, records: number) => void;
  onExport: (term: string, records: number) => void;
  onSaveList: (name: string, records: number, dataset: IntentDatabase) => void;
  /** MIT enhancements scenarios only: Buyer Intent / Purchase Signals card on results. */
  mit?: boolean;
  /** MIT · details pop-up primary CTA → subscription checkout with the add-on preselected. */
  onAddIntentFeature?: (feature: IntentCrossSellVariant) => void;
  /**
   * Wireless license expiry (Figma 4.1 / 6.4): the Contact Method filter opens expanded.
   * Cell Phone shows under Calling only while the Wireless license is active; Landline always stays.
   */
  contactMethod?: { cellPhone: boolean };
}

function ContactMethodSection({ cellPhone }: { cellPhone: boolean }) {
  const [custom, setCustom] = useState(true);
  const [on, setOn] = useState<Record<string, boolean>>({ Mailing: true, Calling: true, Landline: true });
  const box = (label: string) => <CheckboxLabel label={label} checked={!!on[label]} onChange={(v) => setOn((p) => ({ ...p, [label]: v }))} />;
  const option = (selected: boolean, title: string, sub: string, value: boolean) => (
    <button type="button" role="radio" aria-checked={selected} onClick={() => setCustom(value)} className="flex items-start gap-3 text-left">
      <Radio selected={selected} size="md" />
      <span className="flex flex-col gap-1">
        <span className="text-sm leading-5 text-g-gray-800">{title}</span>
        <span className="text-xs leading-[18px] text-g-gray-600">{sub}</span>
      </span>
    </button>
  );
  return (
    <div className="border-b border-g-gray-100">
      <div className="flex items-center gap-2 px-4 py-3">
        <svg viewBox="0 0 10 6" className="h-1.5 w-2.5 text-g-gray-800" fill="currentColor" aria-hidden><path d="M0 0h10L5 6z" /></svg>
        <span className="text-sm font-semibold leading-5 text-g-gray-800">Contact Method</span>
        <span className="rounded bg-g-gray-100 px-2 py-0.5 text-xs leading-[18px] text-g-gray-700">Previously Outreach type</span>
        <span className="ml-auto flex size-6 items-center justify-center rounded-full bg-g-gray-800 text-xs font-medium text-g-white">1</span>
      </div>
      <div className="flex flex-col gap-4 bg-g-gray-50 p-4">
        <p className="text-sm leading-5 text-g-gray-600">Choose how you'd like to reach your audience. We'll remember your selection for future searches.</p>
        {option(!custom, "Show all available household", "Include households regardless of available contact details.", false)}
        <div className="border-t border-g-gray-200 pt-4">{option(custom, "Custom", "Choose one or more options to narrow your results.", true)}</div>
        {custom && (
          <div className="flex flex-col gap-4 pl-8">
            <div className="flex items-center gap-1 border-t border-g-gray-200 pt-4 text-g-gray-600">{box("Mailing")}<ContactInfoIcon /></div>
            <div className="flex flex-col gap-2 pl-6">
              {["Include Highly Deliverable Address", "Exclude Rural Route w/o box numbers", "Exclude Rural all addresses", "Exclude apartments w/o apt. number", "Exclude all PO Boxes"].map((o) => (
                <div key={o}>{box(o)}</div>
              ))}
            </div>
            <div className="flex items-center gap-1 border-t border-g-gray-200 pt-4 text-g-gray-600">{box("Calling")}<ContactInfoIcon /></div>
            {cellPhone && (
              <div className="flex flex-col gap-2 pl-6">
                {box("Landline")}
                {box("Cell Phone")}
              </div>
            )}
            <p className="flex items-center gap-2 text-xs leading-[18px] text-g-gray-600"><ContactInfoIcon />Synced with Phone Number search filter below.</p>
            <div className="border-t border-g-gray-200 pt-4">{box("Email")}</div>
          </div>
        )}
      </div>
    </div>
  );
}

type Phase = "idle" | "suggesting" | "loading" | "results";

interface FilterChip {
  id: string;
  label: string;
  removable?: boolean;
  gear?: boolean;
}

interface LeadRow {
  id: string;
  name: string;
  verified: boolean;
  city: string;
  phone: string;
  industry: string;
  revenue: string;
  employees: string;
  contact: string;
  title: string;
}

const INDUSTRY_SUGGESTIONS = [
  { name: "Restaurant Design & Planning Service", sic: "Keyword For SIC: 1542-02" },
  { name: "Restaurant Equipment & Supplies-mfrs", sic: "Keyword For SIC: 2599-03" },
  { name: "Restaurant-furniture (Whls)", sic: "Keyword For SIC: 2599-03" },
  { name: "Restaurant Equip-repair & Refinish", sic: "Keyword For SIC: 7699-10" },
  { name: "Restaurant Equip Repair & Service", sic: "Keyword For SIC: 7629-05" },
];

const BUSINESS_NAME_SUGGESTIONS = [
  "Restaurant",
  "Restaurant Depot",
  "Restaurant Associates",
  "Restaurant Brands Intl",
  "Restaurants",
];

const FILTER_CATEGORIES = [
  { id: "outreach", label: "Outreach Type", badge: "new" as const, count: 1 },
  { id: "popular", label: "Popular", count: 1 },
  { id: "geography", label: "Geography" },
  { id: "business-type", label: "Business Type" },
  { id: "buyer-intent", label: "Buyer Intent", addon: true },
  { id: "business-size", label: "Business Size" },
  { id: "business-details", label: "Business Details", count: 1 },
  { id: "executives", label: "Executives" },
  { id: "activity", label: "Activity" },
  { id: "records", label: "Records" },
  { id: "contact-info", label: "Contact Info" },
  { id: "health", label: "Health & Welfare" },
  { id: "exclusions", label: "Exclusions" },
];

const MOCK_LEADS: LeadRow[] = [
  {
    id: "1",
    name: "A** ***********",
    verified: true,
    city: "Fairbanks, AK",
    phone: "(907) 456-****",
    industry: "Restaurants 5812-08",
    revenue: "$1-2.5 Million",
    employees: "20-49",
    contact: "J*** S****",
    title: "Owner",
  },
  {
    id: "2",
    name: "B***** *******",
    verified: true,
    city: "Anchorage, AK",
    phone: "(907) 222-****",
    industry: "Restaurants 5812-08",
    revenue: "$500K-1 Million",
    employees: "10-19",
    contact: "M*** L**",
    title: "General Manager",
  },
  {
    id: "3",
    name: "C**** ****",
    verified: true,
    city: "Juneau, AK",
    phone: "(907) 789-****",
    industry: "Restaurants 5812-03",
    revenue: "$2.5-5 Million",
    employees: "50-99",
    contact: "A*** P******",
    title: "Owner",
  },
  {
    id: "4",
    name: "D****** *******",
    verified: true,
    city: "Sitka, AK",
    phone: "(907) 555-****",
    industry: "Restaurants 5812-08",
    revenue: "$1-2.5 Million",
    employees: "20-49",
    contact: "R*** K***",
    title: "Manager",
  },
  {
    id: "5",
    name: "E**** *****",
    verified: true,
    city: "Ketchikan, AK",
    phone: "(907) 321-****",
    industry: "Restaurants 5812-01",
    revenue: "$250-500K",
    employees: "5-9",
    contact: "S*** T*****",
    title: "Owner",
  },
];

const RESULT_COUNT = 37_610;

const RESULT_STATS = {
  businesses: RESULT_COUNT.toLocaleString(),
  contacts: "54,637",
  emails: "30.4K",
};

const IDLE_STATS = {
  businesses: "18,456,211",
  contacts: "34,259,293",
  emails: "18,330,585",
};

// ── Icons ────────────────────────────────────────────────────────────────────

function BackArrow() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 5L7 10l5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 18 18" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 11V3.5m-3 4.5L9 11l3-3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 14h11" strokeLinecap="round" />
    </svg>
  );
}

function ChevronDown() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3" stroke="currentColor" strokeWidth="1.5">
      <path d="M2.5 4.5L6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3" stroke="currentColor" strokeWidth="1.5">
      <path d="M4.5 2.5L8 6l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.5">
      <path d="M2.5 3h11L10.5 8.5v3.5L5.5 14V8.5L2.5 3z" strokeLinejoin="round" />
    </svg>
  );
}

function SearchIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={`shrink-0 ${className}`} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="7" cy="7" r="4.5" />
      <path d="m13 13-2.5-2.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.3">
      <circle cx="7" cy="7" r="5.5" />
      <path d="M7 6.5v3M7 4.5h.01" strokeLinecap="round" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.3">
      <circle cx="7" cy="7" r="2" />
      <path d="M7 1.5v1.5M7 11v1.5M1.5 7h1.5M11 7h1.5M3.1 3.1l1.1 1.1M9.8 9.8l1.1 1.1M3.1 10.9l1.1-1.1M9.8 4.2l1.1-1.1" strokeLinecap="round" />
    </svg>
  );
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 text-[#008DC3]" stroke="currentColor" strokeWidth="1.3">
      <path d="M8 2.5a4 4 0 00-2.5 7.1V11h5V9.6A4 4 0 008 2.5z" strokeLinejoin="round" />
      <path d="M6.5 12.5h3M7 14h2" strokeLinecap="round" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.4">
      <path d="M2 3.5l4 1.5 4-2 4 1.5v8l-4-1.5-4 2-4-1.5v-8z" strokeLinejoin="round" />
      <path d="M6 5v8M10 3v8" strokeLinecap="round" />
    </svg>
  );
}

function VerifiedIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="size-3.5 text-[#12B76A]" aria-hidden>
      <circle cx="7" cy="7" r="6" fill="currentColor" />
      <path d="M4.2 7l1.8 1.8 3.8-3.8" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3 text-[#667085]" stroke="currentColor" strokeWidth="1.2">
      <path d="M6 10.5s3.5-3 3.5-5.5a3.5 3.5 0 10-7 0c0 2.5 3.5 5.5 3.5 5.5z" />
      <circle cx="6" cy="5" r="1.2" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3 text-[#667085]" stroke="currentColor" strokeWidth="1.2">
      <path d="M2.5 2.5h2l1 2.5-1.2 1.2a6 6 0 003.5 3.5l1.2-1.2 2.5 1v2A1 1 0 0010.5 10 7.5 7.5 0 012 2.5z" strokeLinejoin="round" />
    </svg>
  );
}

function BuildingMini() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3 text-[#667085]" stroke="currentColor" strokeWidth="1.2">
      <path d="M2 10.5h8M3 10.5V4l3-2 3 2v6.5" strokeLinejoin="round" />
    </svg>
  );
}

function DollarMini() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3 text-[#667085]" stroke="currentColor" strokeWidth="1.2">
      <circle cx="6" cy="6" r="4.5" />
      <path d="M6 3.5v5M4.5 4.75c.4-.5 1-.7 1.5-.7.9 0 1.5.5 1.5 1.2S6.9 6.5 6 6.5s-1.5.4-1.5 1.2c0 .7.6 1.2 1.5 1.2.5 0 1.1-.2 1.5-.7" strokeLinecap="round" />
    </svg>
  );
}

function PeopleMini() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3 text-[#667085]" stroke="currentColor" strokeWidth="1.2">
      <circle cx="4.5" cy="4" r="1.5" />
      <circle cx="8" cy="4.5" r="1.2" />
      <path d="M1.5 9.5a3 3 0 016 0M7 9.5a2.5 2.5 0 013.5 0" strokeLinecap="round" />
    </svg>
  );
}

function BusinessesIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.4">
      <path d="M3.5 17.5h13" strokeLinecap="round" />
      <path d="M5 17.5V7.5l5-3.5 5 3.5v10" strokeLinejoin="round" />
      <path d="M8 17.5v-4h4v4M8 9.5h.01M12 9.5h.01M8 12.5h.01M12 12.5h.01" strokeLinecap="round" />
    </svg>
  );
}

function ContactsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.4">
      <circle cx="10" cy="7" r="2.75" />
      <path d="M4.5 16.5a5.5 5.5 0 0111 0" strokeLinecap="round" />
    </svg>
  );
}

function EmailsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.4">
      <path d="M16.5 3.5L8.5 11.5M16.5 3.5l-4.5 13-2.75-5.5L3.5 8.5l13-5z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DiamondMini() {
  return (
    <svg viewBox="0 0 12 12" fill="none" className="size-3" stroke="currentColor" strokeWidth="1.1">
      <path d="M3.5 2h5L9.5 4.5 6 10 2.5 4.5 3.5 2z" strokeLinejoin="round" />
      <path d="M2.5 4.5h7" />
    </svg>
  );
}

// ── Small UI pieces ──────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  Icon,
  detailLink,
}: {
  label: string;
  value: string;
  Icon: () => ReactElement;
  detailLink?: boolean;
}) {
  return (
    <div className="relative rounded-lg border border-[#EAECF0] bg-white px-4 py-3">
      <button type="button" className="absolute right-3 top-3 text-[#D0D5DD] hover:text-[#667085]" title="Info">
        <InfoIcon />
      </button>
      <div className="flex items-start gap-3 pr-5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#016DEE]">
          <Icon />
        </div>
        <div className="min-w-0 pt-0.5">
          <p className="text-xs font-normal leading-[18px] text-[#667085]">{label}</p>
          <p className="mt-0.5 text-xl font-semibold leading-7 tracking-tight text-[#1D2939] tabular-nums">
            {value}
          </p>
          {detailLink ? (
            <button type="button" className="mt-1 text-xs font-medium text-[#016DEE] hover:underline">
              View Details &gt;
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SkeletonBar({ className = "" }: { className?: string }) {
  return <div className={`h-3 animate-pulse rounded bg-[#EAECF0] ${className}`} />;
}

// ── Main view ────────────────────────────────────────────────────────────────

function searchChips(term: string, kind: SearchSnapshot["kind"]): FilterChip[] {
  return [
    { id: "outreach", label: "Outreach type: Basic", gear: true },
    { id: "biz", label: kind === "industry" ? `Industry: ${term}` : `Business Name: ${term}`, removable: true },
  ];
}

export default function ManualSearchView({
  onBack,
  onPlans,
  onSmartSearch,
  isFreemium,
  subscriptionActivating,
  initialSearch = null,
  onSearch,
  onSeeOptions,
  onBuyList,
  onExport,
  onSaveList,
  contactMethod,
  mit = false,
  onAddIntentFeature,
}: ManualSearchViewProps) {
  const [dataset, setDataset] = useState<IntentDatabase>("business");
  const [intentModalOpen, setIntentModalOpen] = useState(false);
  /** Dismissal keyed by dataset + search term so a new search can show the card again. */
  const [dismissedSearchKey, setDismissedSearchKey] = useState<string | null>(null);
  const impressedKeyRef = useRef<string | null>(null);
  const [phase, setPhase] = useState<Phase>(initialSearch ? "results" : "idle");
  const [query, setQuery] = useState(initialSearch?.term ?? "");
  const [location, setLocation] = useState("");
  const [chips, setChips] = useState<FilterChip[]>(() =>
    initialSearch ? searchChips(initialSearch.term, initialSearch.kind) : [],
  );
  const [filtersOpen, setFiltersOpen] = useState(!!contactMethod);
  const [saveOpen, setSaveOpen] = useState(false);
  const suggestRef = useRef<HTMLDivElement>(null);
  const queryInputRef = useRef<HTMLInputElement>(null);

  const showSuggestions = phase === "suggesting" && query.trim().length > 0;
  const hasResults = phase === "results" || phase === "loading";
  const stats =
    phase === "loading"
      ? { businesses: "--", contacts: "--", emails: "--" }
      : phase === "results"
        ? RESULT_STATS
        : IDLE_STATS;

  const activeTerm = (phase === "results" || phase === "loading" ? query : "").trim();
  const searchContextKey = `${dataset}|${activeTerm.toLowerCase()}|${location.trim().toLowerCase()}`;
  const intentVariant = variantForDatabase(dataset);
  const matchedCount =
    phase === "results" ? deriveMatchedSignalCount(RESULT_COUNT, searchContextKey, intentVariant) : null;
  const showIntentCard =
    mit &&
    isEligibleForIntentCrossSell({
      isFreemium,
      hasResults: phase === "results",
      totalCount: RESULT_COUNT,
      variant: intentVariant,
      dismissed: dismissedSearchKey === searchContextKey,
      isLoading: phase === "loading",
    });
  const eventProps = useMemo(
    () => ({
      feature: analyticsFeature(intentVariant),
      database: dataset,
      total_result_count: RESULT_COUNT,
      matched_signal_count: matchedCount,
      search_context: searchContextKey,
    }),
    [intentVariant, dataset, matchedCount, searchContextKey],
  );

  useEffect(() => {
    if (!showIntentCard) return;
    if (impressedKeyRef.current === searchContextKey) return;
    impressedKeyRef.current = searchContextKey;
    trackIntentCrossSell("intent_cross_sell_impression", eventProps);
  }, [showIntentCard, searchContextKey, eventProps]);

  function handleDatasetChange(next: IntentDatabase) {
    if (next === dataset) return;
    setDataset(next);
    setIntentModalOpen(false);
    // Switching Business ↔ Consumer is a meaningfully new search context.
    if (phase === "results" && query.trim()) {
      setPhase("loading");
      window.setTimeout(() => setPhase("results"), 700);
    }
  }

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (suggestRef.current && !suggestRef.current.contains(e.target as Node)) {
        if (phase === "suggesting") setPhase("idle");
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [phase]);

  function runSearch(term: string, kind: "industry" | "business" = "business") {
    setQuery(term);
    setChips(searchChips(term, kind));
    onSearch({ term, kind });
    setPhase("loading");
    setFiltersOpen(false);
    window.setTimeout(() => setPhase("results"), 900);
  }

  function clearAll() {
    setChips([]);
    setQuery("");
    setPhase("idle");
    onSearch(null);
  }

  function removeChip(id: string) {
    const next = chips.filter((c) => c.id !== id);
    setChips(next);
    if (next.length <= 1) {
      setChips([]);
      setQuery("");
      setPhase("idle");
      onSearch(null);
    }
  }

  const filterCount = chips.length;

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-white">
      {/* Header */}
      <div className="shrink-0 px-4 pt-4 pb-3 sm:px-6">
        {/* Mobile (Figma 09 · Mobile): title, then the actions wrap underneath */}
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
          <div className="flex items-start gap-2">
            <button
              type="button"
              onClick={onBack}
              className="mt-0.5 rounded p-1 text-[#475467] hover:bg-[#F2F4F7] hover:text-[#1D2939]"
              aria-label="Back"
            >
              <BackArrow />
            </button>
            <div>
              <h1 className="text-lg font-semibold leading-7 text-[#1D2939]">Search for leads</h1>
              <p className="text-sm font-normal leading-5 text-[#667085]">
                Start your search with the search bar below
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <button
              type="button"
              onClick={onSmartSearch}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#CAE6F9] bg-[#F1F9FD] px-3.5 text-sm font-medium leading-5 text-[#00729F] transition-colors hover:bg-[#E5F3FC]"
            >
              <svg viewBox="0 0 20 20" fill="none" className="size-4 shrink-0" aria-hidden>
                <path d="M7.5 2.5c0 0 1.05 3.4 2.7 4.55C11.85 8.2 12.5 8.5 12.5 8.5s-.65.3-2.3 1.45C8.55 11.1 7.5 14.5 7.5 14.5s-1.05-3.4-2.7-4.55C3.15 8.8 2.5 8.5 2.5 8.5s.65-.3 2.3-1.45C6.45 5.9 7.5 2.5 7.5 2.5Z" fill="#008DC3" />
                <path d="M14.5 9.5c0 0 .6 1.95 1.55 2.6.95.65 1.45.9 1.45.9s-.5.25-1.45.9c-.95.65-1.55 2.6-1.55 2.6s-.6-1.95-1.55-2.6c-.95-.65-1.45-.9-1.45-.9s.5-.25 1.45-.9c.95-.65 1.55-2.6 1.55-2.6Z" fill="#008DC3" />
              </svg>
              Switch to Smart Search
            </button>
            <button
              type="button"
              onClick={() => phase === "results" && onExport(query, RESULT_COUNT)}
              className={`flex size-9 items-center justify-center rounded-lg border border-[#D0D5DD] ${
                phase === "results" ? "text-[#475467] hover:bg-[#F9FAFB]" : "cursor-default text-[#D0D5DD]"
              }`}
              title="Export"
            >
              <DownloadIcon />
            </button>
            <button
              type="button"
              onClick={() => phase === "results" && setSaveOpen(true)}
              className={`h-9 rounded-lg px-4 text-sm font-medium leading-5 ${
                phase === "results"
                  ? "bg-[#016DEE] text-white hover:bg-[#0052CC]"
                  : "bg-[#B8C0CC] text-white"
              }`}
            >
              Save list
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="relative flex-1 overflow-y-auto px-4 pb-8 sm:px-6">
        <div className="w-full" ref={suggestRef}>
          {/* Search row — mobile stacks the fields (Yellowstone pattern) */}
          <div className="relative mb-2 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <select
                {...(mit
                  ? {
                      value: dataset === "consumer" ? "US Consumers" : "US Businesses",
                      onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
                        handleDatasetChange(e.target.value === "US Consumers" ? "consumer" : "business"),
                    }
                  : { defaultValue: "US Businesses" })}
                aria-label="Database"
                className="h-10 w-full appearance-none cursor-pointer rounded-lg border border-[#D0D5DD] bg-white py-0 pl-3 pr-8 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] focus:border-[#016DEE] focus:outline-none focus:ring-1 focus:ring-[#016DEE]"
              >
                <option>US Businesses</option>
                <option>US Consumers</option>
              </select>
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085]">
                <ChevronDown />
              </span>
            </div>

            <div
              className={`relative flex h-10 min-w-0 flex-1 basis-10 items-center rounded-lg border bg-white transition-colors ${
                showSuggestions || (phase !== "idle" && query)
                  ? "border-[#016DEE] ring-1 ring-[#016DEE]"
                  : "border-[#D0D5DD] focus-within:border-[#016DEE] focus-within:ring-1 focus-within:ring-[#016DEE]"
              }`}
            >
              <span className="pointer-events-none absolute left-3 text-[#667085]">
                <SearchIcon />
              </span>
              <input
                ref={queryInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim()) setPhase("suggesting");
                  else if (chips.length === 0) setPhase("idle");
                }}
                onFocus={() => {
                  if (query.trim()) setPhase("suggesting");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) runSearch(query.trim());
                }}
                placeholder="Enter Business Name, Industry or Job Title"
                className="h-full w-full bg-transparent py-0 pr-16 pl-9 text-sm text-[#344054] placeholder:text-[#98A2B3] focus:outline-none"
              />
              <div className="absolute right-2.5 flex items-center gap-1.5">
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      if (chips.length === 0) setPhase("idle");
                      queryInputRef.current?.focus();
                    }}
                    className="text-[#667085] hover:text-[#1D2939]"
                    aria-label="Clear"
                  >
                    <CloseIcon />
                  </button>
                ) : null}
                <button type="button" className="text-[#98A2B3] hover:text-[#667085]" title="Info">
                  <InfoIcon />
                </button>
              </div>
            </div>

            <div className="relative flex h-10 min-w-0 flex-1 basis-10 items-center rounded-lg border border-[#D0D5DD] bg-white focus-within:border-[#016DEE] focus-within:ring-1 focus-within:ring-[#016DEE]">
              <span className="pointer-events-none absolute left-3 text-[#667085]">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter State, City or ZIP Code"
                className="h-full w-full bg-transparent py-0 pr-9 pl-9 text-sm text-[#344054] placeholder:text-[#98A2B3] focus:outline-none"
              />
              <button type="button" className="absolute right-2.5 text-[#98A2B3] hover:text-[#667085]" title="Info">
                <InfoIcon />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB]"
            >
              <FilterIcon />
              Filters
              {filterCount > 0 ? (
                <span className="ml-0.5 flex size-5 items-center justify-center rounded-full bg-[#1D2939] text-[11px] font-semibold text-white">
                  {filterCount}
                </span>
              ) : null}
            </button>
          </div>

          {/* Autocomplete panel */}
          {showSuggestions ? (
            <div className="absolute left-6 right-6 z-20 mt-0 overflow-hidden rounded-lg border border-[#EAECF0] bg-white shadow-lg">
              <div className="border-b border-[#EAECF0] px-4 py-2.5">
                <p className="text-sm font-semibold text-[#1D2939]">Filters and Criteria</p>
              </div>
              <div className="max-h-[320px] overflow-y-auto px-4 py-2">
                <div className="mb-3">
                  <div className="grid grid-cols-[120px_1fr] gap-x-4">
                    <p className="py-2 text-sm text-[#667085]">Industry</p>
                    <div>
                      {INDUSTRY_SUGGESTIONS.map((item) => (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => runSearch(item.name, "industry")}
                          className="flex w-full items-center justify-between gap-4 rounded px-1 py-2 text-left hover:bg-[#F9FAFB]"
                        >
                          <span className="text-sm text-[#1D2939]">{item.name}</span>
                          <span className="shrink-0 text-xs text-[#667085]">{item.sic}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="grid grid-cols-[120px_1fr] gap-x-4">
                    <p className="py-2 text-sm text-[#667085]">Business Name</p>
                    <div>
                      {BUSINESS_NAME_SUGGESTIONS.filter((n) =>
                        n.toLowerCase().includes(query.toLowerCase()),
                      ).map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => runSearch(name, "business")}
                          className="flex w-full items-center rounded px-1 py-2 text-left text-sm text-[#1D2939] hover:bg-[#F9FAFB]"
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-[#CAE6F9] bg-[#F1F9FD] px-4 py-2.5">
                <BulbIcon />
                <p className="text-sm text-[#00729F]">Expand your results by using the Filters option.</p>
              </div>
            </div>
          ) : null}

          {/* Filter chips */}
          {chips.length > 0 ? (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <span
                  key={chip.id}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#D0D5DD] bg-white px-2.5 text-xs font-medium text-[#344054]"
                >
                  {chip.gear ? <GearIcon /> : null}
                  {chip.label}
                  {chip.removable ? (
                    <button
                      type="button"
                      onClick={() => removeChip(chip.id)}
                      className="text-[#667085] hover:text-[#1D2939]"
                      aria-label={`Remove ${chip.label}`}
                    >
                      <CloseIcon />
                    </button>
                  ) : null}
                </span>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="ml-auto text-sm font-medium text-[#016DEE] hover:underline"
              >
                Clear all
              </button>
            </div>
          ) : null}

          {/* Stats */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Businesses" value={stats.businesses} Icon={BusinessesIcon} />
            <StatCard label="Contacts" value={stats.contacts} Icon={ContactsIcon} />
            <StatCard
              label="Emails"
              value={stats.emails}
              Icon={EmailsIcon}
              detailLink={phase === "results"}
            />
          </div>

          {/* MIT · Buyer Intent / Purchase Signals contextual cross-sell */}
          {showIntentCard ? (
            <IntentCrossSellCard
              variant={intentVariant}
              totalCount={RESULT_COUNT}
              matchedCount={matchedCount}
              onLearnMore={() => {
                trackIntentCrossSell("intent_cross_sell_opened", eventProps);
                setIntentModalOpen(true);
              }}
              onDismiss={() => {
                trackIntentCrossSell("intent_cross_sell_dismissed", eventProps);
                setDismissedSearchKey(searchContextKey);
                setIntentModalOpen(false);
              }}
            />
          ) : null}

          {/* Idle empty state */}
          {phase === "idle" || phase === "suggesting" ? (
            <div className="mt-10 flex w-full flex-col items-center justify-center text-center">
              <p className="mb-6 text-sm font-medium leading-5 text-[#1D2939]">
                Build a targeted list using the search bar and filters above
              </p>
              <img
                src={emptyIllustration}
                alt=""
                className="mx-auto w-[220px] max-w-full select-none pointer-events-none"
              />
            </div>
          ) : null}

          {/* Results / loading table */}
          {hasResults ? (
            <div className="mt-2">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-[#475467]">
                  {phase === "loading" ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="rounded-full bg-[#F2F4F7] px-2 py-0.5 text-xs text-[#667085]">…</span>
                      businesses
                    </span>
                  ) : (
                    <>
                      <span className="font-semibold text-[#1D2939]">{RESULT_STATS.businesses}</span> businesses
                    </>
                  )}
                </p>
                <button
                  type="button"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D0D5DD] px-3 text-sm font-medium text-[#98A2B3]"
                  disabled
                >
                  <MapIcon />
                  View on map
                </button>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#EAECF0]">
                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#F9FAFB] text-xs font-medium text-[#667085]">
                      {["Business Information", "Business Details", "Contacts", "Actions", "Assignee"].map(
                        (h) => (
                          <th key={h} className="border-b border-[#EAECF0] px-4 py-2.5 font-medium">
                            <span className="inline-flex items-center gap-1">
                              {h}
                              <span className="text-[#D0D5DD]">↕</span>
                            </span>
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {phase === "loading"
                      ? Array.from({ length: 6 }).map((_, i) => (
                          <tr key={i} className="border-b border-[#EAECF0] last:border-b-0">
                            {Array.from({ length: 5 }).map((__, j) => (
                              <td key={j} className="px-4 py-4">
                                <SkeletonBar className="mb-2 w-3/4" />
                                <SkeletonBar className="w-1/2" />
                              </td>
                            ))}
                          </tr>
                        ))
                      : MOCK_LEADS.map((row) => (
                          <tr
                            key={row.id}
                            className="border-b border-[#EAECF0] last:border-b-0 hover:bg-[#F9FAFB]"
                          >
                            <td className="cursor-pointer px-4 py-3 align-top">
                              <div className="flex items-center gap-1.5 font-medium text-[#1D2939]">
                                {row.name}
                                {row.verified ? <VerifiedIcon /> : null}
                              </div>
                              <div className="mt-1 flex items-center gap-1 text-xs text-[#667085]">
                                <PinIcon /> {row.city}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 text-xs text-[#667085]">
                                <PhoneIcon /> {row.phone}
                              </div>
                            </td>
                            <td className="cursor-pointer px-4 py-3 align-top text-xs text-[#475467]">
                              <div className="flex items-center gap-1.5">
                                <BuildingMini /> {row.industry}
                              </div>
                              <div className="mt-1 flex items-center gap-1.5">
                                <DollarMini /> {row.revenue}
                              </div>
                              <div className="mt-1 flex items-center gap-1.5">
                                <PeopleMini /> {row.employees}
                              </div>
                            </td>
                            <td className="cursor-pointer px-4 py-3 align-top">
                              <p className="font-medium text-[#1D2939]">{row.contact}</p>
                              <p className="text-xs text-[#667085]">{row.title}</p>
                              <p className="text-xs text-[#98A2B3]">@ --</p>
                            </td>
                            <td className="px-4 py-3 text-[#98A2B3]">--</td>
                            <td className="px-4 py-3 text-[#98A2B3]">--</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom banner — freemium results only */}
      {phase === "results" && isFreemium ? (
        subscriptionActivating ? (
          <PageBanner
            title={`Tap into ${RESULT_STATS.businesses} records before your competitors do`}
            subtitle="Purchase this for export and receive 30 days online access for free."
            cta={{ label: "Buy List", onClick: () => onBuyList(query, RESULT_COUNT) }}
          />
        ) : (
          <PageBanner
            title={`Tap into ${RESULT_STATS.businesses} leads before your competitors do`}
            subtitle="Subscriptions offer full access to fresh data, and built-in outreach tools. Or, buy a list to view and export."
            cta={{ label: "See options", onClick: () => onSeeOptions(query, RESULT_COUNT) }}
          />
        )
      ) : null}

      {/* Filters drawer — fixed so it covers TopHeader / free-prompt bar too */}
      {filtersOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-[60] bg-black/20"
            aria-label="Close filters overlay"
            onClick={() => setFiltersOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-[400px] flex-col border-l border-[#EAECF0] bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-[#EAECF0] px-4 py-3">
              <h2 className="text-lg font-semibold text-[#1D2939]">Filters</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (query.trim()) runSearch(query.trim());
                    else setFiltersOpen(false);
                  }}
                  className="h-8 rounded-lg bg-[#016DEE] px-3 text-sm font-medium text-white hover:bg-[#0052CC]"
                >
                  Apply filters
                </button>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="h-8 rounded-lg border border-[#D0D5DD] px-3 text-sm font-medium text-[#475467] hover:bg-[#F9FAFB]"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="border-b border-[#EAECF0] px-4 py-3">
              <div className="relative flex h-9 items-center rounded-lg border border-[#D0D5DD]">
                <span className="absolute left-3 text-[#667085]">
                  <SearchIcon />
                </span>
                <input
                  type="text"
                  placeholder="Search filters"
                  className="h-full w-full bg-transparent py-0 pr-3 pl-9 text-sm focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {contactMethod && <ContactMethodSection cellPhone={contactMethod.cellPhone} />}
              {FILTER_CATEGORIES.filter((cat) => !(contactMethod && cat.id === "outreach")).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className="flex w-full items-center gap-2 border-b border-[#F2F4F7] px-4 py-3 text-left hover:bg-[#F9FAFB]"
                >
                  <span className="text-[#667085]">
                    <ChevronRight />
                  </span>
                  <span className="flex-1 text-sm font-medium text-[#1D2939]">{cat.label}</span>
                  {"badge" in cat && cat.badge === "new" ? (
                    <span className="rounded bg-[#DCFAE6] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#027A48]">
                      New
                    </span>
                  ) : null}
                  {"addon" in cat && cat.addon ? (
                    <span className="inline-flex items-center gap-1 rounded bg-[#764FD9] px-1.5 py-0.5 text-[10px] font-medium text-white">
                      <DiamondMini /> Add-on
                    </span>
                  ) : null}
                  {"addon" in cat && cat.addon ? (
                    <span className="text-[#98A2B3]">
                      <InfoIcon />
                    </span>
                  ) : null}
                  {"count" in cat && cat.count ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-[#1D2939] text-[11px] font-semibold text-white">
                      {cat.count}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </aside>
        </>
      ) : null}

      {saveOpen ? (
        <SaveListModal
          searchDataset={dataset}
          navDataset={dataset}
          isFirstSave={false}
          defaultName={query}
          onConfirm={(name) => {
            setSaveOpen(false);
            onSaveList(name, RESULT_COUNT, dataset);
          }}
          onCancel={() => setSaveOpen(false)}
        />
      ) : null}

      {mit ? (
        <IntentDetailsModal
          variant={intentVariant}
          totalCount={RESULT_COUNT}
          matchedCount={matchedCount}
          open={intentModalOpen}
          onClose={() => {
            trackIntentCrossSell("intent_cross_sell_not_now", eventProps);
            setIntentModalOpen(false);
          }}
          onAddFeature={() => {
            trackIntentCrossSell("intent_cross_sell_add_selected", eventProps);
            setIntentModalOpen(false);
            onAddIntentFeature?.(intentVariant);
          }}
        />
      ) : null}
    </div>
  );
}
