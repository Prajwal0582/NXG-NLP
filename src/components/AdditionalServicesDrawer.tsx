import { useEffect, useRef, useState } from "react";
import {
  ADDITIONAL_SERVICES,
  trackAdditionalServices,
  type AdditionalServiceCardId,
  type AdditionalServicesEventProps,
} from "../data/additionalServices";
import { InlineAlert, Radio } from "./admin/AdminParts";
import { Button, CloseButton, IconTile, PhoneLink, RequestReceived, useDialog } from "./mit/MitParts";
import { SERVICE_ICONS } from "./mit/serviceIcons";

type Source = NonNullable<AdditionalServicesEventProps["source"]>;

/**
 * Explore services: bottom drawer. Same cards and selection as "What would you like to do next with this list?",
 * then Request a call → "Request received" in the same drawer, at the same height (user, 18 Dec).
 */
export default function AdditionalServicesDrawer({
  listCount,
  source = "saved_lists_notification",
  initialService = null,
  onClose,
}: {
  listCount?: number;
  source?: Source;
  /** Smart Search home: the card that was clicked. */
  initialService?: AdditionalServiceCardId | null;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<AdditionalServiceCardId | null>(initialService);
  const [view, setView] = useState<"services" | "sent">("services");
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  /** Height of the services view, kept for the confirmation so the drawer doesn't jump. */
  const [height, setHeight] = useState<number | null>(null);
  const group = useRef<HTMLDivElement>(null);

  function close() {
    if (closing || busy) return;
    setClosing(true);
    window.setTimeout(() => {
      trackAdditionalServices("additional_services_drawer_closed", { source, saved_list_count: listCount });
      onClose();
    }, 280);
  }
  const ref = useDialog(close);

  useEffect(() => {
    trackAdditionalServices("additional_services_drawer_opened", { source, saved_list_count: listCount });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function request() {
    if (!selected || busy) return;
    setBusy(true);
    trackAdditionalServices("service_request_submitted", { service: selected, source });
    await new Promise((r) => setTimeout(r, 650));
    setHeight(ref.current?.offsetHeight ?? null);
    setBusy(false);
    setView("sent");
  }

  function onArrow(e: React.KeyboardEvent) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const at = ADDITIONAL_SERVICES.findIndex((s) => s.id === selected);
    const next = at < 0 ? 0 : (at + step + ADDITIONAL_SERVICES.length) % ADDITIONAL_SERVICES.length;
    setSelected(ADDITIONAL_SERVICES[next].id);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div className="fixed inset-0 z-[90]">
      <div aria-hidden onClick={close} className={`absolute inset-0 bg-[rgba(29,41,57,0.6)] ${closing ? "drawer-backdrop-out" : "drawer-backdrop-in"}`} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Additional services"
        tabIndex={-1}
        style={view === "sent" && height ? { height } : undefined}
        className={`absolute inset-x-3 bottom-0 flex max-h-[92vh] flex-col overflow-hidden rounded-t-2xl bg-g-white focus:outline-none sm:inset-x-6 ${
          closing ? "drawer-sheet-out" : "drawer-sheet-in"
        }`}
      >
        {view === "sent" ? (
          <>
            <div className="flex shrink-0 justify-end px-4 pt-6 sm:px-8"><CloseButton onClick={close} /></div>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto pb-10">
              <RequestReceived>
                <Button onClick={() => setView("services")}>Explore other services</Button>
                <Button primary onClick={close}>Done</Button>
              </RequestReceived>
            </div>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-start justify-between gap-4 px-4 pt-6 pb-4 sm:px-8 sm:pt-8">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-medium leading-[30px] text-g-gray-800">More ways to reach and grow your audience</h2>
                <p className="text-sm leading-5 text-g-gray-600">
                  Data Axle can help you activate your lists, expand your reach, and connect with more customers across campaigns, advertising, search, and the web.
                </p>
              </div>
              <CloseButton onClick={close} disabled={busy} />
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 pb-6 sm:px-8">
              <div ref={group} role="radiogroup" aria-label="Service" onKeyDown={onArrow} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {ADDITIONAL_SERVICES.map((s, i) => {
                  const on = selected === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      tabIndex={on || (!selected && i === 0) ? 0 : -1}
                      onClick={() => setSelected(s.id)}
                      className={`flex items-start gap-4 rounded-lg border p-4 text-left transition-colors ${
                        on ? "border-g-blue-600 bg-g-blue-50" : "border-g-gray-200 bg-g-white hover:bg-g-gray-50"
                      }`}
                    >
                      <IconTile icon={SERVICE_ICONS[s.id]} className={on ? "bg-g-blue-100 text-g-blue-600" : "bg-g-gray-100 text-g-gray-600"} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="flex min-h-7 items-center text-base font-medium leading-6 text-g-gray-800">{s.title}</span>
                        <span className="text-sm leading-5 text-g-gray-600">{s.detailedDescription}</span>
                      </span>
                      <Radio selected={on} size="md" />
                    </button>
                  );
                })}
              </div>
              <InlineAlert tone="blue">
                Not sure where to start? Call <PhoneLink />, and our team will help you choose the right service.
              </InlineAlert>
            </div>

            {/* Right padding keeps the buttons clear of the prototype-only Scenarios button. */}
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-g-gray-200 px-4 py-4 sm:flex-row sm:justify-end sm:pr-20 sm:pl-8">
              <Button onClick={close} disabled={busy}>Cancel</Button>
              <Button primary onClick={request} disabled={!selected || busy}>Request a call</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
