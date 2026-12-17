import { useRef, useState } from "react";
import { faBell, faDownload, faEnvelope, faEnvelopesBulk, faHeadset } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { IntentDatabase } from "../data/intentCrossSell";
import { InlineAlert, Radio, StatusChip } from "./admin/AdminParts";
import { Button, Dialog, IconTile } from "./mit/MitParts";

export interface PostSaveListContext {
  id: string;
  name: string;
  records: number;
  dataset: IntentDatabase;
}

export type PostSaveActionId =
  | "export"
  | "email"
  | "direct-mail"
  | "request-call"
  | "alerts";

interface PostSaveNextActionsModalProps {
  list: PostSaveListContext;
  /** Restored selection when returning from the new-lead alert settings. */
  initialSelected?: PostSaveActionId;
  onProceed: (action: PostSaveActionId) => void | Promise<void>;
  onSkip: () => void;
}

const OPTIONS: { id: PostSaveActionId; title: string; description: string; support?: string; recommended?: boolean; icon: IconDefinition }[] = [
  {
    id: "export",
    title: "Export or buy this list",
    description: "Purchase and download this list for one-time use, or explore a plan for ongoing access and additional tools.*",
    recommended: true,
    icon: faDownload,
  },
  {
    id: "email",
    title: "Run an email campaign",
    description: "Create and send an email campaign to eligible contacts in this list, then track engagement.",
    icon: faEnvelope,
  },
  {
    id: "direct-mail",
    title: "Run a direct mail campaign",
    description: "Send postcards or letters to eligible mailing addresses in this list.",
    support: "Printing, mailing costs, or credits may apply.",
    icon: faEnvelopesBulk,
  },
  {
    id: "request-call",
    title: "Let our team guide you",
    description: "Talk to our marketing team about the best way to reach the leads in this list.",
    icon: faHeadset,
  },
  {
    id: "alerts",
    title: "Keep this list updated",
    description: "Get notified when new records match the search criteria for this list.",
    icon: faBell,
  },
];

/** After a list is saved: pick one next step, then Proceed. */
export default function PostSaveNextActionsModal({ list, initialSelected = "export", onProceed, onSkip }: PostSaveNextActionsModalProps) {
  const [selected, setSelected] = useState<PostSaveActionId>(initialSelected);
  const [busy, setBusy] = useState(false);
  const group = useRef<HTMLDivElement>(null);

  async function proceed() {
    if (busy) return;
    setBusy(true);
    await onProceed(selected);
    setBusy(false);
  }

  function onArrow(e: React.KeyboardEvent) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (OPTIONS.findIndex((o) => o.id === selected) + step + OPTIONS.length) % OPTIONS.length;
    setSelected(OPTIONS[next].id);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <Dialog
      title="What would you like to do next with this list?"
      subtitle="Select an option to continue."
      width="max-w-[880px]"
      busy={busy}
      onClose={onSkip}
      footer={
        <>
          <Button onClick={onSkip} disabled={busy}>Skip for now</Button>
          <Button primary onClick={proceed} disabled={busy}>Proceed</Button>
        </>
      }
    >
      <InlineAlert tone="green">
        “{list.name}” saved successfully ({list.records.toLocaleString()} {list.dataset === "consumer" ? "households" : "businesses"})
      </InlineAlert>
      <div ref={group} role="radiogroup" aria-label="Next step" onKeyDown={onArrow} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {OPTIONS.map((o) => {
          const on = selected === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => setSelected(o.id)}
              className={`flex items-start gap-4 rounded-lg border p-4 text-left transition-colors last:sm:col-span-2 ${
                on ? "border-g-blue-600 bg-g-blue-50" : "border-g-gray-200 bg-g-white hover:bg-g-gray-50"
              }`}
            >
              <IconTile icon={o.icon} className={on ? "bg-g-blue-100 text-g-blue-600" : "bg-g-gray-100 text-g-gray-600"} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex min-h-7 flex-wrap items-center gap-2 text-base font-medium leading-6 text-g-gray-800">
                  {o.title}
                  {o.recommended && <StatusChip tone="green">Recommended</StatusChip>}
                </span>
                <span className="text-sm leading-5 text-g-gray-600">{o.description}</span>
                {o.support && <span className="text-xs leading-[18px] text-g-gray-500">{o.support}</span>}
              </span>
              <Radio selected={on} size="md" />
            </button>
          );
        })}
      </div>
      <p className="text-xs leading-[18px] text-g-gray-500">
        *Features, usage limits, credits, pricing, and export access vary by plan and selected list options.
      </p>
    </Dialog>
  );
}
