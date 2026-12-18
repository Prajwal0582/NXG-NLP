import { useEffect, useRef, useState } from "react";
import { RecommendationBanner } from "./mit/MitParts";
import { XmarkIcon } from "./admin/AdminParts";
import { trackAdditionalServices } from "../data/additionalServices";

/** Shown in the banner itself after it is closed, instead of a toast (user, 18 Dec). */
export const SERVICES_BANNER_CLOSED = "You can still explore services anytime from the Knowledge hub, on the right of your screen.";
/** How long the closing message stays before the banner goes. */
const CLOSE_MS = 6000;

interface SavedListsServicesNotificationProps {
  listCount: number;
  onExplore: (triggerEl: HTMLElement) => void;
  /** The user closed the banner: remember it. The banner still shows the closing message for CLOSE_MS. */
  onDismiss: () => void;
  /** The closing message has run out (or was closed): remove the banner. */
  onGone: () => void;
}

/** Saved lists: opens the additional services drawer. */
export default function SavedListsServicesNotification({
  listCount,
  onExplore,
  onDismiss,
  onGone,
}: SavedListsServicesNotificationProps) {
  const impressed = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  /** Banner height when it was closed, so the message doesn't make the page jump. */
  const [closedHeight, setClosedHeight] = useState<number | null>(null);

  useEffect(() => {
    if (impressed.current) return;
    impressed.current = true;
    trackAdditionalServices("saved_lists_services_notification_impression", {
      source: "saved_lists_notification",
      saved_list_count: listCount,
    });
  }, [listCount]);

  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    if (closedHeight === null) return;
    const t = window.setTimeout(() => gone.current(), CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closedHeight]);

  const track = (event: "saved_lists_services_notification_opened" | "saved_lists_services_notification_dismissed") =>
    trackAdditionalServices(event, { source: "saved_lists_notification", saved_list_count: listCount });

  if (closedHeight !== null) {
    return (
      <div
        role="status"
        style={{ minHeight: closedHeight }}
        className="mb-4 flex items-center gap-4 rounded-lg border border-g-blue-200 bg-g-blue-50 p-4"
      >
        <p className="min-w-0 flex-1 text-sm font-medium leading-5 text-g-gray-800">{SERVICES_BANNER_CLOSED}</p>
        <CountdownClose ms={CLOSE_MS} onClick={onGone} />
      </div>
    );
  }

  return (
    <div ref={box}>
      <RecommendationBanner
        tone="blue"
        title="Do more with your saved lists"
        chip={<span className="flex h-6 items-center rounded-2xl bg-g-blue-100 px-2 text-xs font-medium leading-[18px] text-g-blue-700">Additional services</span>}
        cta="Explore services"
        onCta={(el) => {
          track("saved_lists_services_notification_opened");
          onExplore(el);
        }}
        onDismiss={() => {
          track("saved_lists_services_notification_dismissed");
          // Same height on tablet/desktop so the page doesn't jump; on phones the banner is tall, so it fits the message instead.
          const wide = window.matchMedia("(min-width: 640px)").matches;
          setClosedHeight(wide ? (box.current?.firstElementChild?.getBoundingClientRect().height ?? 0) : 0);
          onDismiss();
        }}
      >
        Turn your audience into action with managed campaigns, digital advertising, lookalike audiences, search marketing, and website services.
      </RecommendationBanner>
    </div>
  );
}

/** Close button inside a ring that empties over `ms`: how long until the message goes. */
function CountdownClose({ ms, onClick }: { ms: number; onClick: () => void }) {
  const r = 15;
  const length = 2 * Math.PI * r;
  const button = useRef<HTMLButtonElement>(null);
  // Focus moves here from the banner's own close button, which is gone.
  useEffect(() => button.current?.focus(), []);
  return (
    <button
      ref={button}
      type="button"
      aria-label="Close"
      onClick={onClick}
      className="relative flex size-9 shrink-0 items-center justify-center rounded-full text-g-gray-600 hover:bg-g-white"
    >
      <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 size-9 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="2" className="stroke-g-blue-200" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={length}
          className="stroke-g-blue-600 banner-countdown"
          style={{ "--ring": `${length}px`, animationDuration: `${ms}ms` } as React.CSSProperties}
        />
      </svg>
      <XmarkIcon />
    </button>
  );
}
