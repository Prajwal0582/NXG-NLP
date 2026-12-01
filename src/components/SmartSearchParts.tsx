import { useEffect, useRef, useState, type ReactNode } from "react";
import AiIcon from "./AiIcon";
import dotActive from "../assets/step-dot-active.svg";
import dotPending from "../assets/step-dot-pending.svg";
import dotLoading from "../assets/step-dot-loading.svg";
import iconLines from "../assets/icon-lines.svg";
import executingDots from "../assets/executing-dots.svg";

export type StepStatus = "waiting" | "active" | "done";
export type LoadingOption = "a" | "b";

const STEP_LABELS = ["Reviewing available data", "Identifying qualified matches", "Building insights"];
const SKELETON_WIDTHS: [number, number][] = [
  [160, 360],
  [190, 310],
  [120, 320],
];

/** "Smart Search" label with the AI sparkle (greyed when frozen). */
export function SmartSearchLabel({ frozen = false }: { frozen?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <AiIcon className={frozen ? "opacity-40 grayscale" : ""} />
      <span className={`text-[14px] font-semibold leading-5 ${frozen ? "text-g-gray-400" : "text-g-gray-800"}`}>Smart Search</span>
    </div>
  );
}

function ExecutingQuery() {
  return (
    <div className="flex pl-[22px]">
      <div className="flex items-center gap-2 rounded-lg border border-[#e4e7ec] bg-g-gray-50 px-3 py-2">
        <img src={iconLines} alt="" width={16} height={16} className="size-4" />
        <span className="text-[14px] font-normal leading-5 text-g-gray-600">Executing Query</span>
        <img src={executingDots} alt="" width={20} height={4} className="h-1 w-5 animate-pulse" />
      </div>
    </div>
  );
}

/**
 * Figma "Processing / Smart Search" (1417:14722).
 * - loading "a": all steps pending as skeletons (06 · 01 Option A)
 * - loading "b": skeletons with step 1 active (06 · 01 Option B)
 * - otherwise Running (live steps) or Frozen (out of prompts/credits)
 */
