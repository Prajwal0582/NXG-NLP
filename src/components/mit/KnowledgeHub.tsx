/**
 * Knowledge hub: mock of the in-app resource center (the UserGuiding widget Salesgenie uses), opened from a tab
 * on the right edge of every screen (Pratik, 18 Dec; layout from the UserGuiding resource center screenshot).
 * The real widget is set up in UserGuiding: its articles, updates and modules come from there. Only "Explore services"
 * is part of the MIT proposal; it opens the same services drawer as Saved lists.
 * User-facing copy never says "UserGuiding" (meeting 18 Dec).
 */
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faCalendar } from "@fortawesome/free-regular-svg-icons";
import {
  faArrowUpRightFromSquare,
  faBookOpen,
  faBullhorn,
  faChevronRight,
  faHandshake,
  faHouse,
  faMagnifyingGlass,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import AdditionalServicesDrawer from "../AdditionalServicesDrawer";
import { StatusChip, type Tone } from "../admin/AdminParts";
import { IconTile } from "./MitParts";

type Tab = "home" | "updates" | "articles";

/** Placeholder content: the real items are written in UserGuiding. */
const UPDATES = [
  {
    id: "dec-2026",
    month: "December 2026",
    title: "December 2026 updates: Prompt history and exports that run in the background",
    date: "Dec 02, 2026",
  },
];

const ARTICLES: { id: string; title: string; body: string; tag: string; tone: Tone }[] = [
  {
    id: "smart-search",
    title: "Find leads with Smart Search",
    body: "Describe the businesses or people you're looking for in your own words, then refine the results.",
    tag: "Getting started",
    tone: "blue",
  },
  {
    id: "build-list",
    title: "Build a list you can act on",
    body: "Choose the right filters, save the list and export only the records you need.",
    tag: "Best practices",
    tone: "green",
  },
  {
    id: "direct-mail",
    title: "Reach new customers with direct mail",
    body: "Turn a saved list into a direct mail campaign in a few steps.",
    tag: "Use cases",
    tone: "orange",
  },
];

const TABS: { id: Tab; label: string; icon: IconDefinition }[] = [
  { id: "home", label: "Home", icon: faHouse },
  { id: "updates", label: "Updates", icon: faBullhorn },
  { id: "articles", label: "Articles", icon: faBookOpen },
];

const CARD = "shrink-0 rounded-xl border border-g-gray-200 bg-g-white";

export default function KnowledgeHub({ firstName = "Sarah" }: { firstName?: string }) {
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [query, setQuery] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onDown = (e: MouseEvent) => !panel.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      launcher.current?.focus();
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const hit = (...text: string[]) => !q || text.some((t) => t.toLowerCase().includes(q));
  const showServices = tab === "home" && hit("Explore services", SERVICES_TEXT);
  const updates = tab === "articles" ? [] : UPDATES.filter((u) => hit(u.title));
  const articles = tab === "updates" ? [] : ARTICLES.filter((a) => hit(a.title, a.body, a.tag));
  const empty = !showServices && !updates.length && !articles.length;

  return (
    <>
      {!open && (
        // Text reads bottom to top: rotate-180 flips the box, so rounded-r-lg shows on the left (screen edge stays square).
        // Vertical text: px/py are logical, so py-1.5 sets the 30px width and px-3 the length.
        <button
          ref={launcher}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="fixed top-1/2 right-0 z-[80] -translate-y-1/2 rounded-r-lg bg-g-gray-800 px-3 py-1.5 text-xs font-medium leading-[18px] text-g-white shadow-[0px_12px_16px_-4px_rgba(16,24,40,0.18),0px_4px_6px_-2px_rgba(16,24,40,0.08)] [writing-mode:vertical-rl] rotate-180 hover:bg-g-gray-700"
        >
          Knowledge hub
        </button>
      )}

      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Knowledge hub"
          tabIndex={-1}
          className="fixed top-4 right-4 bottom-4 z-[80] flex w-[400px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-g-gray-200 bg-g-gray-50 shadow-[0px_20px_40px_0px_rgba(10,17,26,0.18)] outline-none animate-fade-in max-sm:right-3 max-sm:left-3 max-sm:w-auto"
        >
          <div className="flex shrink-0 flex-col gap-4 bg-g-gray-800 px-6 pt-6 pb-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1 text-g-white">
                <h2 className="text-xl font-medium leading-[30px]">Hi there, {firstName} 👋</h2>
                <p className="text-base leading-6 text-g-gray-300">Welcome to the Knowledge hub</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-g-white/15 text-g-white hover:bg-g-white/25"
              >
                <FontAwesomeIcon icon={faXmark} className="text-base" />
              </button>
            </div>
            <label className="flex h-12 items-center gap-3 rounded-lg bg-g-white px-4 shadow-[0px_1px_2px_rgba(16,24,40,0.05)]">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="text-base text-g-gray-400" aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the Knowledge hub"
                aria-label="Search the Knowledge hub"
                className="min-w-0 flex-1 bg-transparent text-base leading-6 text-g-gray-800 outline-none placeholder:text-g-gray-500"
              />
            </label>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            {showServices && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setDrawer(true);
                }}
                className={`${CARD} flex items-center gap-3 p-4 text-left transition-colors hover:border-g-blue-600`}
              >
                <IconTile icon={faHandshake} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-base font-medium leading-6 text-g-gray-800">Explore services</span>
                  <span className="text-sm leading-5 text-g-gray-600">{SERVICES_TEXT}</span>
                </span>
                <FontAwesomeIcon icon={faChevronRight} className="text-sm text-g-gray-400" aria-hidden />
              </button>
            )}

            {updates.map((u) => (
              <div key={u.id} className={`${CARD} overflow-hidden`}>
                <div className="flex flex-col gap-1 bg-g-blue-50 px-5 py-6">
                  <span className="text-xs font-medium uppercase leading-[18px] tracking-wide text-g-blue-600">Product updates</span>
                  <span className="text-2xl font-semibold leading-8 text-g-gray-800">{u.month}</span>
                </div>
                <div className="flex items-center gap-3 p-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="text-base font-medium leading-6 text-g-gray-800">{u.title}</p>
                    <p className="flex items-center gap-2 text-sm leading-5 text-g-gray-500">
                      <FontAwesomeIcon icon={faCalendar} aria-hidden />
                      {u.date}
                    </p>
                  </div>
                  <FontAwesomeIcon icon={faChevronRight} className="text-sm text-g-gray-400" aria-hidden />
                </div>
              </div>
            ))}

            {articles.map((a) => (
              <div key={a.id} className={`${CARD} flex items-start gap-3 p-4`}>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="text-base font-medium leading-6 text-g-gray-800">{a.title}</p>
                  <p className="text-sm leading-5 text-g-gray-600">{a.body}</p>
                  <span>
                    <StatusChip tone={a.tone}>{a.tag}</StatusChip>
                  </span>
                </div>
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="mt-1 text-sm text-g-gray-400" aria-hidden />
              </div>
            ))}

            {empty && <p className="px-2 py-8 text-center text-sm leading-5 text-g-gray-500">No results for "{query.trim()}".</p>}
          </div>

          <nav aria-label="Knowledge hub sections" className="flex shrink-0 border-t border-g-gray-200 bg-g-white">
            {TABS.map((t) => {
              const on = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => setTab(t.id)}
                  className={`flex flex-1 flex-col items-center gap-1 border-t-2 py-3 text-xs font-medium leading-[18px] ${
                    on ? "border-g-blue-600 text-g-blue-600" : "border-transparent text-g-gray-500 hover:text-g-gray-700"
                  }`}
                >
                  <FontAwesomeIcon icon={t.icon} className="text-lg" aria-hidden />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {drawer && <AdditionalServicesDrawer source="knowledge_hub" onClose={() => setDrawer(false)} />}
    </>
  );
}

const SERVICES_TEXT = "Managed campaigns, digital advertising, lookalike audiences, and search marketing.";
