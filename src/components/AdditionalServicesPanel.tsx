import { useEffect, useRef, type ReactNode } from "react";
import {
  ADDITIONAL_SERVICES,
  ADDITIONAL_SERVICES_PHONE,
  ADDITIONAL_SERVICES_TEL,
  trackAdditionalServices,
  type AdditionalServiceCardId,
  type ServiceInterestId,
} from "../data/additionalServices";

interface AdditionalServicesPanelProps {
  databaseMode: "business" | "consumer";
  currentSearchPresent: boolean;
  onRequestCall: (payload: {
    cardId: AdditionalServiceCardId;
    interests: ServiceInterestId[];
    triggerEl: HTMLElement | null;
  }) => void;
}

function EnvelopeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2.5" y="4.5" width="15" height="11" rx="1.5" />
      <path d="m3.5 5.5 6.5 5 6.5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AdsIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3" y="4" width="14" height="11" rx="1.5" />
      <path d="M7 15.5h6" strokeLinecap="round" />
      <path d="M6.5 8h7M6.5 11h4" strokeLinecap="round" />
    </svg>
  );
}

function LookalikeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <circle cx="10" cy="10" r="6.5" />
      <circle cx="10" cy="10" r="3.5" />
      <circle cx="10" cy="10" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

function SearchWebIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <circle cx="8.5" cy="8.5" r="4.75" />
      <path d="m12.5 12.5 4 4" strokeLinecap="round" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="size-3.5 shrink-0" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path
        d="M3.2 2.8c.3-.6.9-.9 1.5-.8l1.7.4c.5.1.8.6.8 1.1l-.2 1.5c0 .3-.2.6-.5.7L5.5 6.4a8.4 8.4 0 0 0 4.1 4.1l.7-1c.2-.3.5-.4.8-.4l1.5.2c.5 0 1 .3 1.1.8l.4 1.7c.1.6-.2 1.2-.8 1.5-.7.4-1.6.6-2.5.5C6.6 13.5 2.5 9.4 2.3 5.3c-.1-.9.1-1.8.9-2.5Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const ICONS: Record<AdditionalServiceCardId, ReactNode> = {
  "email-direct-mail": <EnvelopeIcon />,
  "meta-ads": <AdsIcon />,
  lookalike: <LookalikeIcon />,
  "search-web": <SearchWebIcon />,
};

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
      <h2
        id="additional-services-heading"
        className="text-center text-[14px] font-semibold leading-5 text-g-gray-800 sm:text-left sm:text-[15px] sm:leading-6"
      >
        Explore more ways salesgenie can help you reach customers and grow your business.
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4">
        {ADDITIONAL_SERVICES.map((service) => (
          <button
            key={service.id}
            type="button"
            onClick={(e) => openCard(service.id, service.preselectInterests, e.currentTarget)}
            aria-label={`Request a call about ${service.a11yLabel}`}
            className="box-border flex min-h-[112px] flex-col rounded-xl border-2 border-g-gray-200 bg-white p-4 text-left transition-[background-color,border-color] duration-100 hover:border-g-blue-200 hover:bg-g-blue-50/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600 active:border-g-blue-600 active:bg-g-blue-50"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-g-blue-100 text-g-blue-600">
              {ICONS[service.id]}
            </span>
            <p className="mt-3 text-[15px] font-semibold leading-5 text-g-gray-800">{service.category}</p>
            <p className="mt-1 text-[13px] leading-5 text-g-gray-500">{service.shortDescription}</p>
          </button>
        ))}
      </div>

      <p className="mt-4 flex flex-col gap-1 text-[13px] leading-5 text-g-gray-500 sm:flex-row sm:items-center sm:gap-2">
        <span className="inline-flex items-center gap-1.5 text-g-blue-700">
          <PhoneIcon />
          <span className="sr-only">Phone</span>
        </span>
        <span>
          Not sure which service is right for you? Call our team at{" "}
          <a
            href={`tel:${ADDITIONAL_SERVICES_TEL}`}
            className="font-medium text-g-blue-600 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
            aria-label={`Call our team at ${ADDITIONAL_SERVICES_PHONE}`}
            onClick={(e) => e.stopPropagation()}
          >
            {ADDITIONAL_SERVICES_PHONE}
          </a>
          .
        </span>
      </p>
    </section>
  );
}
