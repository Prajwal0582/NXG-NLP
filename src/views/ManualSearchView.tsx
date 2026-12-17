/**
 * Search for leads (Manual Search).
 * Page: NXG-v1.5 (mDicyxqBhXVtmn7v6OMHRa) › 09 Manual Search ↔ Smart Search: 1417:54074 desktop, 54238 tablet, 54338 mobile.
 * Chips, results and filters: main NXG file, see components/search.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLightbulb } from "@fortawesome/free-regular-svg-icons";
import emptyIllustration from "../assets/manual-search-empty.png";
import AiIcon from "../components/AiIcon";
import PageBanner from "../components/PageBanner";
import SaveListModal from "../components/SaveListModal";
import IntentCrossSellCard from "../components/IntentCrossSellCard";
import IntentDetailsModal from "../components/IntentDetailsModal";
import FilterPanel, { DEFAULT_CONTACT_METHOD, type ContactMethod } from "../components/search/FilterPanel";
import ResultsTable from "../components/search/ResultsTable";
import { Fa, LineIcon, type LineName } from "../components/search/SearchIcons";
import {
  analyticsFeature,
  deriveMatchedSignalCount,
  isEligibleForIntentCrossSell,
  trackIntentCrossSell,
  variantForDatabase,
  type IntentDatabase,
  type IntentCrossSellVariant,
} from "../data/intentCrossSell";
import { DATABASE_TOTALS, SEARCH_TOTALS, STATE_TOTALS } from "../data/searchResults";

/** The last search, kept in App so Export configuration / checkout can come back to the results. */
export interface SearchSnapshot {
  /** Empty when only a location was searched. */
  term: string;
  /** Consumer searches are by `name`. */
  kind: "industry" | "business" | "name";
  location?: string;
  /** Default business. */
  dataset?: IntentDatabase;
}

interface ManualSearchViewProps {
  onBack: () => void;
  onPlans: () => void;
  onSmartSearch: () => void;
  isFreemium: boolean;
  /** Subscription order being verified: banner offers "Buy List" straight to checkout. */
  subscriptionActivating: boolean;
  initialSearch?: SearchSnapshot | null;
  initialDataset?: IntentDatabase;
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
   * Wireless license expiry (Figma 4.1 / 6.4): Filters open on Contact Method.
   * Landline and Cell Phone show under Calling only while the Wireless license is active.
   */
  contactMethod?: { cellPhone: boolean };
}

type Phase = "idle" | "loading" | "results";

const DATASETS: { id: IntentDatabase; label: string }[] = [
  { id: "business", label: "US Businesses" },
  { id: "consumer", label: "US Consumers" },
];

const INDUSTRY_SUGGESTIONS = [
  { name: "Restaurant Design & Planning Service", sic: "Keyword For SIC: 1542-02" },
  { name: "Restaurant Equipment & Supplies-mfrs", sic: "Keyword For SIC: 2599-03" },
  { name: "Restaurant-furniture (Whls)", sic: "Keyword For SIC: 2599-03" },
  { name: "Restaurant Equip-repair & Refinish", sic: "Keyword For SIC: 7699-10" },
  { name: "Restaurant Equip Repair & Service", sic: "Keyword For SIC: 7629-05" },
];

const BUSINESS_NAME_SUGGESTIONS = ["Restaurant", "Restaurant Depot", "Restaurant Associates", "Restaurant Brands Intl", "Restaurants"];

const FIELD = "flex h-[42px] items-center gap-2 rounded-lg border bg-g-white px-3";

const locationFilter = (v: string) => (/^\d/.test(v) ? "ZIP Code" : v.includes(",") ? "City" : "State");

