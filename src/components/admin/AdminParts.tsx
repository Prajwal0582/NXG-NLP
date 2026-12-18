/**
 * Shared admin UI parts (Genie Material Design). Taken from AdminView (Figma: Internal admin) so every admin page
 * uses the same controls. Sizes and colours: NXG/design-system/src/theme/tokens.ts.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

/* ── Form primitives ─────────────────────────────────────────── */

export function Th({ children, sortable = false }: { children: ReactNode; sortable?: boolean }) {
  return (
    <th className="px-4 text-sm font-medium leading-5 text-g-gray-600">
      <span className="flex items-center gap-2 whitespace-nowrap">
        {children}
        {sortable && <SortIcon />}
      </span>
    </th>
  );
}

export function CheckboxLabel({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-4">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={`flex size-4 shrink-0 items-center justify-center rounded border ${
          checked ? "border-g-blue-600 bg-g-blue-100 text-g-blue-600" : "border-g-gray-300 bg-g-white"
        }`}
      >
        {checked && (
          <svg viewBox="0 0 10 10" fill="none" className="size-2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 5.2l2 2 4-4.4" />
          </svg>
        )}
      </span>
      <span className="text-sm leading-5 text-g-gray-800">{label}</span>
    </label>
  );
}

/** Checkbox visual only (the card around it is the control), same look as CheckboxLabel. md = 20px. */
export function Checkbox({ checked, size }: { checked: boolean; size: "sm" | "md" }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center border ${size === "md" ? "size-5 rounded-md" : "size-4 rounded"} ${
        checked ? "border-g-blue-600 bg-g-blue-100 text-g-blue-600" : "border-g-gray-300 bg-g-white"
      }`}
    >
      {checked && (
        <svg viewBox="0 0 10 10" fill="none" className={size === "md" ? "size-3" : "size-2.5"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 5.2l2 2 4-4.4" />
        </svg>
      )}
    </span>
  );
}