export function ProcessingBlock({
  stepStatuses,
  descs,
  frozen = false,
  loading = null,
  children,
}: {
  stepStatuses: StepStatus[];
  descs: string[];
  frozen?: boolean;
  loading?: LoadingOption | null;
  /** Rendered under the steps (timeout banners). */
  children?: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-4 animate-fade-in">
      <SmartSearchLabel frozen={frozen} />
      <div className="flex w-full flex-col">
        {STEP_LABELS.map((label, i) => {
          const isLast = i === STEP_LABELS.length - 1;
          const status = stepStatuses[i];
          const skeleton = loading !== null;
          const lit = !frozen && (skeleton ? loading === "b" && i === 0 : status !== "waiting");
          const dot = skeleton ? (lit ? dotActive : dotLoading) : lit ? dotActive : dotPending;
          const line = skeleton
            ? lit
              ? "bg-gradient-to-b from-[#016dee] via-[#016dee] via-[68%] to-white"
              : "bg-g-gray-100"
            : !frozen && status === "done"
              ? "bg-gradient-to-b from-[#016dee] via-[#016dee] via-[68%] to-white"
              : "bg-gradient-to-b from-[#98a2b3] via-[#98a2b3] via-[68%] to-white";
          const titleColor = frozen
            ? "text-g-gray-400"
            : status === "done"
              ? "text-[#101828]"
              : status === "active"
                ? "text-[#016dee]"
                : "text-g-gray-400";
          const descColor = frozen || status === "waiting" ? "text-[#c0c7d0]" : "text-g-gray-500";
          return (
            <div key={label} className="flex w-full items-start gap-4">
              <div className="flex flex-col items-center gap-1 self-stretch pt-[3px]">
                <img src={dot} alt="" width={13} height={13} className="size-[13px] shrink-0" />
                {!isLast && <div className={`w-px min-h-px flex-1 ${line}`} />}
              </div>
              {skeleton ? (
                <div className={`flex flex-1 flex-col gap-2 pt-0.5 ${isLast ? "" : "pb-4"}`}>
                  <div className="h-4 rounded-3xl bg-g-gray-200" style={{ width: SKELETON_WIDTHS[i][0] }} />
                  <div className="h-4 rounded-3xl bg-g-gray-200" style={{ width: SKELETON_WIDTHS[i][1] }} />
                </div>
              ) : (
                <div className={`flex flex-1 flex-col gap-0.5 ${isLast ? "" : "pb-4"}`}>
                  <p className={`text-[14px] font-medium leading-5 transition-colors duration-300 ${titleColor}`}>{label}</p>
                  <p className={`text-[13px] font-normal leading-[18px] transition-colors duration-300 ${descColor}`}>{descs[i] ?? ""}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!frozen && <ExecutingQuery />}
      {children}
    </div>
  );
}

function InfoCircle({ className = "text-white" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={`size-3.5 shrink-0 ${className}`} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 7.25v3.75" />
      <circle cx="8" cy="5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Genie dark Inline Alert used above the Smart Search input (3.6, 3.7, 4.3, 4.4). */
export function InlineAlert({
  title,
  desc,
  actions,
  onClose,
}: {
  title: string;
  desc?: string;
  actions?: ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className="relative flex w-full flex-col items-stretch gap-3 rounded-lg border border-g-gray-500 bg-g-gray-700 p-4 sm:flex-row sm:items-center sm:gap-1">
      <div className={`flex min-w-0 flex-1 flex-col gap-1 ${onClose ? "pr-8 sm:pr-0" : ""}`}>
        <div className="flex items-start gap-2">
          <span className="pt-0.5">
            <InfoCircle />
          </span>
          <p className="text-[12px] font-medium leading-[18px] text-white">{title}</p>
        </div>
        {desc && <p className="text-[12px] font-normal leading-[18px] text-g-gray-300">{desc}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="absolute right-3 top-3 flex size-6 items-center justify-center text-white/80 hover:text-white sm:static sm:ml-2">
          <svg viewBox="0 0 14 14" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M3 3l8 8M11 3l-8 8" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function AlertButton({ children, onClick, primary = false }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-md border px-3 py-1.5 text-[14px] font-normal leading-5 transition-colors ${
        primary
          ? "border-g-blue-600 bg-g-blue-600 text-white hover:bg-g-blue-700"
          : "border-g-gray-300 bg-white text-g-gray-600 hover:bg-g-gray-50"
      }`}
    >
      {children}
    </button>
  );
}

/** Line under the input: the disclaimer, or the busy hint while Smart Search is working. */
export function InputFootnote({ busyHint = false }: { busyHint?: boolean }) {
  return busyHint ? (
    <p className="flex items-center justify-center gap-1.5 text-center text-[12px] leading-[18px] text-g-gray-500">
      <InfoCircle className="text-g-gray-500" />
      You can send this once Smart Search finishes.
    </p>
  ) : (
    <p className="text-center text-[12px] leading-[18px] text-g-gray-400">
      Smart Search can make mistakes. Review your criteria before opening your list.
    </p>
  );
}

function PenIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" aria-hidden>
      <path d="M11.2 2.3a1.5 1.5 0 012.1 0l.4.4a1.5 1.5 0 010 2.1L5.6 12.9l-3.1.7.7-3.1 8-8.2z" />
      <path d="m10 3.6 2.4 2.4" />
    </svg>
  );
}

/** Rename modal (Figma 05 · 02, Dialog variants · Type=Input). */
export function RenameConversationModal({
  initialName,
  onSave,
  onCancel,
}: {
  initialName: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const save = () => name.trim() && onSave(name.trim());
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(29,41,57,0.6)] animate-fade-in">
      <div className="flex w-[min(508px,calc(100vw-32px))] flex-col gap-8 rounded-lg bg-white p-6 sm:p-10 shadow-[0px_1px_1.5px_rgba(71,84,103,0.04),0px_5px_2.5px_rgba(71,84,103,0.03),0px_11px_3.5px_rgba(71,84,103,0.02),0px_19px_4px_rgba(71,84,103,0.01)]">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex size-11 items-center justify-center rounded-3xl bg-g-blue-50 text-g-blue-600">
            <PenIcon className="size-6" />
          </span>
          <h2 className="text-[20px] font-medium leading-[30px] tracking-[0.2px] text-g-gray-800">Rename conversation</h2>
          <p className="text-[16px] font-normal leading-6 tracking-[0.16px] text-g-gray-600">
            Give this conversation a name you’ll recognise later.
          </p>
        </div>
        <input
          ref={ref}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") onCancel();
          }}
          className="h-14 w-full rounded-lg border border-g-gray-300 bg-white px-3.5 text-[16px] leading-6 text-g-gray-800 outline-none focus:border-g-blue-600"
        />
        <div className="flex gap-3 sm:gap-8">
          <button
            type="button"
            onClick={save}
            disabled={!name.trim()}
            className="flex-1 rounded-lg border border-g-blue-600 bg-g-blue-600 px-5 py-3.5 text-[18px] font-medium leading-7 text-white hover:bg-g-blue-700 disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-g-gray-300 bg-white px-5 py-3.5 text-[18px] font-medium leading-7 text-g-gray-600 hover:bg-g-gray-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/** Smart Search page header (Figma 05): back, title, conversation name + pen, New search, History. */
export function ConversationHeader({
  name,
  onBack,
  onRename,
  onNewSearch,
  onHistory,
}: {
  name: string;
  onBack: () => void;
  onRename: () => void;
  onNewSearch: () => void;
  onHistory: () => void;
}) {
  return (
    <div className="flex w-full items-start gap-2 border-b border-g-gray-200 bg-white pb-4">
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        <button type="button" onClick={onBack} aria-label="Back" className="mt-[5px] flex size-5 shrink-0 items-center justify-center self-start text-g-gray-600 hover:text-g-gray-800">
          <svg viewBox="0 0 20 20" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16.5 10h-13M8.5 4.5 3 10l5.5 5.5" />
          </svg>
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-[20px] font-medium leading-[30px] text-g-gray-800">Smart Search</h1>
          <button type="button" onClick={onRename} className="group relative w-fit max-w-full text-left">
            {/* Pen stays 8px after the last word when the name wraps (Figma 05 rules) */}
            <span className="text-[16px] font-normal leading-6 text-g-gray-500">
              {name}
              <span className="ml-2 inline-block align-[-2px] text-g-gray-500 group-hover:text-g-gray-700">
                <PenIcon />
              </span>
            </span>
            {/* Tooltip (Figma 05 · 01): appears on hover */}
            <span className="pointer-events-none absolute left-full top-1/2 z-20 ml-2 hidden -translate-y-1/2 items-center group-hover:flex">
              <span className="size-0 border-y-[6px] border-r-[6px] border-y-transparent border-r-g-gray-800" />
              <span className="rounded-lg bg-g-gray-800 px-3 py-2 text-[12px] font-medium leading-[18px] text-white">Rename</span>
            </span>
          </button>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onNewSearch}
          className="flex items-center gap-2 rounded-lg border border-g-gray-300 bg-white px-4 py-2.5 text-[14px] font-normal leading-5 text-g-gray-600 hover:bg-g-gray-50 max-sm:p-2"
        >
          <svg viewBox="0 0 20 20" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M10 4v12M4 10h12" />
          </svg>
          <span className="max-sm:sr-only">New search</span>
        </button>
        <button
          type="button"
          onClick={onHistory}
          className="flex items-center gap-2 rounded-lg border border-g-gray-300 bg-white px-4 py-2.5 text-[14px] font-normal leading-5 text-g-gray-600 hover:bg-g-gray-50 max-sm:p-2"
        >
          <svg viewBox="0 0 20 20" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <circle cx="10" cy="10" r="7.5" />
            <path d="M10 6v4l2.75 1.75" />
          </svg>
          <span className="max-sm:sr-only">History</span>
        </button>
      </div>
    </div>
  );
}

function Bar({ w, h = 16, className = "" }: { w: number | string; h?: number; className?: string }) {
  return <div className={`rounded-3xl bg-g-gray-200 ${className}`} style={{ width: w, height: h }} />;
}

/** 06 · 03 Returning · results loading: full-page skeleton (header, counter and input stay real). */
export function ReturningSkeleton() {
  return (
    <div className="flex w-full flex-col gap-8 animate-pulse" aria-label="Loading conversation">
      <div className="flex justify-end">
        <Bar w={360} h={40} className="rounded-2xl" />
      </div>
      <div className="flex flex-col gap-3">
        <SmartSearchLabel />
        <Bar w={120} h={20} />
        <Bar w="60%" />
        <Bar w="92%" />
        <Bar w="88%" />
        <Bar w="94%" />
        <Bar w="70%" />
      </div>
      {[0, 1].map((k) => (
        <div key={k} className="flex flex-col gap-3 rounded-xl border border-g-gray-200 p-5">
          <Bar w={260} />
          {[90, 70, 55, 40, 32, 26, 20].map((w, i) => (
            <div key={i} className="flex items-center gap-3">
              <Bar w={140} h={12} />
              <Bar w={`${w}%`} h={12} />
            </div>
          ))}
        </div>
      ))}
      <div className="flex flex-col gap-3 rounded-xl border border-g-gray-200 p-5">
        <Bar w={220} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="grid grid-cols-3 gap-6">
            <Bar w="80%" h={12} />
            <Bar w="70%" h={12} />
            <Bar w="60%" h={12} />
          </div>
        ))}
      </div>
    </div>
  );
}
