/**
 * Wireless license expiry — shared pieces (Figma KLlasWhO7YkfJWYcDCLKR6 › 90 Components 31275:193842).
 */
import { useState } from "react";
import { PlusIcon, SearchField } from "../admin/AdminParts";
import type { SavedList } from "../../data/savedLists";
import { compactCount1 } from "../../data/savedLists";
import { WIRELESS_BODY, WIRELESS_TITLE, type AssignedLeadsList } from "../../data/wireless";

export function BanIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.6 3.6l8.8 8.8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Lead status (flame), as on Figma Task row 31277:61489. */
export function FlameIcon() {
  return (
    <svg className="size-4" viewBox="0 0 16 16" strokeWidth="1.2" {...line} aria-hidden>
      <path d="M7.4 1.5c.3 2.2-3.9 4.4-3.9 8.1A4.6 4.6 0 008 14.5a4.6 4.6 0 004.5-4.7c0-1.900-.9-3.500-2-4.600-.4.8-.8 1.200-1.300 1.500.1-2-.6-4-1.800-5.200z" />
      <path d="M7.600 7.800c0 1.200-1.500 1.600-1.500 3 0 1 .8 1.700 1.900 1.700s1.900-.8 1.900-1.800c0-.6-.2-1-.5-1.400-.3.400-.6.500-.9.500 0-.8-.3-1.500-.9-2z" />
    </svg>
  );
}

export function PhoneIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 16 16" strokeWidth="1.3" {...line} aria-hidden>
      <path d="M4.900 1.800l-2 .6c-.6.200-1 .7-.9 1.300.5 5.500 4.800 9.800 10.300 10.300.6.100 1.100-.3 1.300-.9l.6-2c.1-.5-.1-1-.6-1.200l-2.400-1c-.4-.2-.9-.1-1.200.3l-.8 1a8.500 8.500 0 01-3.400-3.400l1-.8c.4-.3.500-.8.300-1.200l-1-2.400c-.2-.5-.7-.7-1.200-.6z" />
    </svg>
  );
}

export function UserIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 16 16" strokeWidth="1.3" {...line} aria-hidden>
      <circle cx="8" cy="4.750" r="2.750" />
      <path d="M2.750 14.250c0-2.600 1.900-4.250 4.250-4.250h2c2.350 0 4.250 1.650 4.250 4.250z" />
    </svg>
  );
}

/** Small outlined caret (Contact cell). */
export function CaretOutlineIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 16 16" strokeWidth="1.3" {...line} aria-hidden>
      <path d="M4.250 6.250h7.500L8 10.250z" />
    </svg>
  );
}

export function ChevronDownIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg className={`shrink-0 ${className}`} viewBox="0 0 20 20" strokeWidth="1.600" {...line} aria-hidden>
      <path d="M4.500 7.500l5.500 5.500 5.500-5.500" />
    </svg>
  );
}

export function CheckIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={`shrink-0 ${className}`} viewBox="0 0 16 16" strokeWidth="1.600" {...line} aria-hidden>
      <path d="M3.500 8.500l3 3 6-6.500" />
    </svg>
  );
}

export function InfoIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 16 16" strokeWidth="1.300" {...line} aria-hidden>
      <circle cx="8" cy="8" r="6.250" />
      <path d="M8 7.300v3.700M8 5h.010" strokeWidth="1.500" />
    </svg>
  );
}

function Backdrop({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[rgba(29,41,57,0.5)]" onClick={onClose} />
      <div className="relative flex w-full justify-center animate-fade-in">{children}</div>
    </div>
  );
}

