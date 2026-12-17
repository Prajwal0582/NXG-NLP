import { useEffect, useRef } from "react";
import {
  ADDITIONAL_SERVICES,
  trackAdditionalServices,
  type AdditionalServiceCardId,
  type ServiceInterestId,
} from "../data/additionalServices";
import { IconTile, PhoneLink } from "./mit/MitParts";
import { SERVICE_ICONS } from "./mit/serviceIcons";

interface AdditionalServicesPanelProps {
  databaseMode: "business" | "consumer";
  currentSearchPresent: boolean;
  onRequestCall: (payload: {
    cardId: AdditionalServiceCardId;
    interests: ServiceInterestId[];
    triggerEl: HTMLElement | null;
  }) => void;
}

/**
 * Compact Additional services discovery — no enclosing panel.
 * Cards act as buttons that open the shared request-a-call form.
 */
export default function AdditionalServicesPanel({
  databaseMode,
  currentSearchPresent,
  onRequestCall,
}: AdditionalServicesPanelProps) {
  const impressed = useRef(false);

  useEffect(() => {
    if (impressed.current) return;
    impressed.current = true;
    trackAdditionalServices("additional_services_viewed", {
      database_mode: databaseMode,
      source: "nlp_landing_page",
      current_search_present: currentSearchPresent,
    });
  }, [databaseMode, currentSearchPresent]);

  function openCard(cardId: AdditionalServiceCardId, interests: ServiceInterestId[], el: HTMLElement) {
    trackAdditionalServices("service_request_call_selected", {
      service: cardId,
      database_mode: databaseMode,
      source: "nlp_landing_page",
      current_search_present: currentSearchPresent,
    });
    trackAdditionalServices("service_request_form_opened", {
      service: cardId,
      database_mode: databaseMode,
      source: "nlp_landing_page",
      current_search_present: currentSearchPresent,
    });
    onRequestCall({ cardId, interests, triggerEl: el });
  }

  return (
    <section aria-labelledby="additional-services-heading" className="w-full">
      <h2 id="additional-services-heading" className="text-base font-medium leading-6 text-g-gray-800">
        Explore more ways Salesgenie can help you reach customers and grow your business.
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ADDITIONAL_SERVICES.map((service) => (
          <button
            key={service.id}
            type="button"
            onClick={(e) => openCard(service.id, service.preselectInterests, e.currentTarget)}
            aria-label={`Request a call about ${service.a11yLabel}`}
            className="flex flex-col gap-4 rounded-lg border border-g-gray-200 bg-g-white p-4 text-left transition-colors hover:border-g-blue-600"
          >
            <IconTile icon={SERVICE_ICONS[service.id]} />
            <span className="flex flex-col gap-1">
              <span className="text-base font-medium leading-6 text-g-gray-800">{service.category}</span>
              <span className="text-sm leading-5 text-g-gray-600">{service.shortDescription}</span>
            </span>
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm leading-5 text-g-gray-600">
        Not sure which service is right for you? Call our team at <PhoneLink />.
      </p>
    </section>
  );
}
