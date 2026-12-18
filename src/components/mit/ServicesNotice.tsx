/**
 * MIT · additional services: requesting a call sends it straight away (no form) and shows a confirmation.
 * One toast host in App; any services entry point calls `requestServiceCall` or `notifyServices`.
 * How long the message stays is to be confirmed with engineering (Pranav).
 */
import { useCallback, useEffect, useState } from "react";
import Toast from "../Toast";
import { trackAdditionalServices, type AdditionalServiceCardId, type AdditionalServicesEventProps } from "../../data/additionalServices";

const EVENT = "sg-services-notice";

export const SERVICE_CALL_REQUESTED = "Your Data Axle rep will reach out to you shortly.";
export const SERVICES_BANNER_CLOSED = "You can still explore services anytime from Help, at the bottom right of your screen.";

export function notifyServices(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

export function requestServiceCall(service: AdditionalServiceCardId, source: NonNullable<AdditionalServicesEventProps["source"]>) {
  trackAdditionalServices("service_request_submitted", { service, source });
  notifyServices(SERVICE_CALL_REQUESTED);
}

export default function ServicesNotice() {
  const [message, setMessage] = useState<string | null>(null);
  const [key, setKey] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      setKey((k) => k + 1);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const close = useCallback(() => setMessage(null), []);
  return message ? <Toast key={key} message={message} type="success" z="z-[97]" onClose={close} /> : null;
}
