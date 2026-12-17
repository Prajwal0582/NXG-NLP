/**
 * Shared parts for the MIT flows (additional services, Buyer Intent, "What next?").
 * Same dialog, fields and buttons as the rest of the prototype; values from NXG/design-system tokens.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck } from "@fortawesome/free-regular-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  ADDITIONAL_SERVICES_PHONE,
  ADDITIONAL_SERVICES_TEL,
  SERVICE_INTEREST_OPTIONS,
  type ServiceInterestId,
} from "../../data/additionalServices";
import { CheckboxLabel, InlineAlert, XmarkIcon } from "../admin/AdminParts";

export const SHADOW =
  "shadow-[0px_1px_3px_rgba(71,84,103,0.04),0px_5px_5px_rgba(71,84,103,0.03),0px_11px_7px_rgba(71,84,103,0.02),0px_19px_8px_rgba(71,84,103,0.01)]";

/** Locks page scroll, keeps Tab inside, closes on Escape and returns focus. */
export function useDialog(onEscape: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const escape = useRef(onEscape);
  escape.current = onEscape;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return escape.current();
      if (e.key !== "Tab" || !ref.current) return;
      const items = Array.from(
        ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), textarea, a[href]"),
      ).filter((el) => el.tabIndex !== -1);
      if (!items.length) return;
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);
  return ref;
}

export function CloseButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 shrink-0 items-center justify-center rounded-md text-g-gray-600 hover:bg-g-gray-100 disabled:opacity-50"
    >
      <XmarkIcon />
    </button>
  );
}

/** Title, scrolling body, footer with right-aligned buttons. */
export function Dialog({
  title,
  subtitle,
  chip,
  width,
  busy = false,
  onClose,
  onEscape,
  footer,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  chip?: ReactNode;
  width: string;
  busy?: boolean;
  onClose: () => void;
  onEscape?: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  const ref = useDialog(() => !busy && (onEscape ?? onClose)());
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[rgba(29,41,57,0.6)] p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl bg-g-white animate-fade-in focus:outline-none ${SHADOW} ${width}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 px-4 pt-6 pb-4 sm:px-8 sm:pt-8">
          <div className="flex flex-col items-start gap-2">
            {chip}
            <h2 id={titleId} className="text-xl font-medium leading-[30px] text-g-gray-800">{title}</h2>
            {subtitle && <p className="text-sm leading-5 text-g-gray-600">{subtitle}</p>}
          </div>
          <CloseButton onClick={onClose} disabled={busy} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 pb-6 sm:px-8">{children}</div>
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-g-gray-200 px-4 py-4 sm:flex-row sm:justify-end sm:px-8">{footer}</div>
      </div>
    </div>
  );
}

