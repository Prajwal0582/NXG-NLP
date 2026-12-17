import { useEffect, useRef } from "react";
import { IntentFeatureChip, INTENT_ADDON_COLORS } from "./IntentFeatureChip";
import { trackAdditionalServices } from "../data/additionalServices";

interface SavedListsServicesNotificationProps {
  listCount: number;
  onExplore: (triggerEl: HTMLElement) => void;
  onDismiss: () => void;
}

/**
 * Compact Additional Services notification for Saved Lists —
 * mirrors Buyer Intent structure (lavender tint, purple accent, chip, CTA, dismiss).
 */
export default function SavedListsServicesNotification({
  listCount,
  onExplore,
  onDismiss,
}: SavedListsServicesNotificationProps) {
  const impressed = useRef(false);

  useEffect(() => {
    if (impressed.current) return;
    impressed.current = true;
    trackAdditionalServices("saved_lists_services_notification_impression", {
      source: "saved_lists_notification",
      saved_list_count: listCount,
    });
  }, [listCount]);

  return (
    <section
      className="relative mb-4 overflow-hidden rounded-lg"
      style={{ backgroundColor: INTENT_ADDON_COLORS.tint, border: `1px solid ${INTENT_ADDON_COLORS.border}` }}
      aria-label="Additional services"
    >
      <div
        className="absolute inset-y-0 left-0 w-[7px]"
        style={{ backgroundColor: INTENT_ADDON_COLORS.solid }}
        aria-hidden
      />

      <div className="flex flex-col gap-2 py-3 pl-5 pr-11 sm:flex-row sm:items-center sm:gap-4 sm:pr-12">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold leading-5 text-[#1D2939]">Do more with your saved lists</h2>
            <IntentFeatureChip label="Additional services" />
          </div>
          <p className="mt-1 text-[13px] leading-5 text-[#475467]">
            Turn your audience into action with managed campaigns, digital advertising, lookalike audiences, search
            marketing, and website services.
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            trackAdditionalServices("saved_lists_services_notification_opened", {
              source: "saved_lists_notification",
              saved_list_count: listCount,
            });
            onExplore(e.currentTarget);
          }}
          className="inline-flex h-8 w-full shrink-0 items-center justify-center self-center rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm font-medium leading-5 text-[#344054] hover:bg-[#F9FAFB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9] sm:w-auto"
        >
          Explore services
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          trackAdditionalServices("saved_lists_services_notification_dismissed", {
            source: "saved_lists_notification",
            saved_list_count: listCount,
          });
          onDismiss();
        }}
        className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-[#667085] hover:bg-white/80 hover:text-[#1D2939] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9]"
        aria-label="Dismiss additional services"
      >
        <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
        </svg>
      </button>
    </section>
  );
}
