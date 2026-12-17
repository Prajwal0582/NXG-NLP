import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { IntentDatabase } from "../data/intentCrossSell";

export interface PostSaveListContext {
  id: string;
  name: string;
  records: number;
  dataset: IntentDatabase;
}

export type PostSaveActionId =
  | "export"
  | "email"
  | "direct-mail"
  | "request-call"
  | "alerts";

interface PostSaveNextActionsModalProps {
  list: PostSaveListContext;
  /** Restored selection when returning from New Leads Settings. */
  initialSelected?: PostSaveActionId;
  onProceed: (action: PostSaveActionId) => void | Promise<void>;
  onSkip: () => void;
}

function SuccessCheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-5 shrink-0" aria-hidden>
      <circle cx="10" cy="10" r="9" fill="#039855" />
      <path d="M6.2 10.2 8.7 12.6 13.8 7.4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SelectedCheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4" aria-hidden>
      <circle cx="8" cy="8" r="7.25" fill="#008DC3" stroke="#008DC3" strokeWidth="1.5" />
      <path d="M5 8.1 6.9 10 11 6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RadioEmptyIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4" aria-hidden>
      <circle cx="8" cy="8" r="7.25" stroke="#D0D5DD" strokeWidth="1.5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M10 3.5v8M6.5 8.5 10 12l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 15.5h12" strokeLinecap="round" />
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
      <path d="m3.5 5.5 6.5 5 6.5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DirectMailIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M3 7.5 10 3l7 4.5v8.5H3V7.5Z" strokeLinejoin="round" />
      <path d="M3 8.5 10 12l7-3.5" strokeLinejoin="round" />
    </svg>
  );
}

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4.5 10.5V9a5.5 5.5 0 0 1 11 0v1.5" strokeLinecap="round" />
      <rect x="2.5" y="10" width="3.5" height="5" rx="1" />
      <rect x="14" y="10" width="3.5" height="5" rx="1" />
      <path d="M15.75 15v.75A2.25 2.25 0 0 1 13.5 18H10" strokeLinecap="round" />
    </svg>
  );
}

function AlertsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M10 3.5a4.5 4.5 0 0 1 4.5 4.5v2.2l1.2 2.3H4.3L5.5 10.2V8A4.5 4.5 0 0 1 10 3.5Z" strokeLinejoin="round" />
      <path d="M8.2 15.2a1.8 1.8 0 0 0 3.6 0" strokeLinecap="round" />
    </svg>
  );
}

function OptionCard({
  id,
  name,
  selected,
  recommended,
  icon,
  title,
  eyebrow,
  description,
  support,
  onSelect,
}: {
  id: string;
  name: string;
  selected: boolean;
  recommended?: boolean;
  icon: ReactNode;
  title: string;
  eyebrow?: string;
  description: string;
  support?: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      id={id}
      aria-checked={selected}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`box-border flex h-full w-full cursor-pointer flex-col rounded-lg border-2 p-4 text-left transition-[background-color,border-color] duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008DC3] ${
        selected
          ? "border-[#008DC3] bg-[#F1F9FD]"
          : "border-[#EAECF0] bg-white hover:border-[#D0D5DD] hover:bg-[#F9FAFB]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
            selected ? "bg-[#E5F3FC] text-[#008DC3]" : "bg-[#F2F4F7] text-[#475467]"
          }`}
        >
          {icon}
        </span>
        <div className="flex items-center gap-1.5">
          {recommended ? (
            <span className="rounded bg-[#D1FADF] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#027A48]">
              Recommended
            </span>
          ) : null}
          <span className="shrink-0" aria-hidden>
            {selected ? <SelectedCheckIcon /> : <RadioEmptyIcon />}
          </span>
          <span className="sr-only">{name}</span>
        </div>
      </div>
      {eyebrow ? (
        <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-wide text-[#008DC3]">{eyebrow}</p>
      ) : null}
      <p className={`text-sm font-semibold leading-5 text-[#1D2939] ${eyebrow ? "mt-0.5" : "mt-2.5"}`}>{title}</p>
      <p className="mt-1 text-[13px] leading-5 text-[#667085]">{description}</p>
      {support ? <p className="mt-1 text-xs leading-[18px] text-[#475467]">{support}</p> : null}
    </button>
  );
}

const OPTION_ORDER: PostSaveActionId[] = ["export", "email", "direct-mail", "request-call", "alerts"];

const OPTIONS: {
  id: PostSaveActionId;
  title: string;
  eyebrow?: string;
  description: string;
  support?: string;
  recommended?: boolean;
  icon: ReactNode;
}[] = [
  {
    id: "export",
    title: "Export or buy this list",
    description:
      "Purchase and download this list for one-time use, or explore a plan for ongoing access and additional tools.*",
    recommended: true,
    icon: <DownloadIcon />,
  },
  {
    id: "email",
    title: "Run an email campaign",
    description: "Create and send an email campaign to eligible contacts in this list, then track engagement.",
    icon: <EmailIcon />,
  },
  {
    id: "direct-mail",
    title: "Run a direct mail campaign",
    description: "Send postcards or letters to eligible mailing addresses in this list.",
    support: "Printing, mailing costs, or credits may apply.",
    icon: <DirectMailIcon />,
  },
  {
    id: "request-call",
    title: "Let our team guide you",
    description: "Talk to our marketing team about the best way to reach the leads in this list.",
    icon: <HeadsetIcon />,
  },
];

