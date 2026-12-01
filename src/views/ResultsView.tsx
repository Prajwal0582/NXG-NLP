import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import LeadTable from "../components/LeadTable";
import type { UserScenario } from "../types";
import {
  resolveScenario,
  resolveRefinement,
  applyRefinement,
  pageCount,
  type SearchScenario,
  type BarRow,
  type DonutSeg,
  type ScenarioLead,
  type InsightBlock,
} from "../data/searchScenarios";
import illustrationAccuracyOrange from "../assets/illustration_accuracy_orange.png";
import SmartSearchInput from "../components/SmartSearchInput";
import { useIsMobile } from "../hooks/useMedia";
import {
  ProcessingBlock,
  SmartSearchLabel,
  InlineAlert,
  AlertButton,
  InputFootnote,
  ConversationHeader,
  RenameConversationModal,
  ReturningSkeleton,
  type StepStatus,
  type LoadingOption,
} from "../components/SmartSearchParts";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Turn {
  id: number;
  prompt: string;
  stepStatuses: StepStatus[];
  isComplete: boolean;
  // Out of prompts: the processing block is shown greyed and stuck — no data is
  // ever generated (it never completes).
  frozen: boolean;
  invalid?: boolean;
  /** Snapshot of result payload when this turn completed (initial or refined). */
  resultSnapshot?: TurnResultPayload;
  /** Appended once when this turn consumed the final free freemium prompt. */
  showFreePromptsExhausted?: boolean;
  slowResponse?: boolean;
  timeoutPhase?: "soft" | "escalated" | "error";
  timedOut?: boolean;
  /** First moment after Send: skeleton steps (06 · Loading option A or B). */
  loading?: boolean;
}

interface TurnResultPayload {
  title: string;
  totalMatches: number;
  summaryIntro: string;
  insights: InsightBlock[];
  recommendation: string;
  thoughtProcess: string[];
  sources: string[];
  bizTypeBars: BarRow[];
  geoBars: BarRow[];
  donutSegments: DonutSeg[];
  leads: ScenarioLead[];
  followUpChips: string[];
  refineGuidance: string;
  pageSize: number;
  insightLine?: string;
  subtext?: string;
  isRefined: boolean;
  chartType?: "biz" | "geo" | "donut";
}

interface ResultsViewProps {
  scenario: UserScenario;
  prompt: string;
  promptsRemaining: number;
  freePromptsTotal: number;
  creditsRemaining: number;
  reservedCredits: number;
  showCreditCoach: boolean;
  onDismissCreditCoach: () => void;
  onBack: () => void;
  onManualSearch: () => void;
  onNewChat: () => void;
  onHistory: () => void;
  onPurchaseList: (resultCount: number) => void;
  onBuyCredits: () => void;
  onPlans: () => void;
  onSave: () => void;
  onFeedback: (positive: boolean) => void;
  onFollowUp: (p: string) => void;
  skipAnimation?: boolean;
  /** Landing/first submit that just consumed the final free prompt. */
  freePromptsJustExhausted?: boolean;
  /** Design option for the first-prompt loading state (06 · 01 / 02). */
  loadingOption?: LoadingOption;
  /** The conversation is on screen (it stays mounted while the user visits other pages). */
  active?: boolean;
}

// ─── Processing steps ────────────────────────────────────────────────────────

/** Time the skeleton (loading option A/B) shows before the steps start. */
const LOADING_MS = 1200;

// ─── Icon components ──────────────────────────────────────────────────────────

function SparkleIcon({ size = "size-4" }: { size?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={`shrink-0 ${size}`}>
      <path d="M8 1.5C8 1.5 9.2 5.2 11.5 6.5C13.8 7.8 14.5 8 14.5 8C14.5 8 13.8 8.2 11.5 9.5C9.2 10.8 8 14.5 8 14.5C8 14.5 6.8 10.8 4.5 9.5C2.2 8.2 1.5 8 1.5 8C1.5 8 2.2 7.8 4.5 6.5C6.8 5.2 8 1.5 8 1.5Z" fill="url(#sg-sparkle)" />
      <defs>
        <linearGradient id="sg-sparkle" x1="1.5" y1="1.5" x2="14.5" y2="14.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8b5cf6" />
          <stop offset="0.5" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
    </svg>
  );
}


function LightningIcon({ className = "size-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 14" fill="none" className={`shrink-0 ${className}`}>
      <path d="M7 1L1 8h5l-1 5 6-7H6L7 1Z" fill="#016dee" />
    </svg>
  );
}

function SendIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-4" stroke={active ? "#016dee" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

// ─── Chart components ─────────────────────────────────────────────────────────

// ── Horizontal bar chart (light theme, gradient + hover tooltip) ─────────────


// Deep-navy → teal → emerald gradient reserved for the top-ranked bars.
const BAR_GRADIENT = "linear-gradient(90deg, #0a3355 0%, #0d6a72 55%, #14b88a 100%)";

// Nice, rounded x-axis scale + evenly spaced ticks.
function niceAxis(max: number) {
  const target = 6;
  const raw = max / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
  const axisMax = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= axisMax + 1e-6; v += step) ticks.push(v);
  return { axisMax, ticks };
}

