/**
 * Filters drawer on Search for leads. Figma: KLlasWhO7YkfJWYcDCLKR6 › Wireless expiry 4.1 (31279:41785) and 6.4 (31279:40829).
 */
import { useState, type ReactNode } from "react";
import { PrimaryButton, Radio, SearchField, SecondaryButton } from "../admin/AdminParts";
import { HollowDiamondIcon } from "../IntentFeatureChip";
import { useDialog } from "../mit/MitParts";
import type { IntentDatabase } from "../../data/intentCrossSell";
import { Fa } from "./SearchIcons";

/** Contact Method filter. `custom` off = show everything available. */
export interface ContactMethod {
  custom: boolean;
  on: Record<string, boolean>;
}

export const DEFAULT_CONTACT_METHOD: ContactMethod = { custom: true, on: { Mailing: true, Calling: true, Landline: true } };

const MAILING_OPTIONS = [
  "Include Highly Deliverable Address",
  "Exclude Rural Route w/o box numbers",
  "Exclude Rural all addresses",
  "Exclude apartments w/o apt. number",
  "Exclude all PO Boxes",
];
const CALLING_OPTIONS = ["Landline", "Cell Phone"];

const CATEGORIES: Record<IntentDatabase, string[]> = {
  business: [
    "Popular",
    "Geography",
    "Business Type",
    "Buyer Intent",
    "Business Size",
    "Business Details",
    "Executives",
    "Activity",
    "Records",
    "Contact Info",
    "Health & Welfare",
    "Exclusions",
  ],
  consumer: [
    "Popular",
    "Geography",
    "Personal Info",
    "Household Members",
    "Housing",
    "Lifestyle",
    "Finance",
    "Political Behavior",
    "Automobile",
    "Contact Options",
    "Activity",
    "Records",
    "Exclusions",
  ],
};

function CountBadge({ n }: { n: number }) {
  return (
    <span className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-full bg-g-gray-700 text-xs font-medium leading-[18px] text-g-white">
      {n}
    </span>
  );
}

function Check({
  label,
  checked,
  onChange,
  strong = false,
  gap = "gap-4",
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  strong?: boolean;
  gap?: string;
}) {
  return (
    <label className={`flex cursor-pointer items-center ${gap}`}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={`flex size-4 shrink-0 items-center justify-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-g-blue-200 ${
          checked ? "border-g-blue-600 bg-g-blue-100 text-g-blue-600" : "border-g-gray-300 bg-g-white"
        }`}
      >
        {checked && (
          <svg width="8.9" height="6.4" viewBox="0 0 8.9 6.4" fill="currentColor" aria-hidden>
            <path d="M8.63 0.25C8.88 0.48 8.88 0.89 8.63 1.13L3.63 6.13C3.39 6.38 2.98 6.38 2.75 6.13L0.25 3.63C0 3.39 0 2.98 0.25 2.75C0.48 2.5 0.89 2.5 1.13 2.75L3.18 4.80L7.75 0.25C7.98 0 8.39 0 8.63 0.25Z" />
          </svg>
        )}
      </span>
      <span className={`text-sm leading-5 text-g-gray-600 ${strong ? "font-medium" : ""}`}>{label}</span>
    </label>
  );
}

