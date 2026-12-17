/**
 * Wireless license expiry — screens that did not exist in the prototype before:
 * Tasks (Figma 3.1 / 6.3), Email campaign (5.1 / 5.2) and Direct mail (5.3 / 5.4).
 * Built only as far as the wireless flow needs them.
 */
import { useState } from "react";
import type { SavedList } from "../../data/savedLists";
import { TASKS, WIRELESS_MESSAGE, type WirelessLicense } from "../../data/wireless";
import { ArrowLeftIcon, CaretDownIcon, PlusIcon, XmarkIcon } from "../../components/admin/AdminParts";
import {
  AddRecipientsModal,
  BanIcon,
  CaretOutlineIcon,
  CheckIcon,
  ChevronDownIcon,
  FlameIcon,
  PhoneIcon,
  UserIcon,
} from "../../components/wireless/WirelessParts";

/** Display-only select, as on Figma 3.1. The date range has no arrow. */
function Select({ label, arrow = true, className = "" }: { label: string; arrow?: boolean; className?: string }) {
  return (
    <div className={`flex h-10 items-center justify-between gap-3 rounded-lg border border-g-gray-300 bg-g-white px-4 text-sm leading-5 text-g-gray-600 ${className}`}>
      <span className="truncate">{label}</span>
      {arrow && <span className="text-g-gray-400"><ChevronDownIcon /></span>}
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

/** Column widths from Figma Task row 31277:61510. */
const TASK_COLS = "lg:grid-cols-[48px_minmax(0,264fr)_48px_minmax(0,320fr)_minmax(0,320fr)_134px]";

export function TasksView({ license }: { license: WirelessLicense }) {
  const expired = license === "expired";
  return (
    <div className="h-full overflow-y-auto px-4 pt-4 pb-10 sm:px-6">
      <h1 className="mb-6 text-base font-medium leading-6 text-g-gray-800">Tasks</h1>
      <div className="overflow-hidden rounded-lg border border-g-gray-200">
        <div className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-base font-medium leading-6 text-g-gray-800">{TASKS.length} tasks</p>
          <div className="grid grid-cols-2 gap-2 lg:flex">
            <Select label="US Consumers" className="lg:w-[168px]" />
            <Select label="All - Assigned & Unassigned" className="lg:w-[236px]" />
            <Select label="01/01/2026 - 12/31/2026" arrow={false} className="lg:w-[212px]" />
            <Select label="All tasks" className="lg:w-[132px]" />
          </div>
        </div>
        {/* Header (desktop) */}
        <div className={`hidden border-t border-g-gray-200 bg-g-gray-50 py-2 text-sm font-medium leading-5 text-g-gray-600 lg:grid ${TASK_COLS}`}>
          <span />
          <span className="px-4">Subject</span>
          <span />
          <span className="px-4">Household info</span>
          <span className="px-4">Contact</span>
          <span className="px-4">Assignee</span>
        </div>
        {TASKS.map((t) => {
          const restricted = expired && t.cellPhone;
          return (
            <div
              key={t.id}
              aria-disabled={restricted || undefined}
              className={`grid grid-cols-[48px_minmax(0,1fr)_48px] border-t border-g-gray-200 py-3 lg:min-h-[72px] lg:py-0 ${TASK_COLS} ${
                restricted ? "cursor-default bg-g-gray-50" : "cursor-pointer hover:bg-g-gray-50"
              }`}
            >
              <span className="px-4 pt-1 lg:pt-[15px]"><CheckCircle faded={restricted} /></span>
              <div className="px-4 lg:pt-3">
                <p className={`truncate text-base font-medium leading-6 ${restricted ? "text-g-gray-300" : t.overdue ? "text-[#B52519]" : "text-g-gray-800"}`}>{t.due}</p>
                <p className={`mt-0.5 truncate text-sm leading-5 ${restricted ? "text-g-gray-300" : "text-g-gray-600"}`}>{t.subject}</p>
              </div>
              {restricted ? (
                <p className="col-span-2 col-start-2 flex items-center gap-2 px-4 pt-2 text-sm leading-5 text-g-gray-700 lg:col-span-3 lg:col-start-3 lg:pt-0">
                  <BanIcon className="size-4 shrink-0" />
                  <span className="max-w-[632px]">{WIRELESS_MESSAGE}</span>
                </p>
              ) : (
                <>
                  <span className="px-4 pt-1 text-g-gray-400 lg:pt-[15px]"><FlameIcon /></span>
                  <div className="col-start-2 px-4 pt-2 lg:col-start-4 lg:pt-3">
                    <p className="text-base font-medium leading-6 text-g-gray-800">{t.household}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-sm leading-5 text-g-gray-600"><PhoneIcon />{t.phone}</p>
                  </div>
                  <div className="col-start-2 px-4 pt-2 lg:col-start-5 lg:pt-3">
                    <p className="flex items-center justify-between gap-2 text-base font-medium leading-6 text-g-gray-800">
                      {t.contact}
                      <span className="text-g-gray-600"><CaretOutlineIcon /></span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-sm leading-5 text-g-gray-600"><UserIcon />{t.gender}</p>
                  </div>
                </>
              )}
              <span className="col-start-2 px-4 pt-2 lg:col-start-6 lg:pt-3">
                <span className={`flex size-[30px] items-center justify-center rounded-full bg-[#E6F4EF] text-xs font-medium text-[#095A4D] ${restricted ? "opacity-30" : ""}`}>
                  {t.assignee}
                </span>
              </span>
            </div>
          );
        })}
        <div className="border-t border-g-gray-200 bg-g-gray-50 px-4 py-3.5 text-right text-sm leading-5 text-g-gray-600">Total Rows: {TASKS.length}</div>
      </div>
    </div>
  );
}

// ─── Email campaign ─────────────────────────────────────────────────────────

function BackTitle({ title, subtitle, onBack, line }: { title: string; subtitle: string; onBack: () => void; line?: boolean }) {
  return (
    <div className={`flex items-start gap-2 ${line ? "border-b border-g-gray-200 pb-4" : ""}`}>
      <button type="button" onClick={onBack} aria-label="Back" className="flex h-7 items-center text-g-gray-600 hover:text-g-gray-800">
        <ArrowLeftIcon />
      </button>
      <div>
        <h1 className="text-xl font-medium leading-7 text-g-gray-800">{title}</h1>
        <p className="text-sm leading-5 text-g-gray-500">{subtitle}</p>
      </div>
    </div>
  );
}

function RemovableChip({ label, onRemove, tone }: { label: string; onRemove: () => void; tone: "blue" | "gray" }) {
  return (
    <span
      className={`inline-flex h-8 items-center gap-1 rounded-2xl px-2 text-base font-medium leading-6 ${
        tone === "blue" ? "bg-g-blue-50 text-g-blue-600" : "bg-g-gray-100 text-g-gray-600"
      }`}
    >
      {label}
      <button type="button" aria-label="Remove" onClick={onRemove}><XmarkIcon /></button>
    </span>
  );
}

/** Saved choice shown read-only until Edit. */
function DisabledRadio({ selected }: { selected?: boolean }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded-full border border-g-gray-300 bg-g-white">
      {selected && <span className="size-1.5 rounded-full bg-g-gray-300" />}
    </span>
  );
}

function DisabledField({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`flex h-8 items-center justify-between rounded-md border border-g-gray-200 bg-g-gray-100 px-4 text-sm leading-5 text-g-gray-400 ${className}`}>
      {children}
    </span>
  );
}

