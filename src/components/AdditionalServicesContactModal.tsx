import { useState } from "react";
import {
  SERVICE_GOAL_OPTIONS,
  SERVICE_REVENUE_OPTIONS,
  trackAdditionalServices,
  type ServiceInterestId,
} from "../data/additionalServices";
import { Dropdown } from "./admin/AdminParts";
import { Button, Dialog, FieldLabel, RequestReceived, ServiceRequestFields, SHADOW, TalkNow, useDialog, useServiceRequest } from "./mit/MitParts";

interface AdditionalServicesContactModalProps {
  databaseMode: "business" | "consumer";
  currentSearchPresent: boolean;
  currentSearch?: string;
  initialInterests?: ServiceInterestId[];
  onClose: () => void;
}

function Sent({ onClose }: { onClose: () => void }) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[rgba(29,41,57,0.6)] p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Request received" tabIndex={-1} className={`w-full max-w-[464px] rounded-xl bg-g-white focus:outline-none ${SHADOW}`}>
        <RequestReceived><Button onClick={onClose}>Done</Button></RequestReceived>
      </div>
    </div>
  );
}

/** Smart Search home › service card: request a call. */
export default function AdditionalServicesContactModal({
  databaseMode,
  currentSearchPresent,
  currentSearch,
  initialInterests = [],
  onClose,
}: AdditionalServicesContactModalProps) {
  const [sent, setSent] = useState(false);
  const [goal, setGoal] = useState<string>("Reach more potential customers");
  const [revenue, setRevenue] = useState<string>("Prefer not to say");
  const request = useServiceRequest(initialInterests, (service) => {
    trackAdditionalServices("service_request_submitted", {
      service,
      database_mode: databaseMode,
      source: "nlp_landing_page",
      current_search_present: currentSearchPresent,
    });
    setSent(true);
  });

  if (sent) return <Sent onClose={onClose} />;

  return (
    <Dialog
      title="Have our team run your campaign"
      subtitle="Tell us what you’d like to run, and a Data Axle representative will contact you."
      width="max-w-[640px]"
      busy={request.submitting}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={request.submitting}>Cancel</Button>
          <Button primary onClick={request.submit} disabled={request.submitting}>Request a call</Button>
        </>
      }
    >
      <TalkNow />
      <ServiceRequestFields request={request} servicesLabel="What should we run?">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <FieldLabel optional>What do you want to achieve?</FieldLabel>
            <Dropdown up label="What do you want to achieve?" value={goal} options={[...SERVICE_GOAL_OPTIONS]} onChange={setGoal} />
          </div>
          <div className="flex flex-col gap-2">
            <FieldLabel optional>What is your business’s annual revenue?</FieldLabel>
            <Dropdown up label="Annual revenue" value={revenue} options={[...SERVICE_REVENUE_OPTIONS]} onChange={setRevenue} />
          </div>
        </div>
        {currentSearch && (
          <p className="text-xs leading-[18px] text-g-gray-500">
            Context from your current search may be shared with the team to help prepare for the call.
          </p>
        )}
      </ServiceRequestFields>
    </Dialog>
  );
}
