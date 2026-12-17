/** Shared purple feature chip (Buyer Intent / Purchase Signals) with hollow white diamond. */

const ADDON_PURPLE = "#764FD9";
const ADDON_CHIP_TEXT = "#F8F7FF";

/** Faceted hollow diamond — matches Additional Features / checkout add-on icon. */
export function HollowDiamondIcon({ className = "size-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" aria-hidden>
      <path
        d="M3.5 2h5L10.5 4.5 6 10.5 1.5 4.5 3.5 2z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M1.5 4.5h9" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

export function IntentFeatureChip({ label }: { label: string }) {
  return (
    <span
      className="inline-flex h-6 shrink-0 items-center gap-1 rounded px-2 text-xs font-medium leading-[18px]"
      style={{ backgroundColor: ADDON_PURPLE, color: ADDON_CHIP_TEXT }}
    >
      <HollowDiamondIcon className="size-3 text-[#F8F7FF]" />
      {label}
    </span>
  );
}

export const INTENT_ADDON_COLORS = {
  solid: ADDON_PURPLE,
  tint: "#F8F7FF",
  border: "#E3DFFE",
  chipText: ADDON_CHIP_TEXT,
} as const;
