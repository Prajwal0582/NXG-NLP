import { useEffect, useId, useRef, useState } from "react";

export type NewLeadAlertMode = "automatic" | "manual" | "off";

export interface NewLeadAlertConfig {
  mode: NewLeadAlertMode;
  emails: string[];
}

export interface NewLeadAlertDraft {
  mode: NewLeadAlertMode;
  emails: string[];
  draftEmail: string;
}

interface NewLeadsSettingsModalProps {
  listName: string;
  initialMode?: NewLeadAlertMode;
  initialEmails?: string[];
  initialDraftEmail?: string;
  onSave: (config: NewLeadAlertConfig) => Promise<void> | void;
  /** Close setup and return to Saved Lists. */
  onCancel: () => void;
  /** Return to the post-save next-actions popup, preserving draft settings. */
  onBack?: (draft: NewLeadAlertDraft) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RadioOption({
  name,
  value,
  checked,
  title,
  description,
  onChange,
}: {
  name: string;
  value: NewLeadAlertMode;
  checked: boolean;
  title: string;
  description: string;
  onChange: (value: NewLeadAlertMode) => void;
}) {
  const id = `${name}-${value}`;
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition-colors ${
        checked ? "border-[#008DC3] bg-[#F1F9FD]" : "border-[#EAECF0] bg-white hover:bg-[#F9FAFB]"
      }`}
    >
      <input
        id={id}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="mt-1 size-4 accent-[#008DC3]"
      />
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-5 text-[#1D2939]">{title}</span>
        <span className="mt-0.5 block text-sm leading-5 text-[#667085]">{description}</span>
      </span>
    </label>
  );
}

/**
 * Configure new-lead alerts for a newly saved list.
 * Opens from the post-save decision step when “Keep this list updated” + Proceed.
 */
export default function NewLeadsSettingsModal({
  listName,
  initialMode = "automatic",
  initialEmails = [],
  initialDraftEmail = "",
  onSave,
  onCancel,
  onBack,
}: NewLeadsSettingsModalProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const [mode, setMode] = useState<NewLeadAlertMode>(initialMode);
  const [emails, setEmails] = useState<string[]>(initialEmails);
  const [draft, setDraft] = useState(initialDraftEmail);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const emailRequired = mode === "automatic" || mode === "manual";

  function currentDraft(): NewLeadAlertDraft {
    return { mode, emails, draftEmail: draft };
  }

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        if (onBack) onBack(currentDraft());
        else onCancel();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      previouslyFocused.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onCancel, onBack, saving, mode, emails, draft]);

  function addEmailsFromDraft() {
    const parts = draft
      .split(/[,;\s]+/)
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean);
    if (parts.length === 0) return;

    const invalid = parts.filter((p) => !EMAIL_RE.test(p));
    if (invalid.length) {
      setError(`Invalid email: ${invalid[0]}`);
      return;
    }
    setEmails((prev) => Array.from(new Set([...prev, ...parts])));
    setDraft("");
    setError(null);
  }

  function removeEmail(email: string) {
    setEmails((prev) => prev.filter((e) => e !== email));
  }

  async function handleSave() {
    if (mode !== "off" && emailRequired && emails.length === 0 && !draft.trim()) {
      setError("Add at least one email address to receive notifications.");
      return;
    }
    if (draft.trim()) {
      const candidate = draft.trim().toLowerCase();
      if (!EMAIL_RE.test(candidate)) {
        setError(`Invalid email: ${candidate}`);
        return;
      }
    }

    const nextEmails =
      draft.trim() && EMAIL_RE.test(draft.trim().toLowerCase())
        ? Array.from(new Set([...emails, draft.trim().toLowerCase()]))
        : emails;

    if (mode !== "off" && nextEmails.length === 0) {
      setError("Add at least one email address to receive notifications.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await Promise.resolve(onSave({ mode, emails: mode === "off" ? [] : nextEmails }));
    } catch {
      setError("We couldn’t save these settings. Please try again.");
      setSaving(false);
      return;
    }
    setSaving(false);
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(29,41,57,0.6)] p-3 sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="flex max-h-[min(90vh,720px)] w-full max-w-[560px] flex-col overflow-hidden rounded-xl bg-white shadow-[0px_8px_8px_-4px_rgba(15,23,41,0.03),0px_20px_24px_-4px_rgba(15,23,41,0.08)] animate-fade-in focus:outline-none"
      >
        <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <h2 id={titleId} className="text-xl font-semibold leading-7 text-[#1D2939]">
            Set up new-lead alerts
          </h2>
          <p id={descId} className="mt-1 text-sm leading-5 text-[#667085]">
            Choose how new matching records should be added to “{listName}” and who should be notified.
          </p>

          <div className="mt-5 rounded-lg border border-[#EAECF0] p-4">
            <p className="text-sm font-semibold leading-5 text-[#1D2939]">How should new leads be added?</p>
            <div className="mt-3 flex flex-col gap-2" role="radiogroup" aria-label="How should new leads be added?">
              <RadioOption
                name="new-lead-mode"
                value="automatic"
                checked={mode === "automatic"}
                title="Automatic"
                description="Add new matching records to this saved list automatically."
                onChange={setMode}
              />
              <RadioOption
                name="new-lead-mode"
                value="manual"
                checked={mode === "manual"}
                title="Manual review"
                description="Notify me when new matches are available, and let me review them before adding them."
                onChange={setMode}
              />
              <RadioOption
                name="new-lead-mode"
                value="off"
                checked={mode === "off"}
                title="Off"
                description="Do not monitor this list for new matches."
                onChange={setMode}
              />
            </div>

            {mode !== "off" ? (
              <div className="mt-5">
                <p className="text-sm font-semibold leading-5 text-[#1D2939]">Email notifications</p>
                <p className="mt-0.5 text-sm leading-5 text-[#667085]">
                  Add the people who should be notified when new matches are found.
                </p>

                {emails.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {emails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D0D5DD] bg-[#F9FAFB] py-1 pl-2.5 pr-1 text-xs font-medium text-[#344054]"
                      >
                        {email}
                        <button
                          type="button"
                          onClick={() => removeEmail(email)}
                          className="flex size-5 items-center justify-center rounded-full text-[#667085] hover:bg-[#EAECF0] hover:text-[#1D2939]"
                          aria-label={`Remove ${email}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}

                <input
                  type="text"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (error) setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addEmailsFromDraft();
                    }
                  }}
                  onBlur={() => {
                    if (draft.trim()) addEmailsFromDraft();
                  }}
                  placeholder="Enter email addresses"
                  aria-label="Email addresses"
                  className="mt-3 h-11 w-full rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-3 text-sm text-[#1D2939] placeholder:text-[#98A2B3] focus:border-[#008DC3] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#008DC3]"
                />
                <p className="mt-1.5 text-xs leading-[18px] text-[#667085]">
                  Press Enter or comma to add. At least one address is required for Automatic or Manual review.
                </p>
              </div>
            ) : null}

            {error ? (
              <p className="mt-3 text-sm leading-5 text-[#B42318]" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#EAECF0] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-7">
          {onBack ? (
            <button
              type="button"
              onClick={() => onBack(currentDraft())}
              disabled={saving}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-60"
            >
              Back
            </button>
          ) : (
            <span className="hidden sm:block" />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm font-medium text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#008DC3] bg-[#008DC3] px-4 text-sm font-medium text-white hover:bg-[#00729F] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save alert"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