/** Dialog 31275:194596 — one button: Close. */
export function WirelessExpiredDialog({ onClose }: { onClose: () => void }) {
  return (
    <Backdrop onClose={onClose}>
      <div role="dialog" aria-modal className="flex w-[464px] max-w-full flex-col items-center gap-6 rounded-xl bg-white px-10 pt-10 pb-10 text-center shadow-xl">
        <span className="flex size-10 items-center justify-center rounded-full bg-[#FEF3F2] text-[#D92D20]">
          <BanIcon className="size-5" />
        </span>
        <div className="flex flex-col gap-6">
          <h2 className="text-xl font-medium text-[#1D2939]">{WIRELESS_TITLE}</h2>
          <p className="text-base text-[#344054]">{WIRELESS_BODY}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full rounded-lg bg-[#008DC3] text-lg font-medium text-white hover:bg-[#007AAB]"
        >
          Close
        </button>
      </div>
    </Backdrop>
  );
}

/** Figma 1.4 — "All Criteria". */
export function CriteriaDialog({ list, onClose }: { list: SavedList; onClose: () => void }) {
  return (
    <Backdrop onClose={onClose}>
      <div role="dialog" aria-modal className="flex w-[503px] max-w-full flex-col items-center gap-6 rounded-xl bg-white p-10 shadow-xl">
        <div className="flex flex-col items-center gap-4">
          <span className="flex size-12 items-center justify-center rounded-full bg-[#F1F9FD] text-[#008DC3]">
            <svg className="size-5" viewBox="0 0 20 20" fill="none" aria-hidden>
              <rect x="2.5" y="3.5" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
              <path d="M2.5 8h15M10 8v8.5" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </span>
          <h2 className="text-xl font-medium text-[#1D2939]">All Criteria</h2>
        </div>
        <div className="flex w-full flex-col gap-4 rounded-lg border border-[#D0D5DD] p-4">
          {(list.criteria ?? []).map((c) => (
            <div key={c.key} className="flex flex-col gap-1">
              <p className="text-sm font-medium text-[#1D2939]">{c.key}</p>
              <p className="text-sm text-[#475467]">{c.value}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-14 w-full rounded-lg bg-[#008DC3] text-lg font-medium text-white hover:bg-[#007AAB]"
        >
          Close
        </button>
      </div>
    </Backdrop>
  );
}

function DatabaseIcon({ faded }: { faded?: boolean }) {
  return (
    <svg className={`size-3.5 ${faded ? "text-[#D0D5DD]" : "text-[#667085]"}`} viewBox="0 0 14 14" fill="none" aria-hidden>
      <ellipse cx="7" cy="3" rx="5" ry="1.8" stroke="currentColor" strokeWidth="1.2" />
      <path d="M2 3v8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V3M2 7c0 1 2.2 1.8 5 1.8S12 8 12 7" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function LearnMoreButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="h-8 shrink-0 rounded-md border border-[#D0D5DD] bg-white px-3 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB]"
    >
      Learn more
    </button>
  );
}

/** Assigned leads card (State) 31277:446. Expired: faded, "Learn more" replaces the kebab. */
export function AssignedLeadsCard({ item, expired, onLearnMore }: { item: AssignedLeadsList; expired: boolean; onLearnMore: () => void }) {
  const total = item.customers + item.worked + item.unworked;
  const seg = (n: number) => `${(n / total) * 100}%`;
  return (
    <div
      onClick={expired ? onLearnMore : undefined}
      className={`flex min-h-[169px] flex-col gap-4 rounded-lg border border-[#D0D5DD] bg-white px-[18px] pt-4 pb-6 shadow-sm ${expired ? "cursor-pointer" : ""}`}
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex h-8 items-center justify-between">
          <div className="flex items-center gap-2">
            <DatabaseIcon faded={expired} />
            <span className={`text-xs font-medium ${expired ? "text-[#D0D5DD]" : "text-[#667085]"}`}>US Consumers</span>
          </div>
          {expired ? (
            <LearnMoreButton onClick={onLearnMore} />
          ) : (
            <span className="flex size-8 items-center justify-center text-g-gray-600">
              <svg className="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                <circle cx="8" cy="3" r="1.3" />
                <circle cx="8" cy="8" r="1.3" />
                <circle cx="8" cy="13" r="1.3" />
              </svg>
            </span>
          )}
        </div>
        <h3 className={`text-lg font-semibold leading-7 ${expired ? "text-[#D0D5DD]" : "text-[#1D2939]"}`}>{item.name}</h3>
        <p className={`text-xs ${expired ? "text-[#D0D5DD]" : "text-[#667085]"}`}>{item.date}</p>
      </div>
      <div className={`flex flex-col gap-3 ${expired ? "opacity-40" : ""}`}>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#D0D5DD]">
          <span className="h-full bg-[#0D7867]" style={{ width: seg(item.customers) }} />
          <span className="h-full bg-[#A5D8F0]" style={{ width: seg(item.worked) }} />
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#344054]">
          <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-[#0D7867]" />Customers ({item.customers})</span>
          <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-[#A5D8F0]" />Worked ({item.worked})</span>
          <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-[#D0D5DD]" />Unworked ({item.unworked})</span>
        </div>
      </div>
    </div>
  );
}

/** Email 5.1 / Direct mail 5.3 — "Add recipients". Affected lists can be picked as normal. */
export function AddRecipientsModal({
  lists,
  kind,
  onAdd,
  onCancel,
}: {
  lists: SavedList[];
  kind: "email" | "mail";
  onAdd: (list: SavedList) => void;
  onCancel: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const shown = lists.filter((l) => l.name.toLowerCase().includes(query.trim().toLowerCase()));
  const chosen = lists.find((l) => l.id === picked) ?? null;
  return (
    <Backdrop onClose={onCancel}>
      <div role="dialog" aria-modal className="flex h-[683px] max-h-[90vh] w-[min(989px,calc(100vw-32px))] flex-col gap-6 rounded-xl bg-white p-6 shadow-xl sm:p-10">
        <h2 className="text-center text-xl font-medium text-[#1D2939]">Add recipients</h2>
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex h-8 items-center justify-between rounded-md border border-g-gray-300 px-4 text-sm text-g-gray-500">
            Saved lists
            <span className="text-g-gray-400"><ChevronDownIcon className="size-4" /></span>
          </div>
          <SearchField value={query} onChange={setQuery} placeholder="Find saved lists" className="h-8 rounded-md" />
          {kind === "email" && (
            <button
              type="button"
              className="flex h-8 w-fit items-center gap-2 rounded-md border border-g-gray-300 px-3 text-sm font-medium text-g-gray-600 hover:bg-g-gray-50 lg:justify-self-end"
            >
              <PlusIcon />
              Create new list
            </button>
          )}
        </div>
        <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-1 gap-4 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((l) => {
            const n = kind === "email" ? l.emails ?? Math.round(l.records * 0.3) : l.records;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setPicked(l.id)}
                className={`flex flex-col gap-1 rounded-lg border bg-white p-4 text-left shadow-sm ${picked === l.id ? "border-g-blue-600 ring-1 ring-inset ring-g-blue-600" : "border-g-gray-300"}`}
              >
                <span className="text-lg font-semibold text-[#1D2939]">{l.name}</span>
                <span className="text-xs text-[#667085]">{l.date.replace(/^created on /, "created on ").replace(/ at /, " ").replace(/ by .*$/, "")}</span>
                <span className="mt-3 w-fit rounded bg-[#F1F9FD] px-2 py-0.5 text-xs text-[#4F5FC4]">
                  {kind === "email" ? "Total emails" : "Total addresses"} {compactCount1(n)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-6">
          <button
            type="button"
            disabled={!chosen}
            onClick={() => chosen && onAdd(chosen)}
            className="h-14 flex-1 rounded-lg bg-[#008DC3] text-lg font-medium text-white hover:bg-[#007AAB] disabled:opacity-50"
          >
            Add
          </button>
          <button type="button" onClick={onCancel} className="h-14 flex-1 rounded-lg border border-[#D0D5DD] text-lg text-[#344054] hover:bg-[#F9FAFB]">
            Cancel
          </button>
        </div>
      </div>
    </Backdrop>
  );
}
