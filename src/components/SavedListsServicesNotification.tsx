import { useEffect, useRef } from "react";
import { RecommendationBanner } from "./mit/MitParts";
import { trackAdditionalServices } from "../data/additionalServices";

interface SavedListsServicesNotificationProps {
  listCount: number;
  onExplore: (triggerEl: HTMLElement) => void;
  onDismiss: () => void;
}

/** Saved lists: opens the additional services drawer. */
export default function SavedListsServicesNotification({
  listCount,
  onExplore,
  onDismiss,
}: SavedListsServicesNotificationProps) {
  const impressed = useRef(false);

  useEffect(() => {
    if (impressed.current) return;
    impressed.current = true;
    trackAdditionalServices("saved_lists_services_notification_impression", {
      source: "saved_lists_notification",
      saved_list_count: listCount,
    });
  }, [listCount]);

  const track = (event: "saved_lists_services_notification_opened" | "saved_lists_services_notification_dismissed") =>
    trackAdditionalServices(event, { source: "saved_lists_notification", saved_list_count: listCount });

  return (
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
        onDismiss();
      }}
    >
      Turn your audience into action with managed campaigns, digital advertising, lookalike audiences, search marketing, and website services.
    </RecommendationBanner>
  );
}