function EditLink() {
  return <button type="button" className="text-sm font-medium leading-5 text-g-blue-600 hover:text-g-blue-700">Edit</button>;
}

function AddRecipientsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-fit items-center gap-2 rounded-lg border border-g-gray-300 px-4 text-sm font-medium text-g-gray-600 hover:bg-g-gray-50"
    >
      <PlusIcon />
      Add recipients
    </button>
  );
}

function Section({ title, optional, sub, children, edit }: { title: string; optional?: string; sub: string; children?: React.ReactNode; edit?: boolean }) {
  return (
    <section className="flex flex-col gap-4 border-b border-g-gray-200 pt-10 pb-4">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium leading-6 text-g-gray-800">
            {title} {optional && <span className="text-sm font-normal text-g-gray-600">{optional}</span>}
          </h2>
          <p className="text-xs leading-[18px] text-g-gray-500">{sub}</p>
        </div>
        {edit && <EditLink />}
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
    <div className="h-full overflow-y-auto px-4 pt-6 pb-10 sm:px-[60px]">
      <BackTitle title="Untitled" subtitle="Manage your campaign name here" onBack={onBack} line />
      <div className="mt-10 flex gap-8 border-b border-g-gray-200 text-lg font-medium leading-7 sm:-mx-5">
        <span className="relative flex items-center gap-2 pb-2 text-[#05587C] after:absolute after:bottom-[-1px] after:left-0 after:h-0.5 after:w-8 after:bg-[#05587C]">
          <span className="flex size-4 items-center justify-center rounded-full bg-g-green-600 text-g-white"><CheckIcon className="size-3" /></span>
          Recipients
        </span>
        <span className="pb-2 text-g-gray-400">Campaign Info</span>
        <span className="pb-2 text-g-gray-400">Schedule</span>
      </div>
      <Section title="Add recipients" sub="Add a set of contacts who should receive this campaign">
        {added ? (
          <>
            <div>
              <RemovableChip tone="blue" label={`${added.name} (${emails.toLocaleString()} Emails)`} onRemove={() => { setAdded(null); setPicking(true); }} />
            </div>
            <div className="flex flex-col gap-4 rounded-lg border border-g-gray-200 p-4">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-base font-medium leading-6 text-g-gray-800">
                  Send to
                  <span className="flex h-6 items-center rounded-2xl bg-g-gray-100 px-2 text-xs font-medium text-g-gray-600">{emails.toLocaleString()} Emails</span>
                </p>
                <EditLink />
              </div>
              <div className="flex flex-col gap-2 text-sm leading-5 text-g-gray-400">
                <span className="flex h-8 items-center gap-2"><DisabledRadio selected />All emails</span>
                <span className="flex flex-wrap items-center gap-2"><DisabledRadio />Set a custom email limit<DisabledField className="ml-2">Enter no. of emails</DisabledField></span>
                <span className="flex flex-wrap items-center gap-2"><DisabledRadio />Max. emails per household<DisabledField>Enter no. of email (max 50)</DisabledField></span>
              </div>
              <div className="flex flex-col gap-2 pt-4 text-sm leading-5 text-g-gray-400">
                <p className="text-g-gray-800"><span className="font-medium">Select job title</span> (optional)</p>
                <span className="flex items-center gap-2">
                  All
                  <DisabledField className="w-64">Select job title<CaretDownIcon /></DisabledField>
                  per household
                </span>
              </div>
            </div>
          </>
        ) : (
          <AddRecipientsButton onClick={() => setPicking(true)} />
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

export function DirectMailView({ lists, initialList = null, onBack }: { lists: SavedList[]; initialList?: SavedList | null; onBack: () => void }) {
  const [added, setAdded] = useState<SavedList | null>(initialList);
  const [picking, setPicking] = useState(!initialList);
  return (
    <div className="h-full overflow-y-auto px-4 pt-6 pb-10 sm:px-8">
      <BackTitle title="Untitled campaign" subtitle="Manage your direct mail name here" onBack={onBack} />
      <div className="mt-8 grid grid-cols-3 rounded-lg bg-g-gray-50 p-1 text-sm font-medium leading-5 text-g-gray-500">
        <span className="flex h-10 items-center justify-center gap-2">Campaign Design<span className="text-g-green-600"><CheckIcon /></span></span>
        <span className="flex h-10 items-center justify-center gap-2 rounded-md bg-g-white text-[#05587C] shadow-sm">Recipients<span className="text-g-gray-300"><CheckIcon /></span></span>
        <span className="flex h-10 items-center justify-center gap-2">Schedule<span className="text-g-gray-300"><CheckIcon /></span></span>
      </div>
      <Section title="Add recipients" sub="Add a set of contacts who should receive this direct mail." edit={!!added}>
        {added ? (
          <div className="flex flex-col gap-6 lg:flex-row">
            <div className="flex flex-1 flex-col gap-4">
              <div>
                <RemovableChip tone="gray" label={added.name} onRemove={() => { setAdded(null); setPicking(true); }} />
              </div>
              <p className="flex flex-wrap items-center gap-2 text-sm leading-5 text-g-gray-500">
                <span className="mr-6">Send postcard or letter to</span>
                <DisabledRadio selected />
                <span className="mr-6">All leads</span>
                <DisabledRadio />
                <DisabledField className="w-40">Enter number</DisabledField>
                out of {added.records.toLocaleString()} leads.
              </p>
              <p className="flex items-center gap-2 text-sm leading-5 text-g-gray-500">
                <span className="flex size-4 shrink-0 items-center justify-center rounded border border-g-gray-300 text-g-gray-300"><CheckIcon className="size-3" /></span>
                Append “Or Current Resident” to increase deliverability.
              </p>
            </div>
            <div className="border-g-gray-300 py-4 text-sm leading-[18px] text-g-gray-600 lg:w-[420px] lg:border-l lg:pl-8">
              <p className="mb-2 font-medium leading-5 text-g-gray-800">Recipient address preview:</p>
              <p>John Smith<br />OR Current Resident<br />1234 Main St<br />Any Town, CA 12345</p>
            </div>
          </div>
        ) : (
          <AddRecipientsButton onClick={() => setPicking(true)} />
        )}
      </Section>
      <Section title="Mail class" sub="How soon would you like your campaign delivered ?" edit>
        <div className="flex flex-col gap-1.5 pb-6 text-sm leading-5 text-g-gray-600 [&_b]:text-g-gray-800">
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