function StatCard({ label, value, icon }: { label: string; value: string | null; icon: LineName }) {
  return (
    <div className="flex h-[72px] items-center gap-3 rounded-lg border border-g-gray-200 bg-g-white px-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-g-blue-50 text-g-blue-600">
        <LineIcon name={icon} />
      </span>
      <div className="min-w-0">
        <p className="text-xs leading-[18px] text-g-gray-500">{label}</p>
        {value === null ? (
          <span className="my-1 block h-5 w-24 animate-pulse rounded bg-g-gray-200" />
        ) : (
          <p className="truncate text-lg font-semibold leading-7 text-g-gray-800">{value}</p>
        )}
      </div>
    </div>
  );
}

function FilterChip({ children, onRemove, onEdit, label }: { children: ReactNode; label: string; onRemove?: () => void; onEdit?: () => void }) {
  return (
    <span className="inline-flex h-7 max-w-full items-center gap-2 rounded-full border border-g-blue-200 bg-g-blue-50 pr-2 pl-3 text-sm font-medium leading-5 text-g-blue-600">
      <span className="truncate">{children}</span>
      <button type="button" onClick={onRemove ?? onEdit} aria-label={onRemove ? `Remove ${label}` : `Edit ${label}`} className="hover:text-g-blue-700">
        <Fa name={onRemove ? "close" : "gear"} />
      </button>
    </span>
  );
}

function SearchInput({
  value,
  onChange,
  onEnter,
  onFocus,
  placeholder,
  inputRef,
}: {
  value: string;
  onChange: (v: string) => void;
  onEnter: () => void;
  onFocus?: () => void;
  placeholder: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <label className={`${FIELD} min-w-0 border-g-gray-300 focus-within:border-g-blue-600 sm:flex-1`}>
      <LineIcon name="search" className="text-g-gray-500" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        onKeyDown={(e) => e.key === "Enter" && onEnter()}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 truncate bg-transparent text-sm leading-5 text-g-gray-800 outline-none placeholder:text-g-gray-400"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            inputRef?.current?.focus();
          }}
          aria-label="Clear"
          className="text-g-gray-500 hover:text-g-gray-800"
        >
          <Fa name="close" />
        </button>
      )}
      <LineIcon name="info" className="text-g-gray-400" />
    </label>
  );
}

