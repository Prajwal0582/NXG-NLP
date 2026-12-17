import { useState, useRef } from "react";
import type { UserScenario } from "../types";
import { SUGGESTED_PROMPTS } from "../data/searchScenarios";
import { McpSavedListsBanner } from "../components/mcp/McpSurfaces";
import SmartSearchInput from "../components/SmartSearchInput";
import AiIcon from "../components/AiIcon";
import { InputFootnote } from "../components/SmartSearchParts";
import { useIsMobile } from "../hooks/useMedia";
import AdditionalServicesPanel from "../components/AdditionalServicesPanel";
import AdditionalServicesContactModal from "../components/AdditionalServicesContactModal";
import type { ServiceInterestId } from "../data/additionalServices";

interface LandingViewProps {
  scenario: UserScenario;
  promptsRemaining: number;
  freePromptsTotal: number;
  creditsRemaining: number;
  onSubmit: (prompt: string) => void;
  onManualSearch: () => void;
  onHistory: () => void;
  /** MIT enhancements scenarios only: Additional services cards below the search. */
  mit?: boolean;
  /** Business / Consumer nav mode — passed into services contact context. */
  databaseMode?: "business" | "consumer";
}


function ManualSearchIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 shrink-0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="7" cy="7" r="4.75" />
      <path d="m13.5 13.5-3.1-3.1" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 shrink-0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75V8l2.25 1.5" />
    </svg>
  );
}

// Landing chip order matches product copy (restaurants first).
const CHIPS = [
  SUGGESTED_PROMPTS.find((p) => p.includes("restaurants"))!,
  SUGGESTED_PROMPTS.find((p) => p.includes("healthcare"))!,
  SUGGESTED_PROMPTS.find((p) => p.includes("manufacturers"))!,
  SUGGESTED_PROMPTS.find((p) => p.includes("cafes"))!,
];


