import { useEffect, useRef, useState } from "react";
import {
  ADDITIONAL_SERVICES,
  SERVICE_GOAL_OPTIONS,
  trackAdditionalServices,
  type AdditionalServiceCardId,
} from "../data/additionalServices";
import { ArrowLeftIcon, Dropdown, InlineAlert } from "./admin/AdminParts";
import { Button, CloseButton, FieldLabel, IconTile, PhoneLink, RequestReceived, ServiceRequestFields, TalkNow, useDialog, useServiceRequest } from "./mit/MitParts";
import { SERVICE_ICONS } from "./mit/serviceIcons";

const SOURCE = "saved_lists_notification" as const;

/** Saved lists › Explore services. Same bottom sheet as Pricing: services → request a call → received. */
export default function AdditionalServicesDrawer({ listCount, onClose }: { listCount: number; onClose: () => void }) {
  const [view, setView] = useState<"services" | "form" | "sent">("services");
  const [closing, setClosing] = useState(false);
  const [goal, setGoal] = useState("");
  const [note, setNote] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const request = useServiceRequest([], (service) => {
    trackAdditionalServices("service_request_submitted", { service, source: SOURCE });
    trackAdditionalServices("service_request_succeeded", { service, source: SOURCE });
    setGoal("");
    setNote("");
    request.setSelected([]);
    setView("sent");
  });

  function close() {
    if (closing || request.submitting) return;
    setClosing(true);
    window.setTimeout(() => {
      trackAdditionalServices("additional_services_drawer_closed", { source: SOURCE, saved_list_count: listCount });
      onClose();
    }, 280);
  }
  const ref = useDialog(close);

  useEffect(() => {
    trackAdditionalServices("additional_services_drawer_opened", { source: SOURCE, saved_list_count: listCount });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [view]);

  function open(id: AdditionalServiceCardId) {
    const service = ADDITIONAL_SERVICES.find((s) => s.id === id)!;
    request.setSelected((prev) => [...new Set([...prev.filter((x) => x !== "help-choose"), ...service.preselectInterests])]);
    request.setErrors({});
    trackAdditionalServices("additional_service_request_selected", { service: id, source: SOURCE });
    trackAdditionalServices("service_request_form_started", { service: id, source: SOURCE });
    setView("form");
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
        className={`absolute inset-x-3 bottom-0 flex max-h-[92vh] flex-col overflow-hidden rounded-t-2xl bg-g-white focus:outline-none sm:inset-x-6 ${
          closing ? "drawer-sheet-out" : "drawer-sheet-in"
        }`}
      >
        {view === "sent" ? (
          <>
            <div className="flex justify-end px-4 pt-6 sm:px-8"><CloseButton onClick={close} /></div>
            <RequestReceived>
              <Button onClick={() => setView("services")}>Explore other services</Button>
              <Button primary onClick={close}>Done</Button>
            </RequestReceived>
          </>
        ) : (
          <>
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-g-gray-200 px-4 py-6 sm:px-8">
              <div className="flex items-start gap-2">
                {view === "form" && (
                  <button type="button" aria-label="Back to services" onClick={() => setView("services")} className="flex h-[30px] items-center text-g-gray-600 hover:text-g-gray-800">
                    <ArrowLeftIcon />
                  </button>
                )}
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-medium leading-[30px] text-g-gray-800">
                    {view === "services" ? "More ways to reach and grow your audience" : "Request a call"}
                  </h2>
                  <p className="text-sm leading-5 text-g-gray-600">
                    {view === "services"
                      ? "Data Axle can help you activate your lists, expand your reach, and connect with more customers across campaigns, advertising, search, and the web."
                      : "Tell us what you’re interested in, and a Data Axle representative will contact you."}
                  </p>
                </div>
              </div>
              <CloseButton onClick={close} disabled={request.submitting} />
            </div>

            <div ref={scroll} className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-6 sm:px-8">
              {view === "services" ? (
                <>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {ADDITIONAL_SERVICES.map((s) => (
                      <article key={s.id} className="flex flex-col gap-4 rounded-lg border border-g-gray-200 p-4">
                        <div className="flex items-start gap-4">
                          <IconTile icon={SERVICE_ICONS[s.id]} />
                          <div className="flex min-w-0 flex-col gap-1">
                            <p className="text-xs leading-[18px] text-g-gray-500">{s.category}</p>
                            <h3 className="text-base font-medium leading-6 text-g-gray-800">{s.title}</h3>
                            <p className="text-sm leading-5 text-g-gray-600">{s.detailedDescription}</p>
                            <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm leading-5 text-g-gray-600">
                              {s.benefits.map((b) => <li key={b}>{b}</li>)}
                            </ul>
                          </div>
                        </div>
                        <Button onClick={() => open(s.id)} ariaLabel={`Request a call about ${s.a11yLabel}`} className="mt-auto ml-14 self-start">Request a call</Button>
                      </article>
                    ))}
                  </div>
                  <InlineAlert tone="blue">
                    Not sure where to start? Call <PhoneLink />, and our team will help you choose the right service.
                  </InlineAlert>
                </>
              ) : (
                <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
                  <TalkNow />
                  <ServiceRequestFields request={request} servicesLabel="Services you’re interested in">
                    <div className="flex flex-col gap-2">
                      <FieldLabel optional>What would you like to achieve?</FieldLabel>
                      <Dropdown up label="What would you like to achieve?" placeholder="Select a goal" value={goal} options={[...SERVICE_GOAL_OPTIONS]} onChange={setGoal} />
                    </div>
                    <label className="flex flex-col gap-2">
                      <FieldLabel optional>Anything else we should know?</FieldLabel>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={2}
                        className="w-full resize-none rounded-lg border border-g-gray-300 px-4 py-2 text-sm leading-5 text-g-gray-800 focus:border-g-blue-600 focus:outline-none"
                      />
                    </label>
                  </ServiceRequestFields>
                </div>
              )}
            </div>

            {view === "form" && (
              <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-g-gray-200 px-4 py-4 sm:flex-row sm:justify-end sm:px-8">
                <Button onClick={() => setView("services")} disabled={request.submitting}>Cancel</Button>
                <Button primary onClick={request.submit} disabled={request.submitting}>Request a call</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
