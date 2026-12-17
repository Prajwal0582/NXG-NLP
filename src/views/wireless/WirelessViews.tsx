/**
 * Wireless license expiry — screens that did not exist in the prototype before:
 * Tasks (Figma 3.1 / 6.3), Email campaign (5.1 / 5.2) and Direct mail (5.3 / 5.4).
 * Built only as far as the wireless flow needs them.
 */
import { useState } from "react";
import type { SavedList } from "../../data/savedLists";
import { TASKS, WIRELESS_MESSAGE, type WirelessLicense } from "../../data/wireless";
import { AddRecipientsModal, BanIcon } from "../../components/wireless/WirelessParts";

function Select({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`flex h-10 items-center justify-between gap-3 rounded-lg border border-[#D0D5DD] bg-white px-4 text-sm text-[#475467] ${className}`}>
      <span className="truncate">{label}</span>
      <span className="text-[#98A2B3]">⌄</span>
    </div>
  );
}

function CheckCircle({ faded }: { faded?: boolean }) {
  return (
    <svg className={`size-4 ${faded ? "text-[#D0D5DD]" : "text-[#667085]"}`} viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.5 8.2l1.7 1.6 3.3-3.4" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

// ─── Tasks ──────────────────────────────────────────────────────────────────

export function TasksView({ license }: { license: WirelessLicense }) {
  const expired = license === "expired";
  return (
    <div className="h-full overflow-y-auto px-4 pt-6 pb-10 sm:px-6">
      <h1 className="mb-4 text-lg font-medium text-[#1D2939]">Tasks</h1>
      <div className="overflow-hidden rounded-lg border border-[#EAECF0]">
        <div className="flex flex-col gap-3 border-b border-[#EAECF0] p-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-base font-medium text-[#1D2939]">{TASKS.length} tasks</p>
          <div className="grid grid-cols-2 gap-2 lg:flex">
            <Select label="US Consumers" className="lg:w-40" />
            <Select label="All - Assigned & Unassigned" className="lg:w-[236px]" />
            <Select label="01/01/2026 - 12/31/2026" className="lg:w-[212px]" />
            <Select label="All tasks" className="lg:w-[132px]" />
          </div>
        </div>
        {/* Header (desktop) */}
        <div className="hidden grid-cols-[48px_1fr_1fr_1fr_100px] bg-[#F9FAFB] px-4 py-2 text-sm font-medium text-[#475467] lg:grid">
          <span />
          <span>Subject</span>
          <span>Household info</span>
          <span>Contact</span>
          <span>Assignee</span>
        </div>
        {TASKS.map((t) => {
          const restricted = expired && t.cellPhone;
          return (
            <div
              key={t.id}
              aria-disabled={restricted || undefined}
              className={`grid grid-cols-[32px_1fr] gap-y-2 border-t border-[#EAECF0] px-4 py-3 lg:grid-cols-[48px_1fr_1fr_1fr_100px] lg:items-start ${
                restricted ? "cursor-default bg-[#F9FAFB]" : "cursor-pointer hover:bg-[#F9FAFB]"
              }`}
            >
              <span className="pt-1"><CheckCircle faded={restricted} /></span>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className={`text-base font-medium ${restricted ? "text-[#D0D5DD]" : t.overdue ? "text-[#D92D20]" : "text-[#1D2939]"}`}>{t.due}</p>
                  <p className={`text-sm ${restricted ? "text-[#D0D5DD]" : "text-[#475467]"}`}>{t.subject}</p>
                </div>
                {/* Lead status — hidden on a restricted row */}
                {!restricted && <span className="pt-1 text-[#98A2B3]">◔</span>}
              </div>
              {restricted ? (
                <p className="col-start-2 flex items-start gap-2 text-sm text-[#344054] lg:col-span-2 lg:col-start-3">
                  <span className="pt-0.5 text-[#344054]"><BanIcon /></span>
                  {WIRELESS_MESSAGE}
                </p>
              ) : (
                <>
                  <div className="col-start-2 lg:col-start-3">
                    <p className="text-base font-medium text-[#1D2939]">{t.household}</p>
                    <p className="text-sm text-[#475467]">☏ {t.phone}</p>
                  </div>
                  <div className="col-start-2 flex items-start justify-between lg:col-start-4">
                    <div>
                      <p className="text-base font-medium text-[#1D2939]">{t.contact}</p>
                      <p className="text-sm text-[#475467]">{t.gender}</p>
                    </div>
                    <span className="pr-4 text-xs text-[#667085]">▿</span>
                  </div>
                </>
              )}
              <span className="col-start-2 lg:col-start-5">
                <span className={`flex size-7 items-center justify-center rounded-full bg-[#ECFDF3] text-[10px] font-semibold ${restricted ? "text-[#D0D5DD]" : "text-[#067647]"}`}>
                  {t.assignee}
                </span>
              </span>
            </div>
          );
        })}
        <div className="border-t border-[#EAECF0] bg-[#F9FAFB] px-4 py-3 text-right text-sm text-[#475467]">Total Rows: {TASKS.length}</div>
      </div>
    </div>
  );
}

// ─── Email campaign ─────────────────────────────────────────────────────────

function BackTitle({ title, subtitle, onBack }: { title: string; subtitle: string; onBack: () => void }) {
  return (
    <div className="flex items-start gap-3 border-b border-[#EAECF0] pb-4">
      <button type="button" onClick={onBack} aria-label="Back" className="pt-1 text-xl text-[#475467]">←</button>
      <div>
        <h1 className="text-xl font-medium text-[#1D2939]">{title}</h1>
        <p className="text-sm text-[#475467]">{subtitle}</p>
      </div>
    </div>
  );
}

function RemovableChip({ label, onRemove, tone }: { label: string; onRemove: () => void; tone: "blue" | "gray" }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-md px-2 py-1 text-base ${tone === "blue" ? "bg-[#F1F9FD] text-[#008DC3]" : "bg-[#F2F4F7] text-[#344054]"}`}>
      {label}
      <button type="button" aria-label="Remove" onClick={onRemove}>✕</button>
    </span>
  );
}

function Section({ title, optional, sub, children, edit }: { title: string; optional?: string; sub: string; children?: React.ReactNode; edit?: boolean }) {
  return (
    <section className="flex flex-col gap-3 border-b border-[#EAECF0] py-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg text-[#1D2939]">
            {title} {optional && <span className="text-sm text-[#475467]">{optional}</span>}
          </h2>
          <p className="text-xs text-[#475467]">{sub}</p>
        </div>
        {edit && <button type="button" className="text-sm text-[#008DC3]">Edit</button>}
      </div>
      {children}
    </section>
  );
}

export function EmailCampaignView({
  lists,
  initialList,
  onBack,
}: {
  lists: SavedList[];
  /** Kebab › Create Email campaign lands here with the list already added (5.2). */
  initialList: SavedList | null;
  onBack: () => void;
}) {
  const [added, setAdded] = useState<SavedList | null>(initialList);
  const [picking, setPicking] = useState(!initialList);
  const emails = added ? added.emails ?? Math.round(added.records * 0.3) : 0;
  return (
    <div className="h-full overflow-y-auto px-4 pt-6 pb-10 sm:px-14">
      <BackTitle title="Untitled" subtitle="Manage your campaign name here" onBack={onBack} />
      <div className="mt-6 flex gap-8 border-b border-[#EAECF0] text-lg">
        <span className="flex items-center gap-2 border-b-2 border-[#05587C] pb-2 text-[#05587C]">
          <span className="flex size-4 items-center justify-center rounded-full bg-[#067647] text-[10px] text-white">✓</span>Recipients
        </span>
        <span className="pb-2 text-[#98A2B3]">Campaign Info</span>
        <span className="pb-2 text-[#98A2B3]">Schedule</span>
      </div>
      <Section title="Add recipients" sub="Add a set of contacts who should receive this campaign">
        {added ? (
          <>
            <div>
              <RemovableChip tone="blue" label={`${added.name} (${emails} Emails)`} onRemove={() => { setAdded(null); setPicking(true); }} />
            </div>
            <div className="flex flex-col gap-4 rounded-lg border border-[#EAECF0] p-4">
              <div className="flex items-center justify-between">
                <p className="text-base text-[#1D2939]">
                  Send to <span className="ml-1 rounded bg-[#F2F4F7] px-2 py-0.5 text-xs">{emails} Emails</span>
                </p>
                <button type="button" className="text-sm text-[#008DC3]">Edit</button>
              </div>
              <div className="flex flex-col gap-3 text-sm text-[#98A2B3]">
                <label className="flex items-center gap-2"><input type="radio" disabled checked readOnly /> All emails</label>
                <label className="flex items-center gap-2"><input type="radio" disabled /> Set a custom email limit</label>
                <label className="flex items-center gap-2"><input type="radio" disabled /> Max. emails per household</label>
              </div>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setPicking(true)} className="w-fit rounded-lg border border-[#D0D5DD] px-4 py-2 text-sm text-[#344054]">
            + Add recipients
          </button>
        )}
      </Section>
      <Section title="Add suppression" optional="(optional)" sub="Add a set of contacts who should receive this campaign" />
      <Section title="Add seed list" sub="Send a copy of email up to 10 email addresses and no charges apply" />
      {picking && (
        <AddRecipientsModal
          kind="email"
          lists={lists}
          onAdd={(l) => { setAdded(l); setPicking(false); }}
          onCancel={() => setPicking(false)}
        />
      )}
    </div>
  );
}

// ─── Direct mail ────────────────────────────────────────────────────────────

export function DirectMailView({ lists, onBack }: { lists: SavedList[]; onBack: () => void }) {
  const [added, setAdded] = useState<SavedList | null>(null);
  const [picking, setPicking] = useState(true);
  return (
    <div className="h-full overflow-y-auto px-4 pt-6 pb-10 sm:px-8">
      <BackTitle title="Untitled campaign" subtitle="Manage your direct mail name here" onBack={onBack} />
      <div className="mt-6 grid grid-cols-3 rounded-lg bg-[#F9FAFB] p-1 text-center text-sm">
        <span className="py-2 text-[#475467]">Campaign Design ✓</span>
        <span className="rounded-md bg-white py-2 text-[#05587C] shadow-sm">Recipients</span>
        <span className="py-2 text-[#475467]">Schedule</span>
      </div>
      <Section title="Add recipients" sub="Add a set of contacts who should receive this direct mail." edit={!!added}>
        {added ? (
          <div className="flex flex-col gap-6 lg:flex-row">
            <div className="flex flex-1 flex-col gap-4">
              <div>
                <RemovableChip tone="gray" label={added.name} onRemove={() => { setAdded(null); setPicking(true); }} />
              </div>
              <p className="flex flex-wrap items-center gap-3 text-sm text-[#475467]">
                Send postcard or letter to
                <label className="flex items-center gap-1"><input type="radio" checked readOnly disabled /> All leads</label>
                <span className="rounded-md bg-[#F2F4F7] px-3 py-1.5 text-[#98A2B3]">Enter number</span>
                out of {added.records.toLocaleString()} leads.
              </p>
              <label className="flex items-center gap-2 text-sm text-[#475467]">
                <input type="checkbox" checked readOnly disabled /> Append “Or Current Resident” to increase deliverability.
              </label>
            </div>
            <div className="border-[#EAECF0] text-sm text-[#344054] lg:border-l lg:pl-8">
              <p className="font-medium text-[#1D2939]">Recipient address preview:</p>
              <p>John Smith<br />OR Current Resident<br />1234 Main St<br />Any Town, CA 12345</p>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setPicking(true)} className="w-fit rounded-lg border border-[#D0D5DD] px-4 py-2 text-sm text-[#344054]">
            + Add recipients
          </button>
        )}
      </Section>
      <Section title="Mail class" sub="How soon would you like your campaign delivered ?" edit>
        <div className="text-sm text-[#344054]">
          <p><b className="font-medium">Postage type:</b> First Class</p>
          <p><b className="font-medium">Delivery time :</b> 3-5 Days</p>
          <p><b className="font-medium">Postcard Sized :</b> Available in all sizes</p>
        </div>
      </Section>
      <Section title="Add seed list" optional="(Optional)" sub="Send a copy of mail up to 10 addresses and no charges apply" />
      {picking && (
        <AddRecipientsModal
          kind="mail"
          lists={lists}
          onAdd={(l) => { setAdded(l); setPicking(false); }}
          onCancel={() => setPicking(false)}
        />
      )}
    </div>
  );
}
