import { useState } from "react";
import { Radio, XmarkIcon } from "./admin/AdminParts";
import { Button, Dialog, EMAIL_RE, ErrorText, FIELD, FieldLabel } from "./mit/MitParts";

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

const MODES: { id: NewLeadAlertMode; title: string; description: string }[] = [
  { id: "automatic", title: "Automatic", description: "Add new matching records to this saved list automatically." },
  { id: "manual", title: "Manual review", description: "Notify me when new matches are available, and let me review them before adding them." },
  { id: "off", title: "Off", description: "Do not monitor this list for new matches." },
];

/** "What next?" › Keep this list updated. */
export default function NewLeadsSettingsModal({
  listName,
  initialMode = "automatic",
  initialEmails = [],
  initialDraftEmail = "",
  onSave,
  onCancel,
  onBack,
}: NewLeadsSettingsModalProps) {
  const [mode, setMode] = useState(initialMode);
  const [emails, setEmails] = useState(initialEmails);
  const [draft, setDraft] = useState(initialDraftEmail);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** Moves typed addresses into chips. Returns the full list, or null when one is not valid. */
  function addDraft(): string[] | null {
    const parts = draft.toLowerCase().split(/[,;\s]+/).filter(Boolean);
    const invalid = parts.find((p) => !EMAIL_RE.test(p));
    if (invalid) {
      setError(`Invalid email: ${invalid}`);
      return null;
    }
    const all = [...new Set([...emails, ...parts])];
    setEmails(all);
    setDraft("");
    return all;
  }

  async function save() {
    const all = mode === "off" ? [] : addDraft();
    if (!all) return;
    if (mode !== "off" && !all.length) return setError("Add at least one email address to receive notifications.");
    setSaving(true);
    await onSave({ mode, emails: all });
    setSaving(false);
  }

  const back = onBack && (() => onBack({ mode, emails, draftEmail: draft }));

  return (
    <Dialog
      title="Set up new-lead alerts"
      subtitle={`Choose how new matching records should be added to “${listName}” and who should be notified.`}
      width="max-w-[560px]"
      busy={saving}
      onClose={onCancel}
      onEscape={back}
      footer={
        <>
          {back && <Button onClick={back} disabled={saving} className="sm:mr-auto">Back</Button>}
          <Button onClick={onCancel} disabled={saving}>Cancel</Button>
          <Button primary onClick={save} disabled={saving}>Save alert</Button>
        </>
      }
    >
      <div role="radiogroup" aria-label="How should new leads be added?" className="flex flex-col gap-4">
        <FieldLabel>How should new leads be added?</FieldLabel>
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => { setMode(m.id); setError(null); }} className="flex items-start gap-4 text-left">
            <Radio selected={mode === m.id} size="md" />
            <span className="flex flex-col gap-1">
              <span className="text-sm font-medium leading-5 text-g-gray-800">{m.title}</span>
              <span className="text-sm leading-5 text-g-gray-600">{m.description}</span>
            </span>
          </button>
        ))}
      </div>

      {mode !== "off" && (
        <div className="flex flex-col gap-2 border-t border-g-gray-200 pt-6">
          <FieldLabel>Email notifications</FieldLabel>
          <p className="text-sm leading-5 text-g-gray-600">Add the people who should be notified when new matches are found.</p>
          {emails.length > 0 && (
            <div className="flex flex-wrap gap-2 py-1">
              {emails.map((email) => (
                <span key={email} className="flex h-7 items-center gap-1 rounded-2xl bg-g-gray-100 px-2 text-xs font-medium leading-[18px] text-g-gray-600">
                  {email}
                  <button type="button" aria-label={`Remove ${email}`} onClick={() => setEmails((prev) => prev.filter((x) => x !== email))}><XmarkIcon /></button>
                </span>
              ))}
            </div>
          )}
          <input
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setError(null); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addDraft();
              }
            }}
            placeholder="Enter email addresses"
            aria-label="Email addresses"
            aria-invalid={!!error}
            className={`${FIELD} ${error ? "border-[#B52519]" : "border-g-gray-300"}`}
          />
          <ErrorText>{error}</ErrorText>
          <p className="text-xs leading-[18px] text-g-gray-500">
            Press Enter or comma to add. At least one address is required for Automatic or Manual review.
          </p>
        </div>
      )}
    </Dialog>
  );
}