function fmtTick(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

const VALUE_W = 52;   // fixed right-hand value column
const GAP_X = 12;     // grid column gap (matches gap-x-3)

function DenseBarChart({
  title, rows, unit, xTitle, yTitle, source, labelWidth = 148, highlightCount = 3,
}: {
  title: string;
  rows: BarRow[];
  unit: string;         // e.g. "Businesses" → "Number of Businesses"
  xTitle: string;
  yTitle: string;
  source: string;
  labelWidth?: number;
  highlightCount?: number;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const showGrid = true;
  // Mobile: narrower label column (labels truncate) and no y-axis title (read-me, responsive rules).
  const isMobile = useIsMobile();
  if (isMobile) labelWidth = Math.min(labelWidth, 92);

  const displayRows = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(...rows.map(r => r.value));
  const { axisMax, ticks } = niceAxis(max);
  const rowH = rows.length > 8 ? 22 : 26;

  // Overlay/tick alignment insets (plot column between label and value columns).
  const insetStyle = { left: labelWidth + GAP_X, right: VALUE_W + GAP_X } as const;

  return (
    <div className="bg-white border border-[#eaecf0] rounded-xl p-4 sm:p-5 shadow-sm">
      {/* Title only — no per-chart action icons (Figma read-me, global rules) */}
      <div className="mb-5">
        <h4 className="text-sm font-semibold text-[#1d2939]">{title}</h4>
      </div>

      {/* Plot area with rotated y-axis title */}
      <div className="flex">
        {!isMobile && (
          <div className="flex items-center justify-center shrink-0 pr-1.5">
            <span className="text-[11px] font-semibold text-[#667085] [writing-mode:vertical-rl] rotate-180">{yTitle}</span>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="relative grid items-center gap-x-3" style={{ gridTemplateColumns: `${labelWidth}px 1fr ${VALUE_W}px` }}>
            {/* Vertical gridlines over the plot column */}
            {showGrid && (
              <div className="pointer-events-none absolute inset-y-0" style={insetStyle}>
                {ticks.map(t => (
                  <div key={t} className="absolute top-0 bottom-0 w-px bg-[#eef0f3]" style={{ left: `${(t / axisMax) * 100}%` }} />
                ))}
              </div>
            )}

            {displayRows.map((r, i) => {
              const highlighted = i < highlightCount;
              const widthPct = (r.value / axisMax) * 100;
              const isHover = hovered === i;
              return (
                <div key={r.label} className="contents">
                  {/* Category label */}
                  <div className="relative z-10 text-[13px] text-[#344054] truncate" style={{ lineHeight: `${rowH}px` }}>
                    {r.label}
                  </div>

                  {/* Bar track */}
                  <div
                    className="relative z-10 cursor-pointer"
                    style={{ height: rowH }}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 left-0 rounded-[3px] transition-all duration-150 ${isHover ? "ring-2 ring-[#0d6a72]/40 brightness-110" : ""}`}
                      style={{
                        width: `${widthPct}%`,
                        minWidth: 6,
                        height: rowH - 8,
                        ...(highlighted
                          ? { backgroundImage: BAR_GRADIENT, backgroundSize: `${(axisMax / r.value) * 100}% 100%`, backgroundRepeat: "no-repeat" }
                          : { backgroundColor: isHover ? "#e2e8f0" : "#eef0f3" }),
                      }}
                    />

                    {/* Hover tooltip */}
                    {isHover && (
                      <div className="absolute left-2 -top-1 -translate-y-full z-20 pointer-events-none animate-fade-in">
                        <div className="bg-[#1d2939] rounded-lg shadow-xl px-3.5 py-2.5 whitespace-nowrap">
                          <p className="text-[13px] font-semibold text-white mb-0.5">{r.label}</p>
                          <div className="flex items-center gap-6">
                            <span className="text-xs text-[#98a2b3]">Number of {unit}:</span>
                            <span className="text-xs font-semibold text-white ml-auto">{r.value.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Value */}
                  <div className="relative z-10 text-[13px] text-[#475467] text-right tabular-nums" style={{ lineHeight: `${rowH}px` }}>
                    {r.value.toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-axis tick numbers */}
          <div className="relative h-4 mt-1.5" style={insetStyle}>
            {ticks.map(t => (
              <span key={t} className="absolute top-0 -translate-x-1/2 text-[10px] text-[#98a2b3] whitespace-nowrap" style={{ left: `${(t / axisMax) * 100}%` }}>
                {fmtTick(t)}
              </span>
            ))}
          </div>

          {/* X-axis title */}
          <div className="relative mt-1.5" style={insetStyle}>
            <p className="text-center text-[11px] font-semibold text-[#667085]">{xTitle}</p>
          </div>
        </div>
      </div>

      {/* Source footer */}
      <div className="flex justify-end mt-3 pt-3 border-t border-[#f2f4f7]">
        <p className="text-xs text-[#98a2b3] flex items-center gap-1.5">
          Source:
          <span className="inline-flex items-center gap-1 text-[#475467]">
            <svg viewBox="0 0 12 12" fill="none" className="size-3" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="2" width="10" height="8" rx="1" /><path d="M3 5h6M3 7h4" strokeLinecap="round" /></svg>
            {source}
          </span>
        </p>
      </div>
    </div>
  );
}

function BizTypeChart({ rows, compact = false, title = "Top business types among qualified matches" }: { rows: BarRow[]; compact?: boolean; title?: string }) {
  const display = compact ? rows.slice(0, 6) : rows;
  return (
    <DenseBarChart
      title={title}
      rows={display}
      unit="Businesses"
      xTitle="Number of Businesses"
      yTitle="Business type"
      source={title}
      labelWidth={148}
    />
  );
}

function GeoChart({ rows, compact = false, title = "Top cities among qualified matches" }: { rows: BarRow[]; compact?: boolean; title?: string }) {
  const display = compact ? rows.slice(0, 6) : rows;
  return (
    <DenseBarChart
      title={title}
      rows={display}
      unit="Matches"
      xTitle="Number of Matches"
      yTitle="City"
      source={title}
      labelWidth={112}
    />
  );
}

function buildConic(segs: DonutSeg[]) {
  let pos = 0;
  return segs.map(s => { const start = pos; pos += s.pct; return `${s.color} ${start}% ${pos}%`; }).join(", ");
}

function DonutChart({ segments, centerLabel, title = "Employee-size mix" }: { segments: DonutSeg[]; centerLabel: string; title?: string }) {
  return (
    <div className="bg-white border border-[#eaecf0] rounded-xl p-4 sm:p-5 shadow-sm">
      <p className="text-xs font-semibold text-[#475467] uppercase tracking-wide mb-4">{title}</p>
      <div className="flex items-center gap-8">
        <div className="relative size-24 shrink-0">
          <div className="size-24 rounded-full" style={{ background: `conic-gradient(${buildConic(segments)})` }} />
          <div className="absolute inset-[18px] rounded-full bg-white flex items-center justify-center">
            <span className="text-[10px] font-semibold text-[#344054] text-center leading-tight px-1">{centerLabel}</span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {segments.map(s => (
            <div key={s.label} className="flex items-center gap-2">
              <div className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span className="text-xs text-[#475467]">{s.label}</span>
              <span className="text-xs font-medium text-[#344054] ml-auto pl-4">{s.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── User bubble ──────────────────────────────────────────────────────────────

function UserBubble({ prompt }: { prompt: string }) {
  return (
    <div className="flex justify-end mb-5">
      <div className="flex items-start gap-2.5">
        <div className="bg-[#f2f4f7] px-4 py-2.5 rounded-2xl rounded-tr-sm max-w-lg">
          <p className="text-sm text-[#344054] leading-relaxed">{prompt}</p>
        </div>
        <div className="bg-[#d0d5dd] size-8 rounded-full flex items-center justify-center text-xs font-semibold text-[#1d2939] shrink-0 mt-0.5">
          SM
        </div>
      </div>
    </div>
  );
}

// ─── Slow-response detection ──────────────────────────────────────────────────

const SLOW_QUERY_HINT = /\b(nationwide|national|every\s+state|all\s+states|entire\s+country|coast\s+to\s+coast)\b/i;

function isSlowQuery(prompt: string): boolean {
  return SLOW_QUERY_HINT.test(prompt) && !guidanceFor(prompt);
}

// ─── Timeout banners (progressive reassurance) ───────────────────────────────

function TimeoutBanner({ phase }: { phase: "soft" | "escalated" }) {
  const isSoft = phase === "soft";
  return (
    <div className={`ml-[22px] flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 w-fit animate-fade-in ${
      isSoft
        ? "bg-[#fffaeb] border border-[#fedf89]"
        : "bg-[#eff8ff] border border-[#b2ddff]"
    }`}>
      <svg viewBox="0 0 16 16" fill="none" className={`size-4 shrink-0 ${isSoft ? "text-[#dc6803]" : "text-[#1570ef]"}`} stroke="currentColor" strokeWidth="1.5">
        <circle cx="8" cy="8" r="6.5" />
        <path d="M8 5v3.5l2 2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-sm ${isSoft ? "text-[#b54708]" : "text-[#175cd3]"}`}>
        {isSoft
          ? "This search is taking longer than usual — hang tight"
          : "Still working on it — complex queries can take up to 3 minutes"}
      </span>
    </div>
  );
}

/** Guidance / error card in the response (Figma 07 · 03 and 08 · 01–02). */
function NoticeCard({ icon, title, desc }: { icon: "clock" | "filter-slash" | "filter"; title: string; desc: string }) {
  return (
    <div className="animate-fade-in">
      <div className="mb-3">
        <SmartSearchLabel />
      </div>
      <div className="max-w-[780px] rounded-lg border border-g-gray-200 bg-g-gray-50 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-g-gray-100 text-g-gray-500">
            <svg viewBox="0 0 16 16" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {icon === "clock" ? (
                <>
                  <circle cx="8" cy="8" r="6.25" />
                  <path d="M8 4.75V8l2.25 1.5" />
                </>
              ) : (
                <>
                  <path d="M2.5 3h11l-4.25 5.25V13l-2.5-1.25V8.25L2.5 3z" />
                  {icon === "filter-slash" && <path d="M1.75 1.75l12.5 12.5" />}
                </>
              )}
            </svg>
          </span>
          <div className="flex-1">
            <h4 className="text-[14px] font-semibold leading-5 text-g-gray-700">{title}</h4>
            <p className="mt-1 text-[14px] leading-5 text-g-gray-500">{desc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TimeoutErrorState() {
  return (
    <NoticeCard
      icon="clock"
      title="This query needs a narrower scope"
      desc="Broad searches like this can take longer than expected. Try narrowing by location, industry, or size to get faster, more relevant results."
    />
  );
}

type Guidance = { kind: "low" | "high"; name: string };

/** 08 · Model guidance: very low / very high match counts get a guidance card instead of a result. */
function guidanceFor(prompt: string): Guidance | null {
  if (/vegan bakeries|boise/i.test(prompt)) return { kind: "low", name: "Vegan bakeries in Boise, ID" };
  if (/nationwide/i.test(prompt) && !/employees?/i.test(prompt)) return { kind: "high", name: "Healthcare businesses Nationwide" };
  return null;
}

function GuidanceCard({ kind }: { kind: Guidance["kind"] }) {
  return kind === "low" ? (
    <NoticeCard
      icon="filter-slash"
      title="Only a few leads match this search"
      desc="Your criteria are very specific. Try removing a filter, like employee size or revenue, or widening the area (for example, all of Idaho) to find more leads."
    />
  ) : (
    <NoticeCard
      icon="filter"
      title="This search matches a very large number of leads"
      desc="Try narrowing it down by location, industry, or company size to get a more focused list. For example, “only clinics in Ohio with 50+ employees.”"
    />
  );
}

// ─── Action banner ─────────────────────────────────────────────────────────────

function ActionBanner({ totalLeads, onSave, onPurchaseList }: {
  totalLeads: number;
  onSave: () => void;
  onPurchaseList: (resultCount: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 bg-[#f8f9fb] border border-[#e4e7ec] rounded-xl px-4 py-3.5 mb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h4 className="text-sm font-semibold text-[#1d2939]">Save Lead List</h4>
        <p className="text-xs text-[#667085] mt-0.5">{totalLeads.toLocaleString()} qualified leads ready to export or launch a campaign</p>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onSave} className="flex items-center gap-1.5 px-4 py-2 bg-white border border-[#d0d5dd] text-[#344054] text-xs font-semibold rounded-lg hover:bg-[#f9fafb] transition-colors">
          Save list
        </button>
        <button
          onClick={() => onPurchaseList(totalLeads)}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#008dc3] text-white text-xs font-semibold rounded-lg hover:bg-[#007aab] transition-colors"
        >
          Purchase list
        </button>
      </div>
    </div>
  );
}

// ─── Feedback row (inline) ───────────────────────────────────────────────────

const FEEDBACK_CATEGORIES = [
  "Wrong or irrelevant leads",
  "Filters not applied correctly",
  "Lead count looks off",
  "Insights not useful",
  "Too slow",
  "Other",
];

function FeedbackModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: () => void }) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [comment, setComment] = useState("");

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 animate-fade-in">
      <div className="relative w-[min(480px,calc(100vw-32px))] bg-white rounded-2xl shadow-[0px_20px_24px_-4px_rgba(16,24,40,0.08),0px_8px_8px_-4px_rgba(16,24,40,0.03)] p-8">
        {/* Close button */}
        <button onClick={onClose} className="absolute top-4 right-4 p-1 text-[#98a2b3] hover:text-[#475467] transition-colors">
          <svg viewBox="0 0 16 16" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>

        {/* Sad face icon */}
        <div className="flex justify-center mb-5">
          <div className="size-12 rounded-full bg-[#fef3f2] border-[6px] border-[#fef3f2] flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="size-6">
              <circle cx="12" cy="12" r="10" stroke="#f04438" strokeWidth="1.5" />
              <circle cx="9" cy="10" r="1" fill="#f04438" />
              <circle cx="15" cy="10" r="1" fill="#f04438" />
              <path d="M8.5 16c.8-1.2 2-2 3.5-2s2.7.8 3.5 2" stroke="#f04438" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-lg font-semibold text-[#101828] text-center mb-2">Help us Improve your Experience</h3>
        <p className="text-sm text-[#475467] text-center mb-6 leading-relaxed">
          Your feedback, this prompt and the response are shared with our Product Support team to improve Smart Search.
        </p>

        {/* Checkboxes */}
        <div className="flex flex-col gap-4 mb-6">
          {FEEDBACK_CATEGORIES.map((cat) => (
            <label key={cat} className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(cat)}
                  onChange={() => toggleCategory(cat)}
                  className="peer sr-only"
                />
                <div className={`size-5 rounded border-[1.5px] transition-colors flex items-center justify-center ${
                  selectedCategories.includes(cat)
                    ? "bg-[#008dc3] border-[#008dc3]"
                    : "border-[#d0d5dd] bg-white group-hover:border-[#98a2b3]"
                }`}>
                  {selectedCategories.includes(cat) && (
                    <svg viewBox="0 0 12 12" fill="none" className="size-3">
                      <path d="M2.5 6l2.5 2.5 4.5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-sm text-[#344054]">{cat}</span>
            </label>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Tell us more"
          className="w-full h-[100px] bg-white border border-[#d0d5dd] rounded-lg px-3.5 py-3 text-sm text-[#1d2939] placeholder:text-[#667085] focus:outline-none focus:border-[#008dc3] focus:ring-1 focus:ring-[#008dc3] resize-none mb-6"
        />

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onSubmit}
            className="flex-1 py-2.5 bg-[#008dc3] text-white text-base font-semibold rounded-lg hover:bg-[#007aab] transition-colors"
          >
            Submit
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-white text-[#344054] text-base font-semibold rounded-lg border border-[#d0d5dd] hover:bg-[#f9fafb] transition-colors"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

function FeedbackRow({ onFeedback }: { onFeedback: (positive: boolean) => void }) {
  const [thumbsUp, setThumbsUp] = useState<boolean | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  function handleThumbsDown() {
    setThumbsUp(false);
    setModalOpen(true);
  }

  function handleSubmit() {
    setModalOpen(false);
    onFeedback(false);
  }

  function handleClose() {
    setModalOpen(false);
    setThumbsUp(null);
  }

  return (
    <div className="mt-4">
      <div className="flex items-center gap-3 py-4">
        <span className="text-[14px] leading-5 text-g-gray-600">Were these results useful?</span>
        <button onClick={() => { if (thumbsUp === true) { setThumbsUp(null); return; } setThumbsUp(true); onFeedback(true); setModalOpen(false); }} className={`p-1 rounded hover:bg-[#f2f4f7] transition-colors ${thumbsUp === true ? "text-g-blue-600" : "text-g-gray-500"}`}>
          <svg viewBox="0 0 18 18" fill={thumbsUp === true ? "#008dc3" : "none"} className="size-4" stroke="currentColor" strokeWidth="1.5"><path d="M5 9V15H3V9h2zm1-1l3-6h.5a1.5 1.5 0 011.5 1.5v2.5h4a1.5 1.5 0 011.5 1.5L16 13a1.5 1.5 0 01-1.5 1.5H6V8z" strokeLinejoin="round" /></svg>
        </button>
        <button onClick={() => (thumbsUp === false ? setThumbsUp(null) : handleThumbsDown())} className={`p-1 rounded hover:bg-[#f2f4f7] transition-colors ${thumbsUp === false ? "text-g-blue-600" : "text-g-gray-500"}`}>
          <svg viewBox="0 0 18 18" fill={thumbsUp === false ? "#008dc3" : "none"} className="size-4" stroke="currentColor" strokeWidth="1.5"><path d="M13 9V3h2v6h-2zm-1 1l-3 6H8.5A1.5 1.5 0 017 14.5v-2.5H3A1.5 1.5 0 011.5 10.5L2 5A1.5 1.5 0 013.5 3.5H12V10z" strokeLinejoin="round" /></svg>
        </button>
        <span className="text-g-gray-500">
          <svg viewBox="0 0 16 16" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
            <circle cx="8" cy="8" r="6.25" />
            <path d="M8 7.25v3.75" />
            <circle cx="8" cy="5" r="0.5" fill="currentColor" stroke="none" />
          </svg>
        </span>
      </div>

      {modalOpen && createPortal(<FeedbackModal onClose={handleClose} onSubmit={handleSubmit} />, document.body)}
    </div>
  );
}

/** Concluding assistant message when the final free prompt was just used. */
function FreePromptsExhaustedMessage() {
  return (
    <div className="mt-10 pt-8 pb-4 border-t border-[#eaecf0] flex flex-col items-center text-center px-4 animate-fade-in">
      <img
        src={illustrationAccuracyOrange}
        alt=""
        width={160}
        height={160}
        className="w-[160px] max-w-[40%] h-auto mb-6 select-none"
      />
      <h3 className="text-[20px] font-semibold leading-[30px] text-g-gray-800 mb-2">
        You’ve used all 20 free prompts.
      </h3>
      <p className="text-[16px] font-normal leading-6 text-g-gray-600 max-w-[718px]">
        Upgrade for unlimited prompts or keep building your list with Manual Search.
      </p>
    </div>
  );
}

// ─── First-turn / refined result content ─────────────────────────────────────

function ScenarioResultBody({
  payload,
  isFreemium,
  onPurchaseList,
  onSave,
  onFeedback,
  onFollowUpChip,
  showFreePromptsExhausted = false,
}: {
  payload: TurnResultPayload;
  isFreemium: boolean;
  onPurchaseList: (resultCount: number) => void;
  onSave: () => void;
  onFeedback: (positive: boolean) => void;
  /** Suggested follow-up chip → prefills the input (never sends). */
  onFollowUpChip?: (chip: string) => void;
  showFreePromptsExhausted?: boolean;
}) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const centerLabel = payload.totalMatches >= 1000
    ? `${(payload.totalMatches / 1000).toFixed(payload.totalMatches >= 10000 ? 0 : 1)}k`
    : String(payload.totalMatches);
  const pages = pageCount(payload.totalMatches, payload.pageSize);

  return (
    <div className="animate-fade-in">
      <div className="mb-3">
        <SmartSearchLabel />
      </div>

      <button
        onClick={() => setThoughtOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs text-[#667085] hover:text-[#344054] mb-4 border border-[#eaecf0] rounded-md px-2.5 py-1 transition-colors"
      >
        <svg viewBox="0 0 16 16" fill="none" className="size-3.5" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="6.5" /><circle cx="8" cy="8" r="2.5" /></svg>
        Thought process
        <svg viewBox="0 0 12 12" fill="none" className={`size-3 ml-0.5 transition-transform ${thoughtOpen ? "rotate-180" : ""}`} stroke="currentColor" strokeWidth="1.5"><path d="M2 4l4 4 4-4" strokeLinecap="round" /></svg>
      </button>
      {thoughtOpen && (
        <div className="mb-4 bg-[#f9fafb] border border-[#eaecf0] rounded-lg px-4 py-3 text-xs text-[#667085] space-y-1 animate-fade-in">
          {payload.thoughtProcess.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}

      {payload.isRefined && payload.insightLine && (
        <>
          <p className="text-sm font-medium text-[#1d2939] mb-1">Refined results</p>
          <p className="text-sm text-[#475467] mb-2 leading-relaxed">{payload.insightLine}</p>
          {payload.subtext && (
            <p className="text-sm text-[#475467] mb-4 leading-relaxed">{payload.subtext}</p>
          )}
        </>
      )}

      <h2 className="text-[15px] font-semibold text-[#1d2939] mb-2">
        {payload.title}
      </h2>

      <p
        className="text-sm text-[#475467] mb-4 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: payload.summaryIntro }}
      />

      {payload.insights.map((ins) => (
        <p key={ins.label} className="text-sm text-[#475467] mb-3 leading-relaxed">
          <span className="font-medium text-[#344054]">{ins.label}</span> — {ins.text}
        </p>
      ))}

      <p className="text-sm text-[#475467] mb-4 leading-relaxed">
        <span className="font-medium text-[#344054]">Recommendation</span> — {payload.recommendation}
      </p>

      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => setSourcesOpen(o => !o)}
          className="flex items-center gap-1.5 text-xs text-[#475467] hover:text-[#1d2939] transition-colors"
        >
          <svg viewBox="0 0 12 12" fill="none" className="size-3" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="2" width="10" height="8" rx="1" /><path d="M3 5h6M3 7h4" strokeLinecap="round" /></svg>
          Sources ({payload.sources.length})
          <svg viewBox="0 0 12 12" fill="none" className={`size-3 transition-transform ${sourcesOpen ? "rotate-180" : ""}`} stroke="currentColor" strokeWidth="1.5"><path d="M2 4l4 4 4-4" strokeLinecap="round" /></svg>
        </button>
      </div>
      {sourcesOpen && (
        <div className="mb-4 bg-[#f9fafb] border border-[#eaecf0] rounded-lg p-3 space-y-1.5 animate-fade-in">
          {payload.sources.map((s) => (
            <p key={s} className="text-xs text-[#016dee] hover:underline cursor-pointer">{s}</p>
          ))}
        </div>
      )}

      <div className="space-y-4 mt-6 mb-8">
        <BizTypeChart rows={payload.bizTypeBars} />
        <GeoChart rows={payload.geoBars} />
        <DonutChart
          segments={payload.donutSegments}
          centerLabel={centerLabel}
          title={
            payload.donutSegments.some((s) => s.label.includes("$") || s.label.includes("mile"))
              ? payload.donutSegments[0].label.includes("$")
                ? "Revenue distribution"
                : "Distance from downtown"
              : "Employee-size mix"
          }
        />
      </div>

      <LeadsSection
        isFreemium={isFreemium}
        totalLeads={payload.totalMatches}
        totalPages={pages}
        pageSize={payload.pageSize}
        scenarioLeads={payload.leads}
        onSave={onSave}
        onPurchaseList={onPurchaseList}
      />

      {payload.followUpChips.length > 0 && !showFreePromptsExhausted && (
        <div className="flex flex-col gap-3 border-b border-g-gray-200 pb-5">
          <p className="flex items-center gap-2 text-[14px] font-semibold leading-5 text-g-gray-800">
            <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden>
              <path d="M7 0c.5 3.6 2.4 5.5 7 7-4.6 1.5-6.5 3.4-7 7-.5-3.6-2.4-5.5-7-7 4.6-1.5 6.5-3.4 7-7Z" fill="#016DEE" />
            </svg>
            Suggested follow-up questions
          </p>
          <div className="flex flex-wrap gap-2">
            {payload.followUpChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onFollowUpChip?.(chip)}
                className="rounded-full border border-[#b2ddff] bg-[#f5f9ff] px-3.5 py-1.5 text-[14px] font-normal leading-5 text-[#016dee] transition-colors hover:bg-[#eaf3ff]"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      <FeedbackRow onFeedback={onFeedback} />

      {showFreePromptsExhausted ? (
        <FreePromptsExhaustedMessage />
      ) : (
        <p className="text-[14px] leading-5 text-g-gray-600 mt-3 mb-1">
          Want to narrow it down? Just ask, like “only ones with 50+ employees.”
        </p>
      )}
    </div>
  );
}

// ─── Leads section (banner + table) ──────────────────────────────────────────

function LeadsSection({
  isFreemium,
  totalLeads,
  totalPages,
  pageSize,
  scenarioLeads,
  onSave,
  onPurchaseList,
}: {
  isFreemium: boolean;
  totalLeads: number;
  totalPages: number;
  pageSize: number;
  scenarioLeads: ScenarioLead[];
  onSave: () => void;
  onPurchaseList: (resultCount: number) => void;
}) {
  return (
    <div className="mb-6">
      <h3 className="text-base font-semibold text-[#1d2939] mb-0.5">Top Qualified Leads</h3>
      <p className="text-sm text-[#475467] mb-3">
        Ranked by revenue and employee count with verified contact information.
      </p>
      <ActionBanner totalLeads={totalLeads} onSave={onSave} onPurchaseList={onPurchaseList} />
      <LeadTable
        isFreemium={isFreemium}
        onPurchase={() => onPurchaseList(totalLeads)}
        onSave={onSave}
        hideDuplicateHeader
        totalLeads={totalLeads}
        totalPages={totalPages}
        scenarioLeads={scenarioLeads}
        pageSize={pageSize}
      />
    </div>
  );
}

// ─── Main ResultsView component ───────────────────────────────────────────────

export default function ResultsView({
  scenario,
  prompt,
  promptsRemaining,
  freePromptsTotal,
  creditsRemaining,
  reservedCredits,
  showCreditCoach,
  onDismissCreditCoach,
  onBack,
  onManualSearch,
  onNewChat,
  onHistory,
  onPurchaseList,
  onBuyCredits,
  onPlans,
  onSave,
  onFeedback,
  onFollowUp,
  skipAnimation,
  freePromptsJustExhausted = false,
  loadingOption = "a",
  active = true,
}: ResultsViewProps) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [followUpInput, setFollowUpInput] = useState("");
  // Conversation name (05): "Untitled" until the first response; then auto-named
  // unless the user renamed it — a user name is never overwritten.
  const [userName, setUserName] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  // 06 · 03: coming back to a finished conversation shows a short full-page skeleton.
  const [returning, setReturning] = useState(false);
  const wasActive = useRef(active);
  // Smart-friction confirm shown only when the credit balance is low.
  const [lowBalanceDismissed, setLowBalanceDismissed] = useState(false);

  const nextId = useRef(0);
  const booted = useRef(false);
  const prevPrompt = useRef(prompt);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const searchScenario = useMemo(() => resolveScenario(prompt), [prompt]);

  const free = scenario.startsWith("freemium-");
  const isCredit = scenario === "subscriber-credit" || scenario === "subscriber-credit-0";
  const isSubFreeTransitioned = scenario === "subscriber-free" && promptsRemaining <= 0 && creditsRemaining > 0;
  const isCreditMode = isCredit || isSubFreeTransitioned;
  const isCreditExhausted = isCreditMode && creditsRemaining <= 0 && promptsRemaining <= 0;
  const isExhausted = (free && promptsRemaining <= 0) || isCreditExhausted;
  // Low-balance warning — amber inline alert shown for the whole "5 and less"
  // range, decrementing with each prompt (5 → 4 → … → 1 → 0). At 0 the composer
  // send is locked but the field, alert and counter stay visible (exhausted state).
  const isLowPrompt = free && promptsRemaining <= 5;
  // Low = enough for ≤ 2 more prompts (each costs 2 credits).
  const isLowCredit = isCreditMode && creditsRemaining <= 4;

  function buildInitialPayload(sc: SearchScenario): TurnResultPayload {
    return {
      title: sc.title,
      totalMatches: sc.totalMatches,
      summaryIntro: sc.summaryIntro,
      insights: sc.insights,
      recommendation: sc.recommendation,
      thoughtProcess: sc.thoughtProcess,
      sources: sc.sources,
      bizTypeBars: sc.bizTypeBars,
      geoBars: sc.geoBars,
      donutSegments: sc.donutSegments,
      leads: sc.leads,
      followUpChips: sc.followUpChips,
      refineGuidance: sc.refineGuidance,
      pageSize: sc.pageSize,
      isRefined: false,
    };
  }

  function buildRefinedPayload(sc: SearchScenario, followUpPrompt: string, previousCount: number): TurnResultPayload {
    const refinement = resolveRefinement(sc, followUpPrompt);
    const applied = applyRefinement(sc, refinement, previousCount);
    let count = applied.totalMatches;
    // Always narrow on follow-up relative to the prior cohort.
    if (count >= previousCount) {
      count = Math.max(48, Math.round(previousCount * 0.62));
    }
    return {
      title: applied.title.includes(String(applied.totalMatches))
        ? applied.title.replace(applied.totalMatches.toLocaleString(), count.toLocaleString()).replace(String(applied.totalMatches), count.toLocaleString())
        : `Refined results — ${count.toLocaleString()} Qualified Matches`,
      totalMatches: count,
      summaryIntro: applied.summaryIntro.replace(applied.totalMatches.toLocaleString(), count.toLocaleString()).replace(String(applied.totalMatches), count.toLocaleString()),
      insights: applied.insights,
      recommendation: applied.recommendation,
      thoughtProcess: applied.thoughtProcess,
      sources: sc.sources,
      bizTypeBars: applied.bizTypeBars,
      geoBars: applied.geoBars,
      donutSegments: applied.donutSegments,
      leads: applied.leads,
      followUpChips: applied.followUpChips,
      refineGuidance: sc.refineGuidance,
      pageSize: sc.pageSize,
      insightLine: applied.insightLine ?? "I narrowed the previous results to businesses matching your additional criteria.",
      subtext: applied.subtext ?? `Qualified matches reduced from ${previousCount.toLocaleString()} to ${count.toLocaleString()}.`,
      isRefined: true,
      chartType: refinement?.chartType ?? "biz",
    };
  }

  // Precompute result payloads per turn so prior turns keep their snapshot
  // and each follow-up narrows from the previous count.
  const turnPayloads = useMemo(() => {
    const payloads: (TurnResultPayload | null)[] = [];
    let prevCount = searchScenario.totalMatches;
    turns.forEach((turn, i) => {
      if (!turn.isComplete || turn.invalid || turn.frozen) {
        payloads.push(null);
        return;
      }
      if (turn.resultSnapshot) {
        payloads.push(turn.resultSnapshot);
        prevCount = turn.resultSnapshot.totalMatches;
        return;
      }
      const payload = i === 0
        ? buildInitialPayload(searchScenario)
        : buildRefinedPayload(searchScenario, turn.prompt, prevCount);
      payloads.push(payload);
      prevCount = payload.totalMatches;
    });
    return payloads;
  }, [turns, searchScenario]);

  // Add a turn and run its processing animation. When `frozen` (user is out of
  // prompts), the block is added greyed and stuck — no timers run, so it never
  // completes and no data is ever generated.
  const addTurn = useCallback((p: string, frozen = false, invalid = false, showFreePromptsExhausted = false, slow = false) => {
    const id = nextId.current++;
    setTurns(prev => [...prev, { id, prompt: p, stepStatuses: ["waiting", "waiting", "waiting"], isComplete: false, frozen, invalid, showFreePromptsExhausted, slowResponse: slow, loading: !frozen && !invalid }]);
    if (frozen || invalid) {
      if (invalid) setTimeout(() => setTurns(prev => prev.map(t => t.id !== id ? t : { ...t, isComplete: true })), 600);
      return;
    }

    const upd = (stepIdx: number, status: StepStatus) =>
      setTurns(prev => prev.map(t => t.id !== id ? t : { ...t, stepStatuses: t.stepStatuses.map((s, i) => i === stepIdx ? status : s) as StepStatus[] }));

    const setPhase = (phase: Turn["timeoutPhase"]) =>
      setTurns(prev => prev.map(t => t.id !== id ? t : { ...t, timeoutPhase: phase }));
    // Skeleton first (loading option A/B), then the live steps.
    const L = LOADING_MS;
    setTimeout(() => setTurns(prev => prev.map(t => t.id !== id ? t : { ...t, loading: false })), L);

    if (slow) {
      setTimeout(() => upd(0, "active"), L + 80);
      setTimeout(() => { upd(0, "done"); upd(1, "active"); }, L + 2000);
      setTimeout(() => { upd(1, "done"); upd(2, "active"); }, L + 4000);
      setTimeout(() => setPhase("soft"), L + 7000);
      setTimeout(() => setPhase("escalated"), L + 14000);
      setTimeout(() => {
        setTurns(prev => prev.map(t => t.id !== id ? t : {
          ...t,
          timeoutPhase: "error",
          timedOut: true,
          stepStatuses: ["done", "done", "waiting"] as StepStatus[],
        }));
      }, L + 22000);
      return;
    }

    setTimeout(() => upd(0, "active"), L + 80);
    setTimeout(() => { upd(0, "done"); upd(1, "active"); }, L + 1200);
    setTimeout(() => { upd(1, "done"); upd(2, "active"); }, L + 2300);
    setTimeout(() => upd(2, "done"), L + 3200);
    setTimeout(() => {
      setTurns(prev => {
        const idx = prev.findIndex(t => t.id === id);
        if (idx < 0) return prev;
        let prevCount = searchScenario.totalMatches;
        for (let i = 0; i < idx; i++) {
          const snap = prev[i].resultSnapshot;
          if (snap) prevCount = snap.totalMatches;
        }
        const snapshot = idx === 0
          ? buildInitialPayload(searchScenario)
          : buildRefinedPayload(searchScenario, p, prevCount);
        return prev.map(t => t.id !== id ? t : { ...t, isComplete: true, resultSnapshot: snapshot });
      });
    }, L + 3500);
  }, [searchScenario]);

  const addTurnInstant = useCallback((p: string, showFreePromptsExhausted = false) => {
    const id = nextId.current++;
    const sc = resolveScenario(p);
    const snapshot = buildInitialPayload(sc);
    setTurns([{
      id,
      prompt: p,
      stepStatuses: ["done", "done", "done"] as StepStatus[],
      isComplete: true,
      frozen: false,
      resultSnapshot: snapshot,
      showFreePromptsExhausted,
    }]);
  }, []);

  // Boot first turn from the prompt prop — guard against Strict Mode double-invoke.
  // freemium-0 (already exhausted, not just-used-final): freeze — no results.
  // Final free prompt just consumed: process normally and append exhausted message.
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const shouldFreeze = isExhausted && !freePromptsJustExhausted;
    if (skipAnimation) {
      addTurnInstant(prompt, freePromptsJustExhausted);
    } else {
      addTurn(prompt, shouldFreeze, prompt.trim() === "123", freePromptsJustExhausted, isSlowQuery(prompt));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // When prompt changes after initial boot (e.g. history selection), reset and load instantly
  useEffect(() => {
    if (prompt === prevPrompt.current) return;
    prevPrompt.current = prompt;
    if (!booted.current) return;
    nextId.current = 0;
    const shouldFreeze = isExhausted && !freePromptsJustExhausted;
    if (skipAnimation) {
      addTurnInstant(prompt, freePromptsJustExhausted);
    } else {
      setTurns([]);
      addTurn(prompt, shouldFreeze, prompt.trim() === "123", freePromptsJustExhausted, isSlowQuery(prompt));
    }
  }, [prompt, skipAnimation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll to bottom when a new turn is added or completes
  const completedCount = turns.filter(t => t.isComplete).length;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length, completedCount]);

  useEffect(() => {
    const cameBack = active && !wasActive.current;
    wasActive.current = active;
    const last = turns[turns.length - 1];
    if (!cameBack || !last?.isComplete) return;
    setReturning(true);
    const t = setTimeout(() => setReturning(false), 1200);
    return () => clearTimeout(t);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smart Search is working on a turn → typing allowed, Send disabled (06 · 05).
  const busy = turns.some(t => !t.isComplete && !t.frozen && !t.timedOut);
  const firstResponded = turns.some(t => t.isComplete && !t.invalid && !t.timedOut);
  const firstGuidance = turns.length ? guidanceFor(turns[0].prompt) : null;
  const conversationName =
    userName ?? (firstResponded ? firstGuidance?.name ?? searchScenario.conversationName : "Untitled");

  // Silent send — deduct (via onFollowUp) + add the turn. Toast is handled in App.
  function sendPrompt(p: string) {
    const exhaustedByThis = free && promptsRemaining === 1;
    onFollowUp(p);
    addTurn(p, false, false, exhaustedByThis, isSlowQuery(p));
    setFollowUpInput("");
  }

  // Submit handler — ambient credit model: no per-prompt modal.
  function interceptSubmit(p: string) {
    if (!p.trim()) return;
    const trimmed = p.trim();
    if (isExhausted || busy) return;
    if (trimmed === "123") {
      addTurn(trimmed, false, true);
      setFollowUpInput("");
      return;
    }
    sendPrompt(trimmed);
  }

  function handleRetry(turnPrompt: string) {
    addTurn(turnPrompt, false, false, false, false);
  }

  // Out of prompts / credits → the input is replaced by the blocked state.
  const sendLocked = isExhausted || isCreditExhausted;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* ── Page header stays put; the conversation scrolls under it (Figma 4.2 / 02) ── */}
      <div className="shrink-0 px-4 pt-4 sm:px-6 sm:pt-6">
        <ConversationHeader
          name={conversationName}
          onBack={onBack}
          onRename={() => setRenameOpen(true)}
          onNewSearch={onNewChat}
          onHistory={onHistory}
        />
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="flex flex-col items-center px-4 pb-6 pt-6 sm:px-6 sm:pt-8">
          <div className="w-full max-w-[1061px]">
            {returning && <ReturningSkeleton />}
            {!returning && turns.map((turn, i) => {
              const payload = turnPayloads[i] ?? turn.resultSnapshot ?? null;
              return (
                <div key={turn.id} className="mb-10">
                  <UserBubble prompt={turn.prompt} />

                  {turn.timedOut ? (
                    <TimeoutErrorState />
                  ) : turn.invalid && turn.isComplete ? (
                    <div className="animate-fade-in mt-3">
                      <div className="mb-3">
                        <SmartSearchLabel />
                      </div>
                      <p className="text-sm text-[#475467] leading-relaxed">I can currently help only with finding leads for you.</p>
                    </div>
                  ) : !turn.isComplete ? (
                    <>
                      <ProcessingBlock
                        stepStatuses={turn.stepStatuses}
                        frozen={turn.frozen}
                        descs={searchScenario.processingDescs}
                        loading={turn.loading ? loadingOption : null}
                      >
                        {!turn.frozen && !turn.loading && turn.timeoutPhase && turn.timeoutPhase !== "error" && (
                          <TimeoutBanner phase={turn.timeoutPhase} />
                        )}
                      </ProcessingBlock>
                      {turn.frozen && free && <FreePromptsExhaustedMessage />}
                    </>
                  ) : guidanceFor(turn.prompt) ? (
                    <GuidanceCard kind={guidanceFor(turn.prompt)!.kind} />
                  ) : payload ? (
                    <ScenarioResultBody
                      payload={payload}
                      isFreemium={free}
                      onPurchaseList={onPurchaseList}
                      onSave={onSave}
                      onFeedback={onFeedback}
                      onFollowUpChip={sendLocked ? undefined : (chip) => setFollowUpInput(chip)}
                      showFreePromptsExhausted={!!turn.showFreePromptsExhausted}
                    />
                  ) : null}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </div>
      </div>

      {/* ── Sticky input area (alerts + Smart Search input) ─────────────────── */}
      <div className="relative shrink-0 border-t border-g-gray-200 bg-white pb-2.5 pt-4 shadow-[0px_-4px_10px_rgba(0,0,0,0.07)]">
        <div className="mx-auto flex w-full max-w-[1061px] flex-col gap-2.5 px-4 sm:px-6">
          {/* 4.3 · Low balance (credits) */}
          {isLowCredit && !isCreditExhausted && !lowBalanceDismissed && (
            <InlineAlert
              title={`Low balance · ${creditsRemaining} credits left`}
              actions={<AlertButton primary onClick={onBuyCredits}>Buy credits</AlertButton>}
              onClose={() => setLowBalanceDismissed(true)}
            />
          )}

          {/* First-prompt coach tip (once per session, subscriber-credit only) */}
          {isCredit && showCreditCoach && !isLowCredit && (
            <div className="absolute bottom-full right-4 mb-2 w-72 animate-fade-in">
              <div className="bg-[#1d2939] text-white rounded-xl shadow-xl px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5"><LightningIcon /></span>
                  <div className="flex-1">
                    <p className="text-xs leading-relaxed text-[#e4e7ec]">Each AI prompt uses 2 credits from your balance.</p>
                    <button onClick={onDismissCreditCoach} className="mt-2 text-xs font-semibold text-[#7cc4ff] hover:text-white transition-colors">Got it</button>
                  </div>
                </div>
                <div className="absolute -bottom-1.5 right-8 size-3 bg-[#1d2939] rotate-45" />
              </div>
            </div>
          )}

          {/* 3.6 · 5 or fewer free prompts */}
          {isLowPrompt && !isExhausted && (
            <InlineAlert
              title={`${promptsRemaining} free prompts remaining.`}
              desc="After that, upgrade to keep using Smart Search."
              actions={<AlertButton primary onClick={onPlans}>Upgrade account</AlertButton>}
            />
          )}

          {/* 3.7 / 3.8 · Free prompts exhausted */}
          {free && promptsRemaining <= 0 && (
            <InlineAlert
              title="0 free prompts remaining."
              desc="Upgrade to keep using Smart Search or switch to Manual Search."
              actions={
                <>
                  <AlertButton onClick={onManualSearch}>Switch to Manual Search</AlertButton>
                  <AlertButton primary onClick={onPlans}>Upgrade</AlertButton>
                </>
              }
            />
          )}

          {/* 4.4 · Out of credits */}
          {isCreditExhausted && (
            <InlineAlert
              title="You’re out of credits."
              desc="Buy credits to keep using Smart Search."
              actions={<AlertButton primary onClick={onBuyCredits}>Buy credits</AlertButton>}
            />
          )}

          <div className="flex flex-col gap-2.5">
            <SmartSearchInput
              value={sendLocked ? "" : followUpInput}
              onChange={setFollowUpInput}
              onSend={() => interceptSubmit(followUpInput)}
              busy={busy && !sendLocked}
              readOnly={sendLocked}
              placeholder={
                isCreditExhausted
                  ? "Buy credits to keep going"
                  : sendLocked
                    ? "Upgrade or switch to Manual Search to keep going."
                    : "Tell us what to change"
              }
            />
            <InputFootnote busyHint={busy && !sendLocked && followUpInput.trim().length > 0} />
          </div>
        </div>
      </div>

      {renameOpen && (
        <RenameConversationModal
          initialName={conversationName === "Untitled" ? "" : conversationName}
          onSave={(n) => {
            setUserName(n);
            setRenameOpen(false);
          }}
          onCancel={() => setRenameOpen(false)}
        />
      )}
    </div>
  );
}
