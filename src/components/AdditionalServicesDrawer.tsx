import { useEffect, useState } from "react";
import { ADDITIONAL_SERVICES, trackAdditionalServices, type AdditionalServicesEventProps } from "../data/additionalServices";
import { InlineAlert } from "./admin/AdminParts";
import { CloseButton, IconTile, PhoneLink, useDialog } from "./mit/MitParts";
import { requestServiceCall } from "./mit/ServicesNotice";
import { SERVICE_ICONS } from "./mit/serviceIcons";

/**
 * Explore services: bottom drawer with the four services.
 * A whole card, or its Request a call, sends the request at once and shows the confirmation (meeting 18 Dec).
 */
export default function AdditionalServicesDrawer({
  listCount,
  source = "saved_lists_notification",
  onClose,
}: {
  listCount?: number;
  source?: NonNullable<AdditionalServicesEventProps["source"]>;
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);

  function close() {
    if (closing) return;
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
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-g-gray-200 px-4 py-6 sm:px-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-medium leading-[30px] text-g-gray-800">More ways to reach and grow your audience</h2>
            <p className="text-sm leading-5 text-g-gray-600">
              Data Axle can help you activate your lists, expand your reach, and connect with more customers across campaigns, advertising, search, and the web.
            </p>
          </div>
          <CloseButton onClick={close} />
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {ADDITIONAL_SERVICES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => requestServiceCall(s.id, source)}
                aria-label={`Request a call about ${s.a11yLabel}`}
                className="group flex flex-col gap-4 rounded-lg border border-g-gray-200 bg-g-white p-4 text-left transition-colors hover:border-g-blue-600 focus-visible:border-g-blue-600 focus-visible:outline-none"
              >
                <span className="flex items-start gap-4">
                  <IconTile icon={SERVICE_ICONS[s.id]} />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs leading-[18px] text-g-gray-500">{s.category}</span>
                    <span className="text-base font-medium leading-6 text-g-gray-800">{s.title}</span>
                    <span className="text-sm leading-5 text-g-gray-600">{s.detailedDescription}</span>
                    <span className="mt-2 flex flex-col gap-1 pl-5 text-sm leading-5 text-g-gray-600">
                      {s.benefits.map((b) => <span key={b} className="list-item list-disc">{b}</span>)}
                    </span>
                  </span>
                </span>
                {/* Looks like the Genie secondary button; the whole card is the control. */}
                <span className="mt-auto ml-14 flex h-10 items-center self-start rounded-lg border border-g-gray-300 bg-g-white px-4 text-sm font-medium leading-5 text-g-gray-600 group-hover:bg-g-gray-50">
                  Request a call
                </span>
              </button>
            ))}
          </div>
          <InlineAlert tone="blue">
            Not sure where to start? Call <PhoneLink />, and our team will help you choose the right service.
          </InlineAlert>
        </div>
      </div>
    </div>
  );
}