export function Radio({ selected, size }: { selected: boolean; size: "sm" | "md" }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full border ${size === "md" ? "size-5" : "size-4"} ${
        selected ? "border-g-blue-600 bg-g-blue-100" : "border-g-gray-300 bg-g-white"
      }`}
    >
      {selected && <span className={`rounded-full bg-g-blue-600 ${size === "md" ? "size-2" : "size-1.5"}`} />}
    </span>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  disabled = false,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <label
      className={`flex items-center gap-2 rounded-lg border px-4 focus-within:border-g-blue-600 ${
        disabled ? "cursor-not-allowed border-g-gray-200 bg-g-gray-100" : "border-g-gray-300 bg-g-white"
      } ${className}`}
    >
      <span className="text-g-gray-400"><SearchIcon /></span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="min-w-0 flex-1 bg-transparent disabled:cursor-not-allowed text-sm leading-5 text-g-gray-800 outline-none placeholder:text-g-gray-400"
      />
    </label>
  );
}

export function SecondaryButton({ children, icon, onClick }: { children: ReactNode; icon?: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 items-center gap-2 rounded-md border border-g-gray-300 bg-g-white px-3 py-1.5 text-sm font-medium leading-5 text-g-gray-600 transition-colors hover:bg-g-gray-50"
    >
      {icon}
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled = false,
  small = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`shrink-0 border border-g-blue-600 bg-g-blue-600 text-sm font-medium leading-5 text-g-white transition-colors hover:bg-g-blue-700 disabled:cursor-not-allowed disabled:opacity-50 ${
        small ? "rounded-md px-3 py-1.5" : "rounded-lg px-4 py-2.5"
      }`}
    >
      {children}
    </button>
  );
}

/* ── Select ──────────────────────────────────────────────────── */

/** Select field and menu. `lg` 48px (Accounts filters), `md` 40px. */
export function Dropdown({
  value,
  options,
  onChange,
  placeholder,
  label,
  size = "md",
  up = false,
  disabled = false,
  className = "",
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
  /** Accessible name when there is no visible label. */
  label: string;
  size?: "md" | "lg";
  /** Open above the field (pagination). */
  up?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={`${label}: ${value || placeholder || ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-4 text-sm leading-5 tracking-[0.14px] disabled:cursor-not-allowed disabled:border-g-gray-200 disabled:bg-g-gray-100 disabled:text-g-gray-400 ${
          size === "lg" ? "h-12" : "h-10"
        } ${open ? "border-g-blue-600" : "border-g-gray-300"} bg-g-white ${value ? "text-g-gray-800" : "text-g-gray-500"}`}
      >
        <span className="truncate">{value || placeholder}</span>
        <svg viewBox="0 0 16 16" className={`size-4 shrink-0 text-g-gray-600 ${open ? "rotate-180" : ""}`} {...iconProps}>
          <path d="M3.5 6l4.5 4.5L12.5 6" />
        </svg>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className={`absolute left-0 z-30 w-full overflow-hidden rounded-lg border border-g-gray-200 bg-g-white shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.1),0px_2px_4px_-2px_rgba(16,24,40,0.06)] ${
            up ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          {options.map((o) => (
            <li key={o} role="option" aria-selected={o === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(o);
                  setOpen(false);
                }}
                className={`w-full px-4 text-left text-sm leading-5 tracking-[0.14px] text-g-gray-800 ${size === "lg" ? "py-3.5" : "py-2.5"} ${
                  o === value ? "bg-g-blue-50" : "hover:bg-g-gray-50"
                }`}
              >
                {o}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Status and messages ─────────────────────────────────────── */

export type Tone = "gray" | "blue" | "green" | "orange" | "red";

const CHIP_TONE: Record<Tone, string> = {
  gray: "bg-g-gray-100 text-g-gray-600",
  blue: "bg-g-blue-50 text-g-blue-600",
  green: "bg-[#f2f9f7] text-g-green-600",
  orange: "bg-[#fff6f2] text-g-orange-600",
  red: "bg-[#fff6f4] text-[#b52519]",
};

/** Genie Chip, Pill. `md` 28px in tables, `lg` 32px on the Accounts list. */
export function StatusChip({ tone, size = "md", children }: { tone: Tone; size?: "md" | "lg"; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-2xl text-xs font-medium leading-[18px] ${
        size === "lg" ? "h-8 px-4" : "h-7 px-2"
      } ${CHIP_TONE[tone]}`}
    >
      {children}
    </span>
  );
}

const ALERT_TONE: Record<"blue" | "green" | "orange" | "red", { box: string; icon: string }> = {
  blue: { box: "border-g-blue-200 bg-g-blue-50", icon: "text-g-blue-600" },
  green: { box: "border-[#cde9e0] bg-[#f2f9f7]", icon: "text-g-green-600" },
  orange: { box: "border-g-orange-200 bg-[#fff6f2]", icon: "text-g-orange-600" },
  red: { box: "border-[#ffdad4] bg-[#fff6f4]", icon: "text-[#b52519]" },
};

/** Genie "Inline Alert" (Close Icon=No): 16px padding, radius 8, colour/50 fill, colour/200 border. */
export function InlineAlert({ tone, children }: { tone: "blue" | "green" | "orange" | "red"; children: ReactNode }) {
  const t = ALERT_TONE[tone];
  return (
    <div role={tone === "red" ? "alert" : undefined} className={`flex items-start gap-2 rounded-lg border p-4 ${t.box}`}>
      <span className={`mt-0.5 ${t.icon}`}>
        <svg viewBox="0 0 16 16" className="size-4" {...iconProps} strokeWidth={1.4}>
          {tone === "green" ? (
            <>
              <circle cx="8" cy="8" r="6.25" />
              <path d="M5.4 8.2l1.8 1.8 3.5-3.8" />
            </>
          ) : tone === "orange" ? (
            <>
              <path d="M7 2.6L1.7 11.8a1.1 1.1 0 001 1.7h10.6a1.1 1.1 0 001-1.7L9 2.6a1.15 1.15 0 00-2 0z" />
              <path d="M8 6.2v3M8 11.4h.01" />
            </>
          ) : (
            <>
              <circle cx="8" cy="8" r="6.25" />
              {tone === "red" ? <path d="M8 4.9v3.6M8 11h.01" /> : <path d="M8 7.5V11M8 5.1h.01" />}
            </>
          )}
        </svg>
      </span>
      <p className="min-w-0 flex-1 text-sm leading-5 tracking-[0.14px] text-g-gray-800">{children}</p>
    </div>
  );
}

/* ── Page pieces ─────────────────────────────────────────────── */

/** Tabs as on Credits and Saved lists: label with a short 32px underline. */
export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: { id: T; label: string }[]; active: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="flex items-center gap-4">
      {tabs.map((t) => {
        const isActive = t.id === active;
        return (
          <button key={t.id} type="button" role="tab" aria-selected={isActive} onClick={() => onChange(t.id)} className="flex flex-col items-start gap-1">
            <span className={`text-base font-medium leading-6 ${isActive ? "text-[#05587c]" : "text-g-gray-400 hover:text-g-gray-600"}`}>{t.label}</span>
            <span className={`h-0.5 w-8 rounded-sm bg-[#05587c] shadow-[0px_3px_8px_0px_rgba(5,88,124,0.3)] ${isActive ? "" : "opacity-0"}`} />
          </button>
        );
      })}
    </div>
  );
}

