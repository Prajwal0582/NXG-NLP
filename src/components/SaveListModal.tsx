import { useState, useEffect, useRef } from "react";
import type { ActiveTab } from "../types";
import { datasetLabel } from "../data/dataset";

interface SaveListModalProps {
  searchDataset: ActiveTab;
  navDataset: ActiveTab;
  isFirstSave: boolean;
  /** Pre-filled name (Manual Search uses the search term). */
  defaultName?: string;
  /** Open design option 3.3: 1 = compact "Save as new list", 2 = "Save to My Lists". */
  option?: "1" | "2";
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

function AlertSparklesIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="currentColor" className="size-3.5 shrink-0 text-g-blue-700 mt-0.5">
      <path d="M5.25 1.2c0 0 .9 2.6 2.1 3.45C8.55 5.5 9 5.7 9 5.7s-.45.2-1.65 1.05C6.15 8.6 5.25 11.2 5.25 11.2s-.9-2.6-2.1-3.45C1.95 6.9 1.5 6.7 1.5 6.7s.45-.2 1.65-1.05C4.35 4.8 5.25 1.2 5.25 1.2Z" />
      <path d="M10.5 7.2c0 0 .5 1.45 1.15 1.95.65.5.95.65.95.65s-.3.15-.95.65c-.65.5-1.15 1.95-1.15 1.95s-.5-1.45-1.15-1.95c-.65-.5-.95-.65-.95-.65s.3-.15.95-.65c.65-.5 1.15-1.95 1.15-1.95Z" />
    </svg>
  );
}

function SaveIcon({ size = 20 }: { size?: 16 | 20 }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" width={size} height={size} stroke="#008DC3" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 3h9l3 3v9.5a1.5 1.5 0 01-1.5 1.5h-10A1.5 1.5 0 013.5 15.5v-11A1.5 1.5 0 014.5 3z" />
      <path d="M7 3v3.5h5.5V3" />
      <circle cx="10" cy="12.25" r="1.75" />
    </svg>
  );
}

export default function SaveListModal({
  searchDataset,
  navDataset,
  isFirstSave,
  defaultName = "",
  option = "1",
  onConfirm,
  onCancel,
}: SaveListModalProps) {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);
  const label = datasetLabel(searchDataset);
  const navLabel = datasetLabel(navDataset);
  const plural = searchDataset === "consumer" ? "Consumers" : "Businesses";
  const isMismatch = searchDataset !== navDataset;

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  function handleConfirm() {
    if (name.trim()) onConfirm(name.trim());
  }

  const mismatchNote = isMismatch ? (
    <div className="flex items-start gap-2 rounded-lg border border-g-blue-200 bg-g-blue-50 px-4 py-3">
      <AlertSparklesIcon />
      <p className="text-[12px] font-medium leading-[18px] text-g-blue-700">
        This search uses {label} data. We&apos;ll save the list under {label} even though you&apos;re currently viewing {navLabel}.
      </p>
    </div>
  ) : null;

  const buttons = (primary: string) => (
    <div className={`flex ${option === "1" ? "gap-3" : "gap-4"}`}>
      <button
        type="button"
        onClick={handleConfirm}
        disabled={!name.trim()}
        className="flex-1 rounded-lg border border-g-blue-600 bg-g-blue-600 px-5 py-3.5 text-[18px] font-medium leading-7 text-white transition-colors hover:bg-g-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {primary}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="flex-1 rounded-lg border border-g-gray-300 bg-white px-5 py-3.5 text-[18px] font-medium leading-7 text-g-gray-600 transition-colors hover:bg-g-gray-50"
      >
        Cancel
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-[rgba(29,41,57,0.6)]" onClick={onCancel} />
      {option === "1" ? (
        /* Option 1 · Compact (Figma 3.3 / 01, 1417:22334) */
        <div className="relative flex w-[min(464px,calc(100vw-32px))] flex-col gap-8 rounded-lg bg-white p-6 sm:p-10 shadow-[0px_1px_1.5px_rgba(71,84,103,0.04),0px_5px_2.5px_rgba(71,84,103,0.03),0px_11px_3.5px_rgba(71,84,103,0.02),0px_19px_4px_rgba(71,84,103,0.01)]">
          <div className="flex flex-col items-center gap-4">
            <span className="flex h-11 items-center justify-center rounded-[22px] bg-g-blue-100 px-3 py-2">
              <SaveIcon />
            </span>
            <h2 className="text-center text-[20px] font-medium leading-[30px] tracking-[0.2px] text-g-gray-800">Save as new list</h2>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-[14px] leading-5 text-g-gray-500">
              This list will be created in the {plural} database under Saved lists. The name below will be used for the new list.
            </p>
            <div className="flex flex-col gap-1.5 rounded-lg border border-g-blue-100 bg-g-blue-50 p-4">
              <p className="text-[12px] uppercase leading-[18px] tracking-[0.36px] text-g-blue-600">Saving to</p>
              <p className="text-[16px] leading-6 text-g-gray-800">{plural} database → Saved lists</p>
            </div>
            {mismatchNote}
          </div>
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleConfirm(); }}
            aria-label="List name"
            className="h-14 w-full rounded-lg border border-g-gray-300 px-4 text-[16px] font-bold leading-6 text-g-gray-500 focus:border-g-blue-600 focus:text-g-gray-800 focus:outline-none"
          />
          {buttons("Save list")}
        </div>
      ) : (
        /* Option 2 · Save to My Lists (Figma 3.3 / 02, 1417:24091) */
        <div className="relative flex w-[min(464px,calc(100vw-32px))] flex-col gap-6 rounded-lg bg-white p-6 sm:p-10 shadow-[0px_11px_7px_rgba(71,84,103,0.02),0px_5px_5px_rgba(71,84,103,0.03),0px_1px_3px_rgba(71,84,103,0.04)]">
          <div className="flex flex-col items-center gap-4 text-center">
            <span className="flex h-10 items-center justify-center rounded-[20px] bg-g-blue-100 px-3 py-2">
              <SaveIcon size={16} />
            </span>
            <h2 className="text-[20px] font-medium leading-[30px] text-black">Save to My Lists</h2>
            <p className="text-[14px] leading-5 text-g-gray-600">Choose where to save this list. You&apos;ll be taken there once saved.</p>
          </div>
          <p className="flex items-center gap-1.5 text-[12px] leading-[18px] text-[#667181]">
            <svg viewBox="0 0 16 16" fill="none" className="size-3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
              <path d="M1.75 4A1.25 1.25 0 013 2.75h3.3l1.5 1.5H13A1.25 1.25 0 0114.25 5.5v6.5A1.25 1.25 0 0113 13.25H3A1.25 1.25 0 011.75 12V4z" />
            </svg>
            Saving to: {plural} → Saved lists
          </p>
          {mismatchNote}
          <label className="relative block">
            <span className="absolute -top-2 left-3 bg-white px-1 text-[10px] leading-[18px] text-g-gray-500">List name</span>
            <input
              ref={inputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleConfirm(); }}
              className="h-14 w-full rounded-lg border border-g-gray-300 px-3.5 text-[16px] leading-6 text-g-gray-800 focus:border-g-blue-600 focus:outline-none"
            />
          </label>
          {buttons("Save & Go to List")}
        </div>
      )}
    </div>
  );
}