function ContactMethodOptions({
  value,
  onChange,
  consumer,
  callingOptions,
}: {
  value: ContactMethod;
  onChange: (v: ContactMethod) => void;
  consumer: boolean;
  /** Landline / Cell Phone under Calling: only with an active Wireless license. */
  callingOptions: boolean;
}) {
  const set = (label: string, v: boolean) => {
    const on = { ...value.on, [label]: v };
    // A parent and its options go together.
    for (const [parent, options] of [["Mailing", MAILING_OPTIONS], ["Calling", CALLING_OPTIONS]] as const) {
      if (label === parent && !v) options.forEach((o) => (on[o] = false));
      if (v && options.includes(label)) on[parent] = true;
    }
    onChange({ ...value, on });
  };
  const check = (label: string, strong = false, gap?: string) => (
    <Check key={label} label={label} strong={strong} gap={gap} checked={!!value.on[label]} onChange={(v) => set(label, v)} />
  );
  const radio = (custom: boolean, title: string, sub: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={value.custom === custom}
      onClick={() => onChange({ ...value, custom })}
      className="flex w-full items-start gap-4 py-2 text-left"
    >
      <span className="pt-0.5"><Radio selected={value.custom === custom} size="md" /></span>
      <span className="flex flex-col gap-1">
        <span className={`text-sm leading-5 text-g-gray-800 ${value.custom === custom ? "font-medium" : ""}`}>{title}</span>
        <span className="text-xs leading-[18px] text-g-gray-600">{sub}</span>
      </span>
    </button>
  );
  const group = (children: ReactNode) => <div className="border-t border-g-gray-200 pt-4">{children}</div>;
  const what = consumer ? "household" : "businesses";
  return (
    <div role="radiogroup" aria-label="Contact Method" className="flex flex-col bg-g-gray-50 px-4 py-3 sm:px-[33px]">
      <p className="pb-4 text-sm leading-5 text-g-gray-600">
        Choose how you'd like to reach your audience. We'll remember your selection for future searches.
      </p>
      <div className="border-b border-g-gray-300">
        {radio(false, `Show all available ${what}`, `Include ${consumer ? "households" : what} regardless of available contact details.`)}
      </div>
      <div className="pt-2">{radio(true, "Custom", "Choose one or more options to narrow your results.")}</div>
      {value.custom && (
        <div className="flex flex-col gap-4 pt-2 pb-3 pl-9">
          {group(
            <>
              <div className="flex items-center gap-1 text-g-gray-600">
                {check("Mailing", true, "gap-2")}
                <Fa name="info" />
              </div>
              <div className="flex flex-col gap-2 pt-4 pl-6">{MAILING_OPTIONS.map((o) => check(o))}</div>
            </>,
          )}
          {group(
            <>
              <div className="flex items-center gap-1 text-g-gray-600">
                {check("Calling", true, "gap-2")}
                <Fa name="info" />
              </div>
              {callingOptions && <div className="flex flex-col gap-2 pt-4 pl-6">{CALLING_OPTIONS.map((o) => check(o))}</div>}
              <p className="flex items-center gap-2 pt-5 text-xs leading-[18px] text-g-gray-600">
                <Fa name="info" />
                Synced with Phone Number search filter below.
              </p>
            </>,
          )}
          {group(check("Email", true))}
        </div>
      )}
    </div>
  );
}

export default function FilterPanel({
  dataset,
  contactMethod,
  cellPhone,
  counts,
  onApply,
  onClose,
}: {
  dataset: IntentDatabase;
  contactMethod: ContactMethod;
  cellPhone: boolean;
  /** Filters in use, by category. */
  counts: Record<string, number>;
  onApply: (v: ContactMethod) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(contactMethod);
  const [open, setOpen] = useState(true);
  const [find, setFind] = useState("");
  const ref = useDialog(onClose);
  const matches = (label: string) => label.toLowerCase().includes(find.trim().toLowerCase());
  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-[rgba(29,41,57,0.5)]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Filters"
        tabIndex={-1}
        className="flex h-full w-full max-w-[550px] flex-col bg-g-white animate-slide-in-right focus:outline-none"
      >
        <div className="flex shrink-0 flex-col gap-6 border-b border-g-gray-200 px-4 pt-6 pb-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-medium leading-[30px] text-g-gray-800">Filters</h2>
            <div className="flex items-center gap-2">
              <PrimaryButton small onClick={() => onApply(draft)}>Apply</PrimaryButton>
              <SecondaryButton onClick={onClose}>Close</SecondaryButton>
            </div>
          </div>
          <SearchField value={find} onChange={setFind} placeholder="Search" className="h-10" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {matches("Contact Method") && (
            <>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="flex h-14 w-full items-center gap-1 px-4 text-left"
              >
                <Fa name={open ? "caretDown" : "caretRight"} className="text-g-gray-600" />
                <span className={`text-sm leading-5 text-g-gray-800 ${open ? "font-semibold" : ""}`}>Contact Method</span>
                <span className="ml-1 rounded bg-g-gray-100 px-2 py-0.5 text-xs font-medium leading-[18px] text-g-gray-600">Previously Outreach type</span>
                {draft.custom && <CountBadge n={1} />}
              </button>
              {open ? (
                <ContactMethodOptions value={draft} onChange={setDraft} consumer={dataset === "consumer"} callingOptions={cellPhone} />
              ) : (
                <div className="mx-4 border-b border-g-gray-200" />
              )}
            </>
          )}
          {CATEGORIES[dataset].filter(matches).map((label) => (
            <div key={label} className="mx-4 flex h-[57px] items-center gap-1 border-b border-g-gray-200">
              <Fa name="caretRight" className="text-g-gray-600" />
              <span className="text-sm leading-5 text-g-gray-800">{label}</span>
              {label === "Buyer Intent" && (
                <span className="ml-1 inline-flex items-center gap-1 rounded bg-[#764fd9] px-2 py-px text-xs font-medium leading-[18px] text-[#f8f7ff]">
                  <HollowDiamondIcon className="size-3.5" />
                  Add-on
                </span>
              )}
              {counts[label] ? <CountBadge n={counts[label]} /> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
