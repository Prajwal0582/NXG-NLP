import {
  INTENT_CROSS_SELL_COPY,
  type IntentCrossSellVariant,
} from "../data/intentCrossSell";
import { IntentFeatureChip, INTENT_ADDON_COLORS } from "./IntentFeatureChip";

export interface IntentCrossSellCardProps {
  variant: IntentCrossSellVariant;
  totalCount: number;
  matchedCount: number | null;
  onLearnMore: () => void;
  onDismiss: () => void;
}

function CtaArrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-3.5 shrink-0" aria-hidden>
      <path
        d="M3.5 8h9M8.5 4.5 12 8l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Compact inline add-on recommendation for Manual Search results.
 * Shared by Buyer Intent (Business) and Purchase Signals (Consumer).
 */
export default function IntentCrossSellCard({
  variant,
  totalCount,
  matchedCount,
  onLearnMore,
  onDismiss,
}: IntentCrossSellCardProps) {
  const copy = INTENT_CROSS_SELL_COPY[variant];
  const hasCounts = matchedCount != null && matchedCount > 0 && totalCount > 0;
  const description = hasCounts ? copy.cardDescription(matchedCount!, totalCount) : null;

  return (
    <section
      className="relative mb-3 overflow-hidden rounded-lg"
      style={{ backgroundColor: INTENT_ADDON_COLORS.tint, border: `1px solid ${INTENT_ADDON_COLORS.border}` }}
      aria-label={`${copy.featureName} recommendation`}
    >
      {/* 3px original + 4px = 7px left accent */}
      <div
        className="absolute inset-y-0 left-0 w-[7px]"
        style={{ backgroundColor: INTENT_ADDON_COLORS.solid }}
        aria-hidden
      />

      <div className="flex flex-col gap-1 py-3 pl-5 pr-11 sm:flex-row sm:items-center sm:gap-4 sm:pr-12">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold leading-5 text-[#1D2939]">
              {copy.cardHeadline}
            </h2>
            <IntentFeatureChip label={copy.featureName} />
          </div>

          {description ? (
            <p className="mt-1 whitespace-nowrap text-[13px] leading-5 text-[#475467] max-[1280px]:whitespace-normal">
              <span>{description.before}</span>
              <span className="font-semibold text-[#1D2939]">{matchedCount!.toLocaleString()}</span>
              <span>{description.after}</span>
            </p>
          ) : (
            <p className="mt-1 text-[13px] leading-5 text-[#475467]">{copy.cardDescriptionFallback}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onLearnMore}
          className="inline-flex h-8 w-full shrink-0 items-center justify-center gap-1.5 self-center rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm font-medium leading-5 text-[#344054] hover:bg-[#F9FAFB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9] sm:w-auto"
        >
          {copy.cardCta}
          <CtaArrow />
        </button>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        title="Dismiss recommendation"
        className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-[#667085] hover:bg-white/80 hover:text-[#1D2939] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9]"
        aria-label="Dismiss recommendation"
      >
        <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
        </svg>
      </button>
    </section>
  );
}
