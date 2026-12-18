/**
 * MIT · additional services: short messages (banner closed). One toast host in App.
 * Requests never use a toast: they show "Request received" in the services drawer (user, 18 Dec).
 */
import { useCallback, useEffect, useState } from "react";
import Toast from "../Toast";

const EVENT = "sg-services-notice";

export const SERVICES_BANNER_CLOSED = "You can still explore services anytime from the Knowledge hub, on the right of your screen.";

export function notifyServices(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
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