export default function LandingView({
  onSubmit,
  onManualSearch,
  onHistory,
  mit = false,
  databaseMode = "business",
}: LandingViewProps) {
  const [input, setInput] = useState("");
  const [contactOpen, setContactOpen] = useState(false);
  const [preselectedInterests, setPreselectedInterests] = useState<ServiceInterestId[]>([]);
  const contactTriggerRef = useRef<HTMLElement | null>(null);

  function openServicesContact(payload: { interests: ServiceInterestId[]; triggerEl: HTMLElement | null }) {
    contactTriggerRef.current = payload.triggerEl;
    setPreselectedInterests(payload.interests);
    setContactOpen(true);
  }

  function closeServicesContact() {
    setContactOpen(false);
    requestAnimationFrame(() => {
      contactTriggerRef.current?.focus?.();
      contactTriggerRef.current = null;
    });
  }
  const inputRef = useRef<HTMLInputElement>(null);
  // Even when the free allowance is used up, the composer and suggestion chips
  // stay live so a click/submit still routes to the chat, where the upgrade
  // nudge is shown.
  const canSend = input.trim().length > 0;

  /** Prefill only — never submit. Suggested prompts are shortcuts, not send actions. */
  function handleSuggestedPromptClick(prompt: string) {
    setInput(prompt);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const end = prompt.length;
      el.setSelectionRange(end, end);
    });
  }

  function handleSend() {
    if (!canSend) return;
    onSubmit(input.trim());
  }

  const isMobile = useIsMobile();
  const chipButton = (chip: string, truncate = false) => (
    <button
      key={chip}
      type="button"
      onClick={() => handleSuggestedPromptClick(chip)}
      className={`flex h-7 items-center gap-1.5 rounded-2xl bg-[#f0f5ff] px-3 text-[12px] font-normal leading-[18px] text-g-gray-600 transition-colors hover:bg-[#e6effe] ${
        truncate ? "min-w-0 max-w-full" : "whitespace-nowrap"
      }`}
    >
      <AiIcon size={14} />
      <span className={truncate ? "truncate" : ""}>{chip}</span>
    </button>
  );
  const greeting = (
    <p
      className="bg-clip-text text-[24px] font-semibold leading-8 text-transparent"
      style={{ backgroundImage: "linear-gradient(117deg, #EF45E3 1%, #0157C1 30%, #0157C1 70%, #21C4C2 99%)" }}
    >
      Hey Jason,
    </p>
  );
  const historyButton = (
    <button
      type="button"
      onClick={onHistory}
      className="flex items-center gap-2 rounded-md border border-g-gray-300 bg-white px-3 py-1.5 text-[14px] font-normal leading-5 text-g-gray-600 transition-colors hover:bg-g-gray-50"
    >
      <ClockIcon />
      History
    </button>
  );
  const manualButton = (
    <button
      type="button"
      onClick={onManualSearch}
      className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-g-gray-300 bg-white px-3 py-1.5 text-[14px] font-medium leading-5 text-g-gray-600 transition-colors hover:bg-g-gray-50"
    >
      <ManualSearchIcon />
      Manual Search
    </button>
  );

  const servicesPanel = mit ? (
    <AdditionalServicesPanel
      databaseMode={databaseMode}
      currentSearchPresent={input.trim().length > 0}
      onRequestCall={({ interests, triggerEl }) => openServicesContact({ interests, triggerEl })}
    />
  ) : null;

  const contactModal = mit && contactOpen ? (
    <AdditionalServicesContactModal
      databaseMode={databaseMode}
      currentSearchPresent={input.trim().length > 0}
      currentSearch={input.trim() || undefined}
      initialInterests={preselectedInterests}
      onClose={closeServicesContact}
    />
  ) : null;

  // Mobile 375: chat-first — Manual Search + History top-right, greeting + intro + chips, input docked (read-me).
  if (isMobile) {
    return (
      <div className="flex h-full flex-col overflow-hidden bg-g-gray-50">
        <div className="flex shrink-0 justify-end gap-2 px-4 pt-4">
          {manualButton}
          {historyButton}
        </div>
        <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 ${mit ? "" : "justify-center"}`}>
          <div className="flex flex-col gap-3">
            {greeting}
            <h1 className="text-[24px] font-semibold leading-8 text-g-gray-800">Who are you looking for today?</h1>
            <p className="text-[14px] leading-5 text-g-gray-800">
              Describe the businesses or consumers you want to reach, and we’ll build your list.{" "}
              <span className="inline-block rounded-2xl bg-g-blue-100 px-2 py-0.5 align-middle text-[12px] font-semibold leading-[18px] text-g-blue-700">New</span>
            </p>
            <div className="mt-1 flex flex-col items-start gap-2">{CHIPS.map((c) => chipButton(c, true))}</div>
          </div>
          {mit && <div className="mt-8 pb-4">{servicesPanel}</div>}
        </div>
        <div className="shrink-0 border-t border-g-gray-200 bg-white px-4 pb-2.5 pt-4 shadow-[0px_-4px_10px_rgba(0,0,0,0.07)]">
          <div className="flex flex-col gap-2.5">
            <SmartSearchInput
              ref={inputRef}
              value={input}
              onChange={setInput}
              onSend={handleSend}
              placeholder="Try “dentists in Columbus with $2M+ in revenue”"
            />
            <InputFootnote />
          </div>
        </div>
        {contactModal}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-g-gray-50">
      {/* History — top-right of the content area (Figma 3.1 / 02) */}
      <div className="flex shrink-0 justify-end px-6 pt-[21px]">{historyButton}</div>

      {/* C · MCP connector banner on the NLP search home (MCP awareness concepts only) */}
      <div className="shrink-0 px-6 pt-4 empty:hidden">
        <McpSavedListsBanner placement="search-home" className="" />
      </div>

      <div
        className={
          mit
            ? "flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 pb-16 pt-8"
            : "flex flex-1 flex-col items-center justify-center px-6 pb-24"
        }
      >
        <div className={`flex w-full max-w-[1061px] flex-col items-center gap-6 ${mit ? "pt-[88px] sm:pt-[104px]" : ""}`}>
          <div className="flex flex-col items-center gap-[11px] text-center font-semibold leading-8">
            {greeting}
            <h1 className="text-[32px] text-g-gray-800">Who are you looking for today?</h1>
          </div>

          {/* AI search bar (Figma 1417:14569, Default / Filled) */}
          <div className="flex w-full flex-col gap-4 rounded-2xl border border-g-gray-200 bg-white px-8 py-6 shadow-[0px_3px_3.5px_rgba(71,84,103,0.04),0px_12px_6px_rgba(71,84,103,0.03),0px_27px_8px_rgba(71,84,103,0.02),0px_49px_9.5px_rgba(71,84,103,0.01)]">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-2">
                <p className="text-[14px] font-normal leading-5 text-g-gray-800">
                  Describe the businesses or consumers you want to reach, and we’ll build your list.
                </p>
                <span className="shrink-0 rounded-2xl bg-g-blue-100 px-2 py-0.5 text-[12px] font-semibold leading-[18px] text-g-blue-700">New</span>
              </div>
              {manualButton}
            </div>

            <div className="flex flex-col gap-6">
              <SmartSearchInput
                ref={inputRef}
                value={input}
                onChange={setInput}
                onSend={handleSend}
                placeholder="Try “dentists in Columbus with $2M+ in revenue”"
              />

              {/* Suggested prompts prefill the input; they never send. */}
              <div className="flex flex-col gap-3">
                {[CHIPS.slice(0, 2), CHIPS.slice(2, 4)].map((row, r) => (
                  <div key={r} className="flex flex-wrap justify-center gap-2.5">
                    {row.map((chip) => chipButton(chip))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* MIT · Secondary services — wider, shifted lower so NLP remains the hero */}
        {mit && <div className="mt-[132px] w-full max-w-[1280px] pb-4 sm:mt-[140px]">{servicesPanel}</div>}
      </div>
      {contactModal}
    </div>
  );
}
