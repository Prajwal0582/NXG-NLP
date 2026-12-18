import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { SearchIcon, XmarkIcon } from "./AdminParts";

/** How many matches the list shows at once. The rest are reached by typing more. */
const SHOWN = 50;

export interface SearchOption {
  id: string;
  /** Main line; the typed text is highlighted in it. */
  label: string;
  /** Second line, e.g. account and type. */
  meta?: string;
  /** Right side, e.g. a status chip. */
  aside?: ReactNode;
}

/**
 * Search field with a results list that opens over the page (combobox), so nothing below it moves.
 * Results start at `minChars` characters, show at most 50, and say how many matched in all.
 * Arrow keys move, Enter picks, Escape closes.
 */
export default function SearchSelect({
  query,
  onQuery,
  options,
  onPick,
  placeholder,
  label,
  empty,
  minChars = 1,
  disabled = false,
}: {
  query: string;
  onQuery: (q: string) => void;
  /** All matches for the query (not cut down). */
  options: SearchOption[];
  onPick: (id: string) => void;
  placeholder: string;
  label: string;
  empty: string;
  minChars?: number;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  const enough = query.trim().length >= minChars;
  const shown = enough ? options.slice(0, SHOWN) : [];
  const showList = open && !disabled && query.trim().length > 0;

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!showList) return;
    const out = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, [showList]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function pick(o: SearchOption) {
    onPick(o.id);
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!shown.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
    } else if (e.key === "Enter" && showList) {
      e.preventDefault();
      pick(shown[active]);
    }
  }

  return (
    <div ref={box} className="relative w-full">
      <label
        className={`flex h-10 items-center gap-2 rounded-lg border px-4 focus-within:border-g-blue-600 ${
          disabled ? "cursor-not-allowed border-g-gray-200 bg-g-gray-100" : "border-g-gray-300 bg-g-white"
        }`}
      >
        <span className="text-g-gray-400"><SearchIcon /></span>
        <input
          ref={input}
          role="combobox"
          aria-label={label}
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-activedescendant={showList && shown.length ? `${id}-${active}` : undefined}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={placeholder}
          disabled={disabled}
          className="min-w-0 flex-1 bg-transparent text-sm leading-5 text-g-gray-800 outline-none placeholder:text-g-gray-400 disabled:cursor-not-allowed"
        />
        {query && !disabled && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onQuery("");
              input.current?.focus();
            }}
            className="text-g-gray-400 hover:text-g-gray-600"
          >
            <XmarkIcon />
          </button>
        )}
      </label>

      {showList && (
        <div className="absolute inset-x-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-lg border border-g-gray-200 bg-g-white shadow-[0px_12px_16px_-4px_rgba(16,24,40,0.08),0px_4px_6px_-2px_rgba(16,24,40,0.03)]">
          {!enough ? (
            <p className="px-4 py-3 text-sm leading-5 text-g-gray-500">Enter at least {minChars} characters to search.</p>
          ) : shown.length === 0 ? (
            <p className="px-4 py-3 text-sm leading-5 text-g-gray-500">{empty}</p>
          ) : (
            <>
              <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="max-h-[296px] overflow-y-auto py-1">
                {shown.map((o, i) => (
                  <li
                    key={o.id}
                    id={`${id}-${i}`}
                    data-i={i}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(o)}
                    className={`flex cursor-pointer items-center gap-4 px-4 py-2 ${i === active ? "bg-g-gray-50" : ""}`}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm leading-5 text-g-gray-800">
                        <Highlight text={o.label} query={query} />
                      </span>
                      {o.meta && <span className="truncate text-xs leading-[18px] text-g-gray-500">{o.meta}</span>}
                    </span>
                    {o.aside}
                  </li>
                ))}
              </ul>
              <p className="border-t border-g-gray-200 bg-g-gray-50 px-4 py-2 text-xs leading-[18px] text-g-gray-500">
                {options.length > SHOWN
                  ? `Showing ${SHOWN} of ${options.length} matches. Keep typing to narrow the results.`
                  : `${options.length} ${options.length === 1 ? "match" : "matches"}`}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="font-medium">{text.slice(at, at + q.length)}</span>
      {text.slice(at + q.length)}
    </>
  );
}

/** What was picked, in place of the search field. Same 16px padding and radius as the "What next" cards. */
export function SelectedItem({
  title,
  meta,
  error = false,
  onChange,
  changeLabel,
}: {
  title: string;
  meta: string;
  error?: boolean;
  onChange: () => void;
  changeLabel: string;
}) {
  return (
    <div className={`flex items-center gap-4 rounded-lg border px-4 py-3 ${error ? "border-[#ffdad4]" : "border-g-gray-200"}`}>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium leading-5 text-g-gray-800">{title}</span>
        <span className="truncate text-xs leading-[18px] text-g-gray-500">{meta}</span>
      </span>
      <button
        type="button"
        onClick={onChange}
        aria-label={changeLabel}
        className="shrink-0 rounded-md px-2 py-1 text-sm font-medium leading-5 text-g-blue-600 hover:bg-g-blue-50 hover:text-g-blue-700"
      >
        Change
      </button>
    </div>
  );
}