/** Rows per page, range and page controls. */
export function TablePagination({
  total,
  page,
  perPage,
  onPage,
  onPerPage,
  className = "",
}: {
  total: number;
  page: number;
  perPage: number;
  onPage: (p: number) => void;
  onPerPage: (n: number) => void;
  className?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  const step = (label: string, to: number, disabled: boolean, icon: ReactNode) => (
    <button type="button" aria-label={label} disabled={disabled} onClick={() => onPage(to)} className="text-g-gray-600 disabled:text-g-gray-400">
      {icon}
    </button>
  );
  return (
    <div className={`flex items-center justify-between gap-4 text-sm leading-5 text-g-gray-600 ${className}`}>
      <div className="flex items-center gap-4">
        <span>Rows per page</span>
        <Dropdown
          label="Rows per page"
          value={`${perPage} Rows`}
          options={["10 Rows", "30 Rows", "50 Rows"]}
          onChange={(v) => onPerPage(parseInt(v, 10))}
          up
          className="w-[128px]"
        />
        <span>{total === 0 ? "0 of 0" : `${from} - ${to} of ${total.toLocaleString()}`}</span>
      </div>
      <div className="flex items-center gap-4">
        {step("First page", 1, page === 1, <AnglesIcon dir="left" />)}
        {step("Previous page", page - 1, page === 1, <AngleIcon dir="left" />)}
        <span className="flex h-10 items-center rounded-lg border border-g-gray-300 bg-g-white px-4 text-g-gray-800">{page}</span>
        <span>of {pages.toLocaleString()} page(s)</span>
        {step("Next page", page + 1, page === pages, <AngleIcon dir="right" />)}
        {step("Last page", pages, page === pages, <AnglesIcon dir="right" />)}
      </div>
    </div>
  );
}

/** Prototype-only panel, bottom right above the Scenarios button (same as AdminView's "Prototype option"). */
export function PrototypePanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="fixed bottom-20 right-5 z-40 rounded-lg border border-g-gray-200 bg-g-white p-3 shadow-[0px_4px_8px_-2px_rgba(16,24,40,0.1),0px_2px_4px_-2px_rgba(16,24,40,0.06)]">
      <p className="mb-2 text-xs font-medium leading-[18px] text-g-gray-500">{title}</p>
      {children}
    </div>
  );
}

/* ── Icons ───────────────────────────────────────────────────── */

const iconProps = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function ArrowLeftIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" {...iconProps}>
      <path d="M16.5 10h-13M8.5 5l-5 5 5 5" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <circle cx="7" cy="7" r="4.75" />
      <path d="M13.5 13.5l-3-3" />
    </svg>
  );
}

export function BoltIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8l1-5.5z" />
    </svg>
  );
}

export function UsersIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <circle cx="8" cy="5.5" r="2.25" />
      <path d="M4 13.5a4 4 0 018 0" />
      <circle cx="3.25" cy="6.5" r="1.5" />
      <circle cx="12.75" cy="6.5" r="1.5" />
      <path d="M1 12.5a2.5 2.5 0 013-2.4M15 12.5a2.5 2.5 0 00-3-2.4" />
    </svg>
  );
}

export function CommentDotsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <path d="M8 2.5c3.3 0 6 2.1 6 4.75S11.3 12 8 12c-.7 0-1.4-.1-2-.3L3 13l.8-2.3C2.7 9.8 2 8.6 2 7.25 2 4.6 4.7 2.5 8 2.5z" />
      <path d="M5.5 7.25h.01M8 7.25h.01M10.5 7.25h.01" strokeWidth={2} />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

export function MinusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <path d="M3 8h10" />
    </svg>
  );
}

export function XmarkIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" {...iconProps}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function SortIcon() {
  return (
    <svg viewBox="0 0 10 14" className="h-3.5 w-2.5 text-g-gray-400" fill="currentColor">
      <path d="M5 1l4 4.5H1L5 1zM5 13L1 8.5h8L5 13z" />
    </svg>
  );
}

export function CaretDownIcon() {
  return (
    <svg viewBox="0 0 10 6" className="h-1.5 w-2.5 text-g-gray-400" fill="currentColor">
      <path d="M0 0h10L5 6z" />
    </svg>
  );
}

export function AngleIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 20 20" className="size-5" {...iconProps}>
      <path d={dir === "left" ? "M12 5l-5 5 5 5" : "M8 5l5 5-5 5"} />
    </svg>
  );
}

export function AnglesIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 20 20" className="size-5" {...iconProps}>
      <path d={dir === "left" ? "M10 5l-5 5 5 5M15 5l-5 5 5 5" : "M5 5l5 5-5 5M10 5l5 5-5 5"} />
    </svg>
  );
}