function DatasetSelect({ value, onChange }: { value: IntentDatabase; onChange: (v: IntentDatabase) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${FIELD} w-full text-sm font-medium leading-5 text-g-gray-700 hover:bg-g-gray-50 ${open ? "border-g-blue-600" : "border-g-gray-300"}`}
      >
        {DATASETS.find((d) => d.id === value)?.label}
        <LineIcon name="chevronDown" className={`text-g-gray-500 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label="Database"
          className="absolute top-full left-0 z-30 mt-1 w-full min-w-max overflow-hidden rounded-lg border border-g-gray-200 bg-g-white shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.1),0px_2px_4px_-2px_rgba(16,24,40,0.06)]"
        >
          {DATASETS.map((d) => (
            <li key={d.id} role="option" aria-selected={d.id === value}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onChange(d.id);
                }}
                className={`w-full px-3 py-2.5 text-left text-sm leading-5 text-g-gray-800 ${d.id === value ? "bg-g-blue-50" : "hover:bg-g-gray-50"}`}
              >
                {d.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Suggestions({ query, onPick }: { query: string; onPick: (term: string, kind: "industry" | "business") => void }) {
  const group = (title: string, items: { name: string; note?: string }[], kind: "industry" | "business") =>
    items.length > 0 && (
      <div className="flex flex-col sm:flex-row sm:gap-4">
        <p className="w-36 shrink-0 whitespace-nowrap px-4 py-2 text-sm leading-5 text-g-gray-500">{title}</p>
        <div className="min-w-0 flex-1 pr-2">
          {items.map((i) => (
            <button
              key={i.name}
              type="button"
              onClick={() => onPick(i.name, kind)}
              className="flex w-full flex-wrap items-center justify-between gap-x-4 rounded-md px-4 py-2 text-left text-sm leading-5 text-g-gray-800 hover:bg-g-blue-50 sm:px-2"
            >
              {i.name}
              {i.note && <span className="text-g-gray-500">{i.note}</span>}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-g-gray-200 bg-g-white shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.1),0px_2px_4px_-2px_rgba(16,24,40,0.06)]">
      <p className="px-4 pt-4 pb-2 text-sm font-medium leading-5 text-g-gray-800">Filters and Criteria</p>
      <div className="flex max-h-[440px] flex-col gap-2 overflow-y-auto pb-2">
        {group("Industry", INDUSTRY_SUGGESTIONS.map((s) => ({ name: s.name, note: s.sic })), "industry")}
        {group(
          "Business Name",
          BUSINESS_NAME_SUGGESTIONS.filter((n) => n.toLowerCase().includes(query.toLowerCase())).map((name) => ({ name })),
          "business",
        )}
      </div>
      <p className="flex items-center gap-2 border-t border-g-blue-200 bg-g-blue-50 px-4 py-3 text-sm leading-5 text-g-blue-700">
        <FontAwesomeIcon icon={faLightbulb} className="text-g-blue-600" />
        Expand your results by using the Filters option.
      </p>
    </div>
  );
}

export default function ManualSearchView({
  onBack,
  onPlans,
  onSmartSearch,
  isFreemium,
  subscriptionActivating,
  initialSearch = null,
  initialDataset = "business",
  onSearch,
  onSeeOptions,
  onBuyList,
  onExport,
  onSaveList,
  contactMethod,
  mit = false,
  onAddIntentFeature,
}: ManualSearchViewProps) {
  const [dataset, setDataset] = useState<IntentDatabase>(initialSearch ? (initialSearch.dataset ?? "business") : initialDataset);
  const [search, setSearch] = useState<SearchSnapshot | null>(initialSearch);
  const [phase, setPhase] = useState<Phase>(initialSearch ? "results" : "idle");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [method, setMethod] = useState<ContactMethod>(DEFAULT_CONTACT_METHOD);
  const [filtersOpen, setFiltersOpen] = useState(!!contactMethod);
  const [saveOpen, setSaveOpen] = useState(false);
  const [intentModalOpen, setIntentModalOpen] = useState(false);
  /** Dismissal keyed by dataset + search so a new search can show the card again. */
  const [dismissedSearchKey, setDismissedSearchKey] = useState<string | null>(null);
  const impressedKeyRef = useRef<string | null>(null);
  const searchRowRef = useRef<HTMLDivElement>(null);
  const queryInputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const consumer = dataset === "consumer";
  const ready = phase === "results";
  const totals = phase === "idle" ? DATABASE_TOTALS[dataset] : contactMethod ? STATE_TOTALS : SEARCH_TOTALS[dataset];
  const records = totals.records;
  /** Name for the list when it is saved, exported or bought. */
  const term = search ? search.term || search.location || "" : "";

  const searchContextKey = `${dataset}|${(search?.term ?? "").toLowerCase()}|${(search?.location ?? "").toLowerCase()}`;
  const intentVariant = variantForDatabase(dataset);
  const matchedCount = ready ? deriveMatchedSignalCount(records, searchContextKey, intentVariant) : null;
  const showIntentCard =
    mit &&
    isEligibleForIntentCrossSell({
      isFreemium,
      hasResults: ready,
      totalCount: records,
      variant: intentVariant,
      dismissed: dismissedSearchKey === searchContextKey,
      isLoading: phase === "loading",
    });
  const eventProps = useMemo(
    () => ({
      feature: analyticsFeature(intentVariant),
      database: dataset,
      total_result_count: records,
      matched_signal_count: matchedCount,
      search_context: searchContextKey,
    }),
    [intentVariant, dataset, records, matchedCount, searchContextKey],
  );

  useEffect(() => {
    if (!showIntentCard) return;
    if (impressedKeyRef.current === searchContextKey) return;
    impressedKeyRef.current = searchContextKey;
    trackIntentCrossSell("intent_cross_sell_impression", eventProps);
  }, [showIntentCard, searchContextKey, eventProps]);

  useEffect(() => {
    if (!suggesting) return;
    const close = (e: MouseEvent) => !searchRowRef.current?.contains(e.target as Node) && setSuggesting(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [suggesting]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function load() {
    setPhase("loading");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPhase("results"), 900);
  }

  /** Null, or a search with nothing left in it, goes back to the start. */
  function run(next: SearchSnapshot | null) {
    const valid = next && (next.term || next.location) ? next : null;
    setSearch(valid);
    onSearch(valid);
    setQuery("");
    setLocation("");
    setSuggesting(false);
    if (valid) load();
    else {
      window.clearTimeout(timer.current);
      setPhase("idle");
    }
  }

  function submit(pickedTerm?: string, pickedKind?: "industry" | "business") {
    const t = (pickedTerm ?? query).trim();
    const l = location.trim();
    if (!t && !l) return;
    run({
      term: t || (search?.term ?? ""),
      kind: t ? (pickedKind ?? (consumer ? "name" : "business")) : (search?.kind ?? (consumer ? "name" : "business")),
      location: l || search?.location,
      dataset,
    });
  }

  function changeDataset(next: IntentDatabase) {
    if (next === dataset) return;
    setDataset(next);
    setIntentModalOpen(false);
    // The keyword belongs to the other database; a location works in both.
    run(search?.location ? { term: "", kind: next === "consumer" ? "name" : "business", location: search.location, dataset: next } : null);
  }

  const termFilter = search?.term ? { industry: "Industry", business: "Business Name", name: "Name" }[search.kind] : null;
  const counts: Record<string, number> = {};
  if (termFilter) counts[{ Industry: "Business Type", "Business Name": "Business Details", Name: "Personal Info" }[termFilter]!] = 1;
  if (search?.location) counts.Geography = 1;
  const filterCount = search ? Object.keys(counts).length + (method.custom ? 1 : 0) : 0;

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-g-white">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-8 sm:px-6">
        {/* Page header */}
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
          <div className="flex items-start gap-2">
            <button type="button" onClick={onBack} aria-label="Back" className="text-g-gray-600 hover:text-g-gray-800">
              <LineIcon name="arrowLeft" />
            </button>
            <div>
              <h1 className="text-lg font-semibold leading-7 text-g-gray-800">Search for leads</h1>
              <p className="text-sm leading-5 text-g-gray-500">Start your search with the search bar below</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <button
              type="button"
              onClick={onSmartSearch}
              className="smart-search-switch inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium leading-5 transition-shadow"
            >
              <AiIcon size={16} />
              <span>Switch to Smart Search</span>
            </button>
            <button
              type="button"
              aria-label="Export"
              title="Export"
              disabled={!ready}
              onClick={() => onExport(term, records)}
              className="flex size-9 items-center justify-center rounded-lg border border-g-gray-300 bg-g-white text-g-gray-600 enabled:hover:bg-g-gray-50 disabled:cursor-not-allowed disabled:text-g-gray-400"
            >
              <LineIcon name="download" />
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={() => setSaveOpen(true)}
              className="h-9 rounded-lg bg-g-blue-600 px-4 text-sm font-medium leading-5 text-g-white hover:bg-g-blue-700 disabled:cursor-not-allowed disabled:bg-[#b8c0cc]"
            >
              Save list
            </button>
          </div>
        </div>

        {/* Search row */}
        <div ref={searchRowRef} className="relative flex flex-col gap-2 sm:flex-row">
          <DatasetSelect value={dataset} onChange={changeDataset} />
          <SearchInput
            inputRef={queryInputRef}
            value={query}
            onChange={(v) => {
              setQuery(v);
              setSuggesting(!consumer && !!v.trim());
            }}
            onFocus={() => setSuggesting(!consumer && !!query.trim())}
            onEnter={() => submit()}
            placeholder={consumer ? "Search by name" : "Enter Business Name, Industry or Job Title"}
          />
          <SearchInput value={location} onChange={setLocation} onEnter={() => submit()} placeholder="Enter State, City or ZIP Code" />
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={`${FIELD} shrink-0 border-g-gray-300 text-sm font-medium leading-5 text-g-gray-700 hover:bg-g-gray-50`}
          >
            <LineIcon name="filter" />
            Filters
            {filterCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-g-gray-700 text-xs font-medium leading-[18px] text-g-white">
                {filterCount}
              </span>
            )}
          </button>
          {suggesting && <Suggestions query={query.trim()} onPick={submit} />}
        </div>

        {/* Filters in use */}
        {search && (
          <div className="flex flex-wrap items-center gap-2">
            {method.custom && (
              <FilterChip label="Contact Method" onEdit={() => setFiltersOpen(true)}>
                Contact Method: Custom
              </FilterChip>
            )}
            {termFilter && (
              <FilterChip label={`${termFilter}: ${search.term}`} onRemove={() => run({ ...search, term: "" })}>
                {termFilter}: {search.term}
              </FilterChip>
            )}
            {search.location && (
              <FilterChip label={search.location} onRemove={() => run({ ...search, location: undefined })}>
                {locationFilter(search.location)}: {search.location}
              </FilterChip>
            )}
            <button type="button" onClick={() => run(null)} className="ml-auto text-sm font-medium leading-5 text-g-blue-600 hover:underline">
              Clear all
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          <StatCard
            label={consumer ? "Households" : "Businesses"}
            value={phase === "loading" ? null : records.toLocaleString()}
            icon="businesses"
          />
          <StatCard label="Contacts" value={phase === "loading" ? null : totals.contacts} icon="contacts" />
          <StatCard label="Emails" value={phase === "loading" ? null : totals.emails} icon="emails" />
        </div>

        {/* MIT · Buyer Intent / Purchase Signals */}
        {showIntentCard && (
          <div className="-mb-4">
            <IntentCrossSellCard
              variant={intentVariant}
              totalCount={records}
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
          </div>
        )}

        {phase === "idle" ? (
          <div className="flex flex-col items-center gap-6 pt-10">
            <p className="text-sm font-medium leading-5 text-g-gray-800 sm:text-center">
              Build a targeted list using the search bar and filters above
            </p>
            <img src={emptyIllustration} alt="" width={220} className="pointer-events-none max-w-full select-none" />
          </div>
        ) : (
          <ResultsTable
            key={searchContextKey}
            dataset={dataset}
            total={records}
            loading={phase === "loading"}
            onUnlock={isFreemium ? onPlans : undefined}
          />
        )}
      </div>

      {/* Bottom banner: freemium results only */}
      {ready &&
        isFreemium &&
        (subscriptionActivating ? (
          <PageBanner
            title={`Tap into ${records.toLocaleString()} records before your competitors do`}
            subtitle="Purchase this for export and receive 30 days online access for free."
            cta={{ label: "Buy List", onClick: () => onBuyList(term, records) }}
          />
        ) : (
          <PageBanner
            title={`Tap into ${records.toLocaleString()} leads before your competitors do`}
            subtitle="Subscriptions offer full access to fresh data, and built-in outreach tools. Or, buy a list to view and export."
            cta={{ label: "See options", onClick: () => onSeeOptions(term, records) }}
          />
        ))}

      {filtersOpen && (
        <FilterPanel
          dataset={dataset}
          contactMethod={method}
          cellPhone={!!contactMethod?.cellPhone}
          counts={counts}
          onApply={(next) => {
            setMethod(next);
            setFiltersOpen(false);
            if (query.trim() || location.trim()) submit();
            else if (search) load();
          }}
          onClose={() => setFiltersOpen(false)}
        />
      )}

      {saveOpen && (
        <SaveListModal
          searchDataset={dataset}
          navDataset={dataset}
          isFirstSave={false}
          defaultName={term}
          onConfirm={(name) => {
            setSaveOpen(false);
            onSaveList(name, records, dataset);
          }}
          onCancel={() => setSaveOpen(false)}
        />
      )}

      {mit && (
        <IntentDetailsModal
          variant={intentVariant}
          totalCount={records}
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
      )}
    </div>
  );
}
