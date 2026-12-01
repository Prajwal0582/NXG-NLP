import { forwardRef } from "react";

/** AI Mix gradient stroke used on the Smart Search input (Figma "AI search bar", 1417:14569). */
export const AI_INPUT_GRADIENT = "linear-gradient(97deg, #F599ED 0%, #016DEE 30%, #016DEE 70%, #2DFBF9 100%)";

function SendGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4" aria-hidden>
      <path
        d="M14.3 1.7 1.9 6.6c-.5.2-.5.9 0 1.1l4.4 1.9 1.9 4.4c.2.5.9.5 1.1 0l4.9-12.4c.2-.5-.3-.9-.8-.7Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="m6.3 9.6 3.2-3.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function SpinnerGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-4 animate-spin" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.6" />
      <path d="M14 8a6 6 0 00-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

interface SmartSearchInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  placeholder: string;
  /** Smart Search is working: typing is allowed but Send shows a loader and is disabled. */
  busy?: boolean;
  /** Read-only (out of prompts / credits): no typing, no sending. */
  readOnly?: boolean;
  className?: string;
}

/**
 * The Smart Search input bar: 1.5px AI gradient stroke, 12px radius, 51px tall,
 * Send on the right (blue when there is text, grey otherwise, loader while busy).
 */
const SmartSearchInput = forwardRef<HTMLInputElement, SmartSearchInputProps>(function SmartSearchInput(
  { value, onChange, onSend, placeholder, busy = false, readOnly = false, className = "" },
  ref,
) {
  const hasText = value.trim().length > 0;
  const canSend = hasText && !busy && !readOnly;

  return (
    <div
      className={`w-full rounded-xl p-[1.5px] ${className}`}
      style={{ background: AI_INPUT_GRADIENT }}
    >
      <div
        className={`flex h-12 items-center gap-1.5 rounded-[10.5px] px-3 ${
          readOnly ? "bg-g-gray-100" : hasText ? "bg-g-gray-50" : "bg-white"
        }`}
      >
        <input
          ref={ref}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          placeholder={placeholder}
          className={`min-w-0 flex-1 bg-transparent text-[14px] leading-5 outline-none placeholder:text-g-gray-400 ${
            readOnly ? "cursor-not-allowed text-g-gray-400" : "text-g-gray-800"
          }`}
        />
        <button
          type="button"
          onClick={() => canSend && onSend()}
          disabled={!canSend}
          aria-label={busy ? "Smart Search is working" : "Send"}
          className={`flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
            canSend
              ? "border-g-blue-600 bg-g-blue-600 text-white hover:bg-g-blue-700"
              : readOnly
                ? "cursor-not-allowed border-g-gray-300 bg-white text-g-gray-400"
                : "cursor-not-allowed border-g-gray-300 bg-g-gray-300 text-white"
          }`}
        >
          {busy ? <SpinnerGlyph /> : <SendGlyph />}
        </button>
      </div>
    </div>
  );
});

export default SmartSearchInput;