/**
 * Post-save decision step — select one next action, then Proceed.
 * Opens over Saved Lists after the new card finishes saving.
 */
export default function PostSaveNextActionsModal({
  list,
  initialSelected = "export",
  onProceed,
  onSkip,
}: PostSaveNextActionsModalProps) {
  const titleId = useId();
  const descId = useId();
  const groupId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const proceedingRef = useRef(false);
  const [selected, setSelected] = useState<PostSaveActionId>(initialSelected);
  const [proceeding, setProceeding] = useState(false);

  const entity = list.dataset === "consumer" ? "households" : "businesses";

  useEffect(() => {
    setSelected(initialSelected);
  }, [initialSelected]);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function focusables() {
      const root = dialogRef.current;
      if (!root) return [] as HTMLElement[];
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.tabIndex !== -1 || el.getAttribute("role") === "radio");
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !proceedingRef.current) {
        onSkip();
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowUp") {
        const active = document.activeElement as HTMLElement | null;
        if (active?.getAttribute("role") !== "radio") return;
        e.preventDefault();
        setSelected((current) => {
          const idx = OPTION_ORDER.indexOf(current);
          const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
          return OPTION_ORDER[(idx + delta + OPTION_ORDER.length) % OPTION_ORDER.length];
        });
        requestAnimationFrame(() => {
          dialogRef.current?.querySelector<HTMLElement>(`[role="radio"][aria-checked="true"]`)?.focus();
        });
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables().filter((el) => !el.hasAttribute("disabled"));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      previouslyFocused.current?.focus?.();
    };
  }, [onSkip]);

  async function handleProceed() {
    if (proceedingRef.current) return;
    proceedingRef.current = true;
    setProceeding(true);
    try {
      await Promise.resolve(onProceed(selected));
    } finally {
      // Parent typically unmounts this modal; reset only if still mounted.
      proceedingRef.current = false;
      setProceeding(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-[rgba(29,41,57,0.6)] p-3 sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !proceeding) onSkip();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="flex max-h-[85vh] w-full max-w-[min(920px,calc(100vw-48px))] flex-col overflow-hidden rounded-xl bg-white shadow-[0px_8px_8px_-4px_rgba(15,23,41,0.03),0px_20px_24px_-4px_rgba(15,23,41,0.08)] animate-fade-in focus:outline-none"
      >
        <div className="shrink-0 border-b border-[#EAECF0] px-5 pt-5 pb-3.5 sm:px-6 sm:pt-6">
          <div className="flex items-start gap-3 rounded-lg bg-[#ECFDF3] px-3 py-2.5">
            <SuccessCheckIcon />
            <p className="min-w-0 flex-1 text-sm font-semibold leading-5 text-[#027A48] sm:text-[15px] sm:leading-6">
              “{list.name}” saved successfully ({list.records.toLocaleString()} {entity})
            </p>
            <button
              type="button"
              onClick={onSkip}
              disabled={proceeding}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-[#667085] hover:bg-white/70 hover:text-[#1D2939] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008DC3] disabled:opacity-60"
              aria-label="Close"
            >
              <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="mt-3">
            <h2 id={titleId} className="text-sm font-semibold leading-5 text-[#1D2939] sm:text-[15px]">
              What would you like to do next with this list?
            </h2>
            <p id={descId} className="mt-0.5 text-sm leading-5 text-[#667085]">
              Select an option to continue.
            </p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          <div role="radiogroup" aria-labelledby={titleId} id={groupId} className="flex flex-col gap-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {OPTIONS.map((opt) => (
                <OptionCard
                  key={opt.id}
                  id={`${groupId}-${opt.id}`}
                  name={opt.title}
                  selected={selected === opt.id}
                  recommended={opt.recommended}
                  icon={opt.icon}
                  title={opt.title}
                  description={opt.description}
                  support={opt.support}
                  onSelect={() => setSelected(opt.id)}
                />
              ))}
            </div>

            <OptionCard
              id={`${groupId}-alerts`}
              name="Keep this list updated"
              selected={selected === "alerts"}
              icon={<AlertsIcon />}
              eyebrow="New-lead alerts"
              title="Keep this list updated"
              description="Get notified when new records match the search criteria for this list."
              onSelect={() => setSelected("alerts")}
            />
          </div>

          <p className="mt-3 text-xs leading-[18px] text-[#667085]">
            *Features, usage limits, credits, pricing, and export access vary by plan and selected list options.
          </p>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EAECF0] px-5 py-3 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={onSkip}
            disabled={proceeding}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-60 sm:w-auto"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={handleProceed}
            disabled={proceeding}
            className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-[#008DC3] bg-[#008DC3] px-4 text-sm font-medium text-white hover:bg-[#00729F] disabled:opacity-60 sm:w-auto"
          >
            {proceeding ? "Preparing…" : "Proceed"}
          </button>
        </div>
      </div>
    </div>
  );
}
