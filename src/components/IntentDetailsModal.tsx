import { useEffect, useId, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone } from "@fortawesome/free-solid-svg-icons";
import {
  INTENT_ADDON_SUPPORT_PHONE,
  INTENT_ADDON_SUPPORT_TEL,
  INTENT_CROSS_SELL_COPY,
  type IntentCrossSellVariant,
} from "../data/intentCrossSell";
import { IntentFeatureChip } from "./IntentFeatureChip";

export interface IntentDetailsModalProps {
  variant: IntentCrossSellVariant;
  totalCount: number;
  matchedCount: number | null;
  open: boolean;
  onClose: () => void;
  onAddFeature: () => void;
}

/**
 * Details modal for Buyer Intent / Purchase Signals cross-sell.
 * Wider, compact, left-aligned landscape dialog (light theme).
 */
export default function IntentDetailsModal({
  variant,
  totalCount,
  matchedCount,
  open,
  onClose,
  onAddFeature,
}: IntentDetailsModalProps) {
  const copy = INTENT_CROSS_SELL_COPY[variant];
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const dialog = dialogRef.current;
    const focusables = () =>
      dialog
        ? Array.from(
            dialog.querySelectorAll<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true")
        : [];

    const nodes = focusables();
    (nodes[0] ?? dialog)?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const hasCounts = matchedCount != null && matchedCount > 0 && totalCount > 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[rgba(29,41,57,0.6)] p-3 sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative flex max-h-[min(90vh,640px)] w-full max-w-[min(720px,calc(100vw-48px))] flex-col overflow-hidden rounded-xl bg-g-white shadow-[0px_8px_8px_-4px_rgba(15,23,41,0.03),0px_20px_24px_-4px_rgba(15,23,41,0.08)] animate-fade-in focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-md text-g-gray-500 hover:bg-g-gray-100 hover:text-g-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
          aria-label="Close"
        >
          <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
          </svg>
        </button>

        <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {/* Header */}
          <div className="max-w-[640px] pr-10">
            <IntentFeatureChip label={copy.featureName} />
            <h2 id={titleId} className="mt-2 text-lg font-semibold leading-7 text-g-gray-800 sm:text-xl sm:leading-[30px]">
              {copy.modalTitle}
            </h2>
            <p id={descId} className="mt-1.5 text-sm leading-5 text-g-gray-600">
              {copy.modalSupporting}
            </p>
          </div>

          {/* Signal insight panel */}
          <div className="mt-5 rounded-lg border border-g-gray-200 bg-g-gray-50 px-4 py-4 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-g-gray-500">
              Signals found in this list
            </p>

            {hasCounts ? (
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-stretch sm:gap-0">
                <div className="min-w-0 flex-1 sm:pr-5">
                  <p className="text-[28px] font-semibold leading-9 tracking-tight text-g-gray-800 sm:text-[32px] sm:leading-10">
                    {matchedCount!.toLocaleString()}
                  </p>
                  <p className="mt-0.5 text-sm leading-5 text-g-gray-600">
                    of {totalCount.toLocaleString()} {copy.entityPlural}
                  </p>
                  <p className="mt-0.5 text-sm font-medium leading-5 text-g-gray-700">
                    {copy.modalInsightDescriptor}
                  </p>
                </div>
                <div
                  className="hidden w-px shrink-0 self-stretch bg-g-gray-200 sm:block"
                  aria-hidden
                />
                <div className="min-w-0 flex-1 border-t border-g-gray-200 pt-3 sm:border-t-0 sm:pl-5 sm:pt-0 sm:flex sm:items-center">
                  <p className="text-sm leading-5 text-g-gray-500">{copy.modalExplanation}</p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-5 text-g-gray-600">{copy.cardDescriptionFallback}</p>
            )}
          </div>

          {/* Advisor / add-on information row */}
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-g-gray-200 bg-g-white px-3.5 py-3">
            <span
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-g-gray-100 text-g-gray-600"
              aria-hidden
            >
              <FontAwesomeIcon icon={faPhone} className="text-[12px]" />
            </span>
            <div className="min-w-0 text-sm leading-5">
              <p className="font-semibold text-g-gray-800">{copy.modalAddonStatement}</p>
              <p className="mt-0.5 text-g-gray-500">
                {copy.modalAdvisorLead}{" "}
                <a
                  href={`tel:${INTENT_ADDON_SUPPORT_TEL}`}
                  className="font-medium text-g-blue-600 hover:text-g-blue-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
                >
                  {INTENT_ADDON_SUPPORT_PHONE}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-g-gray-200 bg-g-white px-5 py-3.5 sm:flex-row sm:justify-end sm:gap-3 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-g-gray-300 bg-g-white px-4 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
          >
            {copy.modalSecondaryCta}
          </button>
          <button
            type="button"
            onClick={onAddFeature}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-g-blue-600 bg-g-blue-600 px-4 text-sm font-medium text-g-white hover:bg-g-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
          >
            {copy.modalPrimaryCta}
          </button>
        </div>
      </div>
    </div>
  );
}
