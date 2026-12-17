import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ADDITIONAL_SERVICES,
  ADDITIONAL_SERVICES_PHONE,
  ADDITIONAL_SERVICES_TEL,
  SERVICE_GOAL_OPTIONS,
  SERVICE_INTEREST_OPTIONS,
  trackAdditionalServices,
  type AdditionalServiceCardId,
  type ServiceGoalOption,
  type ServiceInterestId,
} from "../data/additionalServices";
import { IntentFeatureChip, INTENT_ADDON_COLORS } from "./IntentFeatureChip";

type DrawerView = "services" | "requestForm" | "requestSuccess";

interface AdditionalServicesDrawerProps {
  listCount: number;
  onClose: () => void;
}

const PROFILE = {
  name: "Sarah Mitchell",
  company: "Data Axle",
  email: "sarah@company.com",
  phone: "(206) 555-0142",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d\s().+-]{7,}$/;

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

function PhoneNoteIcon() {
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
 * Bottom drawer for Additional Services on Saved Lists.
 * Views: services → requestForm → requestSuccess (in-drawer; no stacked modal).
 */
export default function AdditionalServicesDrawer({ listCount, onClose }: AdditionalServicesDrawerProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const servicesScrollRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const servicesScrollTop = useRef(0);
  const formDraft = useRef<{
    name: string;
    company: string;
    email: string;
    phone: string;
    selected: ServiceInterestId[];
    goal: ServiceGoalOption;
    note: string;
  } | null>(null);

  const [closing, setClosing] = useState(false);
  const [view, setView] = useState<DrawerView>("services");
  const [activeService, setActiveService] = useState<AdditionalServiceCardId | null>(null);

  const [name, setName] = useState(PROFILE.name);
  const [company, setCompany] = useState(PROFILE.company);
  const [email, setEmail] = useState(PROFILE.email);
  const [phone, setPhone] = useState(PROFILE.phone);
  const [selected, setSelected] = useState<Set<ServiceInterestId>>(new Set());
  const [goal, setGoal] = useState<ServiceGoalOption>("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  function finishClose() {
    trackAdditionalServices("additional_services_drawer_closed", {
      source: "saved_lists_notification",
      saved_list_count: listCount,
    });
    onClose();
  }

  function requestClose() {
    if (closing || submittingRef.current) return;
    if (view === "requestForm" && formHasEdits()) {
      const discard = window.confirm("Discard your request and close?");
      if (!discard) return;
    }
    setClosing(true);
    window.setTimeout(finishClose, 280);
  }

  function formHasEdits() {
    return (
      note.trim().length > 0 ||
      goal !== "" ||
      name !== PROFILE.name ||
      company !== PROFILE.company ||
      email !== PROFILE.email ||
      phone !== PROFILE.phone
    );
  }

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    trackAdditionalServices("additional_services_drawer_opened", {
      source: "saved_lists_notification",
      saved_list_count: listCount,
    });

    function focusables() {
      const root = dialogRef.current;
      if (!root) return [] as HTMLElement[];
      return Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      );
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        requestClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      previouslyFocused.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openRequest(serviceId: AdditionalServiceCardId) {
    const service = ADDITIONAL_SERVICES.find((s) => s.id === serviceId);
    if (!service) return;
    servicesScrollTop.current = servicesScrollRef.current?.scrollTop ?? 0;
    setActiveService(serviceId);
    const draft = formDraft.current;
    if (draft) {
      setName(draft.name);
      setCompany(draft.company);
      setEmail(draft.email);
      setPhone(draft.phone);
      setGoal(draft.goal);
      setNote(draft.note);
      setSelected(new Set([...draft.selected, ...service.preselectInterests]));
    } else {
      setSelected(new Set(service.preselectInterests));
    }
    setFieldErrors({});
    setFormError(null);
    trackAdditionalServices("additional_service_request_selected", {
      service: serviceId,
      source: "saved_lists_notification",
    });
    trackAdditionalServices("service_request_form_started", {
      service: serviceId,
      source: "saved_lists_notification",
    });
    setView("requestForm");
  }

  function backToServices() {
    formDraft.current = {
      name,
      company,
      email,
      phone,
      selected: [...selected],
      goal,
      note,
    };
    setView("services");
    requestAnimationFrame(() => {
      if (servicesScrollRef.current) servicesScrollRef.current.scrollTop = servicesScrollTop.current;
    });
  }

  function toggleInterest(id: ServiceInterestId) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (id === "help-choose") {
        if (next.has("help-choose")) next.delete("help-choose");
        else {
          next.clear();
          next.add("help-choose");
        }
        return next;
      }
      next.delete("help-choose");
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setFieldErrors((e) => {
      if (!e.services) return e;
      const { services: _, ...rest } = e;
      return rest;
    });
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Enter your name.";
    if (!company.trim()) next.company = "Enter your company.";
    if (!email.trim() || !EMAIL_RE.test(email.trim())) next.email = "Enter a valid business email.";
    if (!phone.trim() || !PHONE_RE.test(phone.trim())) next.phone = "Enter a phone number so we can call you.";
    if (selected.size === 0) next.services = "Select at least one service.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit() {
    if (submittingRef.current) return;
    if (!validate()) return;
    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await new Promise((r) => window.setTimeout(r, 650));
      trackAdditionalServices("service_request_submitted", {
        service: activeService ?? [...selected][0],
        source: "saved_lists_notification",
      });
      trackAdditionalServices("service_request_succeeded", {
        service: activeService ?? [...selected][0],
        source: "saved_lists_notification",
      });
      formDraft.current = null;
      setView("requestSuccess");
    } catch {
      trackAdditionalServices("service_request_failed", {
        source: "saved_lists_notification",
      });
      setFormError("We couldn’t send your request. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const fieldClass =
    "mt-1.5 h-10 w-full rounded-lg border border-g-gray-300 bg-white px-3 text-sm text-g-gray-800 placeholder:text-g-gray-400 focus:border-g-blue-600 focus:outline-none focus:ring-1 focus:ring-g-blue-600";

  return (
    <div className="fixed inset-0 z-[90]">
      <div
        aria-hidden
        onClick={requestClose}
        className={`absolute inset-0 bg-[#101828]/50 ${closing ? "drawer-backdrop-out" : "drawer-backdrop-in"}`}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className={`absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl focus:outline-none sm:inset-x-6 ${
          closing ? "drawer-sheet-out" : "drawer-sheet-in"
        }`}
        style={{
          maxHeight: view === "services" ? "min(92vh, 920px)" : "min(85vh, 820px)",
          height: view === "services" ? "auto" : undefined,
        }}
      >
        {/* Sticky header */}
        <div className="shrink-0 border-b border-[#D8DEE8] px-7 pb-5 pt-6 sm:px-8">
          {view === "services" ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <h2 id={titleId} className="text-[20px] font-semibold leading-7 text-g-gray-800 sm:text-[22px] sm:leading-7">
                    More ways to reach and grow your audience
                  </h2>
                  <IntentFeatureChip label="Additional Services" />
                </div>
                <button
                  type="button"
                  onClick={requestClose}
                  aria-label="Close additional services"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg text-g-gray-500 hover:bg-[#F8F7FF] hover:text-g-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9]"
                >
                  <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              <p
                id={descId}
                className="mt-3 whitespace-nowrap text-[13px] leading-5 text-g-gray-500 max-[1100px]:whitespace-normal sm:text-sm"
              >
                Data Axle can help you activate your lists, expand your reach, and connect with more customers across
                campaigns, advertising, search, and the web.
              </p>
            </>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {view === "requestForm" ? (
                  <>
                    <button
                      type="button"
                      onClick={backToServices}
                      className="mb-1 text-sm font-medium text-g-blue-600 hover:text-g-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
                    >
                      ← Back to services
                    </button>
                    <h2 id={titleId} className="text-lg font-semibold leading-7 text-g-gray-800">
                      Request a call
                    </h2>
                    <p id={descId} className="mt-1 text-sm leading-5 text-g-gray-500">
                      Tell us what you’re interested in, and a Data Axle representative will contact you.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#D1FADF] bg-[#ECFDF3] px-3 py-2 text-[13px] leading-5 text-[#027A48]">
                      <span>Prefer to talk now?</span>
                      <a
                        href={`tel:${ADDITIONAL_SERVICES_TEL}`}
                        className="font-semibold underline-offset-2 hover:underline"
                        aria-label={`Prefer to talk now? Call ${ADDITIONAL_SERVICES_PHONE}`}
                      >
                        Call {ADDITIONAL_SERVICES_PHONE}
                      </a>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 id={titleId} className="text-lg font-semibold leading-7 text-g-gray-800">
                      Request received
                    </h2>
                    <p id={descId} className="mt-1 text-sm leading-5 text-g-gray-500">
                      Our team will contact you to discuss the services that best fit your goals.
                    </p>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label="Close additional services"
                className="flex size-10 shrink-0 items-center justify-center rounded-lg text-g-gray-500 hover:bg-[#F8F7FF] hover:text-g-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9]"
              >
                <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        {view === "services" ? (
          <div ref={servicesScrollRef} className="px-7 pb-6 pt-5 sm:px-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-stretch">
              {ADDITIONAL_SERVICES.map((service) => (
                <article
                  key={service.id}
                  className="flex h-full flex-col rounded-xl border border-[#D6DCE5] bg-white p-5 transition-[background-color,border-color] duration-150 hover:border-[#C9C2F0] hover:bg-[#F8F7FF]/60"
                >
                  <span
                    className="flex size-10 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: INTENT_ADDON_COLORS.solid }}
                  >
                    {ICONS[service.id]}
                  </span>
                  <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#764FD9]">
                    {service.category}
                  </p>
                  <h3 className="mt-1 text-[15px] font-semibold leading-5 text-g-gray-800">{service.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-5 text-g-gray-500">{service.detailedDescription}</p>
                  <ul className="mt-3 flex list-disc flex-col gap-1 pl-4 text-[13px] leading-5 text-g-gray-600">
                    {service.benefits.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      onClick={() => openRequest(service.id)}
                      aria-label={`Request a call about ${service.a11yLabel}`}
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-g-gray-300 bg-white px-3 text-sm font-medium text-g-gray-700 hover:border-[#C9C2F0] hover:bg-[#F8F7FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#764FD9]"
                    >
                      Request a call
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div
              className="mt-5 flex items-start gap-3 rounded-xl border border-[#D6DCE5] px-4 py-3.5 sm:items-center"
              style={{ backgroundColor: INTENT_ADDON_COLORS.tint }}
            >
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[#764FD9] sm:mt-0">
                <PhoneNoteIcon />
              </span>
              <p className="text-[13px] leading-5 text-g-gray-600">
                Not sure where to start? Call{" "}
                <a
                  href={`tel:${ADDITIONAL_SERVICES_TEL}`}
                  className="font-medium text-g-blue-600 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-g-blue-600"
                  aria-label={`Call our team at ${ADDITIONAL_SERVICES_PHONE}`}
                >
                  {ADDITIONAL_SERVICES_PHONE}
                </a>
                , and our team will help you choose the right service.
              </p>
            </div>
          </div>
        ) : null}

        {view === "requestForm" ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} aria-invalid={Boolean(fieldErrors.name)} />
                  {fieldErrors.name ? <span className="mt-1 block text-xs text-[#B42318]" role="alert">{fieldErrors.name}</span> : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Company</span>
                  <input value={company} onChange={(e) => setCompany(e.target.value)} className={fieldClass} aria-invalid={Boolean(fieldErrors.company)} />
                  {fieldErrors.company ? <span className="mt-1 block text-xs text-[#B42318]" role="alert">{fieldErrors.company}</span> : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Business email</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} aria-invalid={Boolean(fieldErrors.email)} />
                  {fieldErrors.email ? <span className="mt-1 block text-xs text-[#B42318]" role="alert">{fieldErrors.email}</span> : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Phone</span>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} aria-invalid={Boolean(fieldErrors.phone)} />
                  {fieldErrors.phone ? <span className="mt-1 block text-xs text-[#B42318]" role="alert">{fieldErrors.phone}</span> : null}
                </label>
              </div>

              <fieldset className="mt-4">
                <legend className="text-sm font-medium text-g-gray-700">Services you’re interested in</legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2" role="group">
                  {SERVICE_INTEREST_OPTIONS.map((opt) => {
                    const checked = selected.has(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 ${
                          checked ? "border-g-blue-600 bg-g-blue-50" : "border-g-gray-200 bg-white hover:bg-g-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInterest(opt.id)}
                          className="mt-0.5 size-4 accent-[#008DC3]"
                        />
                        <span className="text-sm leading-5 text-g-gray-800">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
                {fieldErrors.services ? (
                  <p className="mt-2 text-xs text-[#B42318]" role="alert">
                    {fieldErrors.services}
                  </p>
                ) : null}
              </fieldset>

              <label className="mt-4 block">
                <span className="text-sm font-medium text-g-gray-700">
                  What would you like to achieve? <span className="font-normal text-g-gray-500">(optional)</span>
                </span>
                <select value={goal} onChange={(e) => setGoal(e.target.value as ServiceGoalOption)} className={fieldClass}>
                  <option value="">Select a goal</option>
                  {SERVICE_GOAL_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mt-4 block">
                <span className="text-sm font-medium text-g-gray-700">
                  Anything else we should know? <span className="font-normal text-g-gray-500">(optional)</span>
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="mt-1.5 w-full resize-none rounded-lg border border-g-gray-300 px-3 py-2 text-sm text-g-gray-800 focus:border-g-blue-600 focus:outline-none focus:ring-1 focus:ring-g-blue-600"
                />
              </label>

              <p className="mt-3 text-xs leading-[18px] text-g-gray-500">
                Submitting a request does not start a service or campaign.
              </p>
              {formError ? (
                <p className="mt-3 text-sm text-[#B42318]" role="alert">
                  {formError}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-g-gray-200 px-5 py-3.5 sm:flex-row sm:justify-end sm:gap-3 sm:px-7">
              <button
                type="button"
                onClick={backToServices}
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-g-gray-300 bg-white px-4 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-g-blue-600 bg-g-blue-600 px-4 text-sm font-medium text-white hover:bg-g-blue-700 disabled:opacity-60"
              >
                {submitting ? "Sending…" : "Request a call"}
              </button>
            </div>
          </>
        ) : null}

        {view === "requestSuccess" ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-5 py-10 text-center sm:px-7">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#ECFDF3] text-[#027A48]" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" className="size-6">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7.5 12.2 10.4 15 16.5 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <p className="mt-4 text-base font-semibold text-g-gray-800" role="status">
              Request received
            </p>
            <p className="mt-1 max-w-md text-sm leading-5 text-g-gray-500">
              Our team will contact you to discuss the services that best fit your goals.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setView("services");
                  requestAnimationFrame(() => {
                    if (servicesScrollRef.current) servicesScrollRef.current.scrollTop = 0;
                  });
                }}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-g-gray-300 bg-white px-4 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50"
              >
                Explore other services
              </button>
              <button
                type="button"
                onClick={() => {
                  setClosing(true);
                  window.setTimeout(finishClose, 280);
                }}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-g-blue-600 bg-g-blue-600 px-4 text-sm font-medium text-white hover:bg-g-blue-700"
              >
                Done
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