/** Genie Button md: 40px, radius 8. */
export function Button({
  primary = false,
  children,
  onClick,
  disabled,
  className = "",
  ariaLabel,
}: {
  primary?: boolean;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-10 shrink-0 items-center justify-center rounded-lg border px-4 text-sm font-medium leading-5 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        primary
          ? "border-g-blue-600 bg-g-blue-600 text-g-white hover:bg-g-blue-700"
          : "border-g-gray-300 bg-g-white text-g-gray-600 hover:bg-g-gray-50"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function IconTile({ icon, className = "bg-g-blue-100 text-g-blue-600" }: { icon: IconDefinition; className?: string }) {
  return (
    <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${className}`} aria-hidden>
      <FontAwesomeIcon icon={icon} className="text-base" />
    </span>
  );
}

/** One-line recommendation above a list: title, chip, text, button, dismiss. */
export function RecommendationBanner({
  tone,
  title,
  chip,
  cta,
  onCta,
  onDismiss,
  children,
}: {
  tone: "blue" | "purple";
  title: string;
  chip: ReactNode;
  cta: string;
  onCta: (el: HTMLElement) => void;
  onDismiss: () => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`mb-4 flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center ${
        tone === "blue" ? "border-g-blue-200 bg-g-blue-50" : "border-[#E3DFFE] bg-[#F8F7FF]"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-medium leading-6 text-g-gray-800">{title}</h2>
          {chip}
        </div>
        <p className="text-sm leading-5 text-g-gray-600">{children}</p>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={(e) => onCta(e.currentTarget)}
          className="h-8 rounded-md border border-g-gray-300 bg-g-white px-3 text-sm font-medium leading-5 text-g-gray-600 hover:bg-g-gray-50"
        >
          {cta}
        </button>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="flex size-8 items-center justify-center rounded-md text-g-gray-600 hover:bg-g-white"
        >
          <XmarkIcon />
        </button>
      </div>
    </section>
  );
}

export function PhoneLink({ children = ADDITIONAL_SERVICES_PHONE }: { children?: ReactNode }) {
  return (
    <a href={`tel:${ADDITIONAL_SERVICES_TEL}`} className="font-medium text-g-blue-600 hover:text-g-blue-700 hover:underline">
      {children}
    </a>
  );
}

export function TalkNow() {
  return (
    <InlineAlert tone="blue">
      Prefer to talk now? <PhoneLink>Call {ADDITIONAL_SERVICES_PHONE}</PhoneLink>
    </InlineAlert>
  );
}

export function FieldLabel({ children, optional }: { children: ReactNode; optional?: boolean }) {
  return (
    <span className="text-sm font-medium leading-5 text-g-gray-700">
      {children} {optional && <span className="font-normal text-g-gray-500">(optional)</span>}
    </span>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <span role="alert" className="text-xs leading-[18px] text-[#B52519]">{children}</span> : null;
}

/** Genie TextField md: 40px, radius 8. */
export const FIELD =
  "h-10 w-full rounded-lg border bg-g-white px-4 text-sm leading-5 text-g-gray-800 placeholder:text-g-gray-500 focus:border-g-blue-600 focus:outline-none";

function TextField({ label, value, onChange, error, type = "text" }: { label: string; value: string; onChange: (v: string) => void; error?: string; type?: string }) {
  return (
    <label className="flex flex-col gap-2">
      <FieldLabel>{label}</FieldLabel>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={`${FIELD} ${error ? "border-[#B52519]" : "border-g-gray-300"}`}
      />
      <ErrorText>{error}</ErrorText>
    </label>
  );
}

/* ── Request a call ──────────────────────────────────────────── */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d\s().+-]{7,}$/;
const PROFILE = { name: "Sarah Mitchell", company: "Data Axle", email: "sarah@company.com", phone: "(206) 555-0142" };

/** State and checks for the request form, shared by the Smart Search dialog and the Saved lists drawer. */
export function useServiceRequest(initial: ServiceInterestId[], onSent: (first: ServiceInterestId) => void) {
  const [profile, setProfile] = useState(PROFILE);
  const [selected, setSelected] = useState<ServiceInterestId[]>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  /** "Help me choose" clears the others, and the other way round. */
  function toggle(id: ServiceInterestId) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : id === "help-choose" ? [id] : [...prev.filter((x) => x !== "help-choose"), id],
    );
    setErrors(({ services: _, ...rest }) => rest);
  }

  async function submit() {
    if (submitting) return;
    const next: Record<string, string> = {};
    if (!profile.name.trim()) next.name = "Enter your name.";
    if (!profile.company.trim()) next.company = "Enter your company.";
    if (!EMAIL_RE.test(profile.email.trim())) next.email = "Enter a valid business email.";
    if (!PHONE_RE.test(profile.phone.trim())) next.phone = "Enter a phone number so we can call you.";
    if (!selected.length) next.services = "Select at least one service.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 650));
    setSubmitting(false);
    onSent(selected[0]);
  }

  return { profile, setProfile, selected, setSelected, errors, setErrors, submitting, toggle, submit };
}

export type ServiceRequest = ReturnType<typeof useServiceRequest>;

export function ServiceRequestFields({ request, servicesLabel, children }: { request: ServiceRequest; servicesLabel: string; children?: ReactNode }) {
  const { profile, setProfile, selected, errors, toggle } = request;
  const field = (key: keyof typeof PROFILE, label: string, type?: string) => (
    <TextField label={label} type={type} value={profile[key]} error={errors[key]} onChange={(v) => setProfile((p) => ({ ...p, [key]: v }))} />
  );
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {field("name", "Name")}
        {field("company", "Company")}
        {field("email", "Business email", "email")}
        {field("phone", "Phone", "tel")}
      </div>
      <div className="flex flex-col gap-4" role="group" aria-label={servicesLabel}>
        <FieldLabel>{servicesLabel}</FieldLabel>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SERVICE_INTEREST_OPTIONS.map((o) => (
            <CheckboxLabel key={o.id} label={o.label} checked={selected.includes(o.id)} onChange={() => toggle(o.id)} />
          ))}
        </div>
        <ErrorText>{errors.services}</ErrorText>
      </div>
      {children}
      <p className="text-xs leading-[18px] text-g-gray-500">Submitting a request does not start a service or campaign.</p>
    </>
  );
}

export function RequestReceived({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-10 text-center" role="status">
      <span className="flex size-12 items-center justify-center rounded-full bg-[#F2F9F7] text-g-green-600">
        <FontAwesomeIcon icon={faCircleCheck} className="text-[22px]" />
      </span>
      <h2 className="mt-4 text-xl font-medium leading-[30px] text-g-gray-800">Request received</h2>
      <p className="mt-2 max-w-md text-sm leading-5 text-g-gray-600">
        Our team will contact you to discuss the services that best fit your goals.
      </p>
      <div className="mt-6 flex gap-2">{children}</div>
    </div>
  );
}
