import { useEffect, useId, useRef, useState } from "react";
import {
  ADDITIONAL_SERVICES_PHONE,
  ADDITIONAL_SERVICES_TEL,
  SERVICE_GOAL_OPTIONS,
  SERVICE_INTEREST_OPTIONS,
  SERVICE_REVENUE_OPTIONS,
  trackAdditionalServices,
  type ServiceGoalOption,
  type ServiceInterestId,
} from "../data/additionalServices";

interface AdditionalServicesContactModalProps {
  databaseMode: "business" | "consumer";
  currentSearchPresent: boolean;
  currentSearch?: string;
  initialInterests?: ServiceInterestId[];
  onClose: () => void;
}

const MODAL_SHADOW =
  "0px 1px 3px rgba(71,84,103,0.04), 0px 5px 5px rgba(71,84,103,0.03), 0px 11px 7px rgba(71,84,103,0.02), 0px 19px 8px rgba(71,84,103,0.01)";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d\s().+-]{7,}$/;

const PROFILE = {
  name: "Sarah Mitchell",
  company: "Data Axle",
  email: "sarah@company.com",
  phone: "(206) 555-0142",
};

/**
 * Light-themed “Have our team run your campaign” request form.
 * Profile fields prefilled; “What should we run?” multi-select.
 */
export default function AdditionalServicesContactModal({
  databaseMode,
  currentSearchPresent,
  currentSearch,
  initialInterests = [],
  onClose,
}: AdditionalServicesContactModalProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(false);

  const [name, setName] = useState(PROFILE.name);
  const [company, setCompany] = useState(PROFILE.company);
  const [email, setEmail] = useState(PROFILE.email);
  const [phone, setPhone] = useState(PROFILE.phone);
  const [selected, setSelected] = useState<Set<ServiceInterestId>>(() => new Set(initialInterests));
  const [goal, setGoal] = useState<ServiceGoalOption>("Reach more potential customers");
  const [revenue, setRevenue] = useState<string>("Prefer not to say");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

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
      if (e.key === "Escape" && !submittingRef.current) {
        onClose();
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
  }, [onClose]);

  function toggle(id: ServiceInterestId) {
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
    if (selected.size === 0) next.services = "Select at least one option.";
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
        service: [...selected][0],
        database_mode: databaseMode,
        source: "nlp_landing_page",
        current_search_present: currentSearchPresent,
      });
      setSent(true);
    } catch {
      trackAdditionalServices("service_request_failed", {
        database_mode: databaseMode,
        source: "nlp_landing_page",
        current_search_present: currentSearchPresent,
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
    <div
      className="fixed inset-0 z-[96] flex items-end justify-center bg-[rgba(29,41,57,0.55)] p-3 sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="flex max-h-[min(92vh,760px)] w-full max-w-[640px] flex-col overflow-hidden rounded-xl bg-white animate-fade-in focus:outline-none"
        style={{ boxShadow: MODAL_SHADOW }}
      >
        {sent ? (
          <div className="flex flex-col items-center px-6 py-10 text-center sm:px-8">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#ECFDF3] text-[#027A48]">
              <svg viewBox="0 0 24 24" fill="none" className="size-6" aria-hidden>
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M7.5 12.2 10.4 15 16.5 9"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h2 id={titleId} className="mt-4 text-lg font-semibold leading-7 text-g-gray-800">
              Request received
            </h2>
            <p id={descId} className="mt-1 text-sm leading-5 text-g-gray-500">
              Our team will contact you to discuss the services that best fit your goals.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-10 rounded-lg border border-g-gray-300 bg-white px-4 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="shrink-0 border-b border-g-gray-200 px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id={titleId} className="text-lg font-semibold leading-7 text-g-gray-800">
                    Have our team run your campaign
                  </h2>
                  <p id={descId} className="mt-1 text-sm leading-5 text-g-gray-500">
                    Tell us what you’d like to run, and a Data Axle representative will contact you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  aria-label="Close"
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-g-gray-500 hover:bg-g-gray-100 hover:text-g-gray-800 disabled:opacity-60"
                >
                  <svg viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M15 5 5 15M5 5l10 10" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#D1FADF] bg-[#ECFDF3] px-3 py-2 text-[13px] leading-5 text-[#027A48]">
                <span>Prefer to talk now?</span>
                <a
                  href={`tel:${ADDITIONAL_SERVICES_TEL}`}
                  className="font-semibold underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#027A48]"
                  aria-label={`Prefer to talk now? Call ${ADDITIONAL_SERVICES_PHONE}`}
                >
                  Call {ADDITIONAL_SERVICES_PHONE}
                </a>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Name</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    className={fieldClass}
                    aria-invalid={Boolean(fieldErrors.name)}
                  />
                  {fieldErrors.name ? (
                    <span className="mt-1 block text-xs text-[#B42318]" role="alert">
                      {fieldErrors.name}
                    </span>
                  ) : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Company</span>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    autoComplete="organization"
                    className={fieldClass}
                    aria-invalid={Boolean(fieldErrors.company)}
                  />
                  {fieldErrors.company ? (
                    <span className="mt-1 block text-xs text-[#B42318]" role="alert">
                      {fieldErrors.company}
                    </span>
                  ) : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    className={fieldClass}
                    aria-invalid={Boolean(fieldErrors.email)}
                  />
                  {fieldErrors.email ? (
                    <span className="mt-1 block text-xs text-[#B42318]" role="alert">
                      {fieldErrors.email}
                    </span>
                  ) : null}
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">Phone</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    className={fieldClass}
                    aria-invalid={Boolean(fieldErrors.phone)}
                  />
                  {fieldErrors.phone ? (
                    <span className="mt-1 block text-xs text-[#B42318]" role="alert">
                      {fieldErrors.phone}
                    </span>
                  ) : null}
                </label>
              </div>

              <fieldset className="mt-4">
                <legend className="text-sm font-medium leading-5 text-g-gray-700">What should we run?</legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="What should we run?">
                  {SERVICE_INTEREST_OPTIONS.map((opt) => {
                    const checked = selected.has(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
                          checked
                            ? "border-g-blue-600 bg-g-blue-50"
                            : "border-g-gray-200 bg-white hover:bg-g-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(opt.id)}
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

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">
                    What do you want to achieve?{" "}
                    <span className="font-normal text-g-gray-500">(optional)</span>
                  </span>
                  <select
                    value={goal}
                    onChange={(e) => setGoal(e.target.value as ServiceGoalOption)}
                    className={fieldClass}
                  >
                    <option value="">Select a goal</option>
                    {SERVICE_GOAL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-g-gray-700">
                    What is your business’s annual revenue?{" "}
                    <span className="font-normal text-g-gray-500">(optional)</span>
                  </span>
                  <select value={revenue} onChange={(e) => setRevenue(e.target.value)} className={fieldClass}>
                    {SERVICE_REVENUE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {currentSearch ? (
                <p className="mt-3 text-xs leading-[18px] text-g-gray-500">
                  Context from your current search may be shared with the team to help prepare for the call.
                </p>
              ) : null}

              <p className="mt-3 text-xs leading-[18px] text-g-gray-500">
                Submitting a request does not start a service or campaign.
              </p>

              {formError ? (
                <p className="mt-3 text-sm leading-5 text-[#B42318]" role="alert">
                  {formError}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-g-gray-200 px-5 py-3.5 sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
              <button
                type="button"
                onClick={onClose}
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
        )}
      </div>
    </div>
  );
}
