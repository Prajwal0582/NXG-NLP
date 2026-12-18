/**
 * Admin › Move User (Super Admin). PRD: NXG/documents/Move user PRD.pdf · notes: NXG/knowledge/move-user.md
 * No Figma yet: built only from the approved admin page's parts (components/admin/AdminParts). Copy is drafted from the PRD.
 * Freemium → Subscription only.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AngleIcon,
  Dropdown,
  InlineAlert,
  PrimaryButton,
  PrototypePanel,
  SearchField,
  StatusChip,
  TablePagination,
  Tabs,
  Th,
  XmarkIcon,
  type Tone,
} from "../components/admin/AdminParts";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faBuilding, faCircleCheck, faCircleXmark, faClock, faEnvelope, faIdBadge, faUser } from "@fortawesome/free-regular-svg-icons";
import { faRotateLeft, faWrench } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import MoveEmail from "../components/admin/MoveEmail";
import SearchSelect, { SelectedItem } from "../components/admin/SearchSelect";
import {
  DESTINATIONS,
  FAILURE_REASON,
  MANUAL_ACTION,
  MOVE_HISTORY,
  MOVE_USERS,
  ROLES,
  currentUser,
  destinationBlock,
  nextMoveId,
  nowLabel,
  userBlock,
  type DestinationAccount,
  type MoveCandidate,
  type MoveOutcome,
  type MoveRecord,
  type MoveStatus,
} from "../data/moveUser";

export type MoveUserStart =
  | "start"
  | "review"
  | "review-share-all"
  | "blocked-user"
  | "blocked-destination"
  | "running"
  | "completed"
  | "failed"
  | "manual"
  | "cancelled"
  | "history"
  | "email-completed"
  | "email-failed"
  | "email-manual";

const STATUS_TONE: Record<MoveStatus, Tone> = {
  "In Progress": "blue",
  Completed: "green",
  Failed: "red",
  "Manual Resolution Required": "orange",
  Cancelled: "gray",
};

/** How long a confirmed move stays In Progress in the prototype. */
const RUN_MS = 6000;

export default function MoveUserView({ start }: { start: MoveUserStart }) {
  const [initial] = useState(() => initialState(start));
  const [tab, setTab] = useState<"new" | "history">(initial.tab);
  const [history, setHistory] = useState<MoveRecord[]>(initial.history);
  const [openId, setOpenId] = useState<string | null>(initial.openId);
  const [email, setEmail] = useState(initial.email);
  /** A confirmed move completes by itself unless another ending is picked. The "in progress" scenario stays open. */
  const [autoId, setAutoId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const open = history.find((r) => r.id === openId) ?? null;

  const end = (id: string, how: MoveOutcome | "cancelled") =>
    setHistory((h) => h.map((r) => (r.id === id && r.status === "In Progress" ? finish(r, how) : r)));

  useEffect(() => {
    if (!autoId) return;
    const t = setTimeout(() => {
      end(autoId, "success");
      setAutoId(null);
    }, RUN_MS);
    return () => clearTimeout(t);
  }, [autoId]);

  function confirm(user: MoveCandidate, dest: DestinationAccount, role: string) {
    const r = startRecord(user, dest, role);
    setHistory((h) => [r, ...h]);
    setOpenId(r.id);
    setTab("history");
    setAutoId(r.id);
    setFormKey((k) => k + 1);
  }

  if (email && open) return <MoveEmail record={open} onClose={() => setEmail(false)} />;

  return (
    <div className="relative h-full overflow-hidden bg-g-white">
      <div className="h-full overflow-y-auto">
        <div className="flex min-h-full flex-col gap-6 px-10 pt-6 pb-24">
          <h1 className="text-[20px] font-medium leading-[30px] text-g-gray-800">Move User</h1>
          <Tabs
            tabs={[
              { id: "new", label: "New move" },
              { id: "history", label: "Move history" },
            ]}
            active={tab}
            onChange={(t) => {
              setOpenId(null);
              setTab(t);
            }}
          />
          {tab === "new" ? (
            <MoveForm key={formKey} start={formKey === 0 ? start : "start"} history={history} onConfirm={confirm} />
          ) : (
            <History
              rows={history}
              openId={openId}
              onOpen={setOpenId}
              onCancel={(id) => end(id, "cancelled")}
            />
          )}
        </div>
      </div>

      {open && open.status !== "Cancelled" && (
        <PrototypePanel title={open.status === "In Progress" ? "Prototype option: end the move as" : "Prototype option"}>
          {open.status === "In Progress" ? (
            <div className="flex gap-1 rounded-lg bg-g-gray-100 p-0.5">
              {(
                [
                  ["success", "Completed"],
                  ["failed", "Failed"],
                  ["manual", "Manual resolution"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setAutoId(null);
                    end(open.id, id);
                  }}
                  className="rounded-md px-3 py-1.5 text-xs font-medium leading-[18px] text-g-gray-600 transition-colors hover:bg-g-white hover:text-g-gray-800"
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" onClick={() => setEmail(true)} className="text-xs font-medium leading-[18px] text-g-blue-600 hover:text-g-blue-700">
              Open the email
            </button>
          )}
        </PrototypePanel>
      )}
    </div>
  );
}

/* ── New move ────────────────────────────────────────────────── */

function MoveForm({
  start,
  history,
  onConfirm,
}: {
  start: MoveUserStart;
  history: MoveRecord[];
  onConfirm: (user: MoveCandidate, dest: DestinationAccount, role: string) => void;
}) {
  const [preset] = useState(() => presetFor(start));
  const [userQuery, setUserQuery] = useState(preset.userQuery);
  const [user, setUser] = useState(preset.user);
  const [destQuery, setDestQuery] = useState(preset.destQuery);
  const [dest, setDest] = useState(preset.dest);
  const [role, setRole] = useState(preset.role);
  const [reviewing, setReviewing] = useState(preset.reviewing);

  const users = match(MOVE_USERS, userQuery, (u) => [u.username]).map((u) => currentUser(u, history));
  const accounts = match(DESTINATIONS, destQuery, (d) => [d.name, d.id]);

  const userIssue = user ? userBlock(user, history) : undefined;
  const userOk = !!user && !userIssue;
  const destIssue = user && dest ? destinationBlock(user, dest) : undefined;
  const ready = userOk && !!dest && !destIssue && !!role;

  const userInput = useRef<HTMLDivElement>(null);
  const destInput = useRef<HTMLDivElement>(null);
  const refocus = (r: React.RefObject<HTMLDivElement | null>) => setTimeout(() => r.current?.querySelector("input")?.focus(), 0);

  return (
    <div className="flex w-full max-w-[720px] flex-col">
      <FormSection step={1} title="User" done={userOk}>
        {user ? (
          <SelectedItem
            title={user.username}
            meta={`${user.account} · ${user.accountType} · ${user.email}`}
            error={!!userIssue}
            changeLabel="Change user"
            onChange={() => {
              setUser(null);
              refocus(userInput);
            }}
          />
        ) : (
          <div ref={userInput}>
            <SearchSelect
              label="User"
              query={userQuery}
              onQuery={setUserQuery}
              placeholder="Search by username"
              empty="No user found with this username."
              options={users.map((u) => ({ id: u.username, label: u.username, meta: `${u.account} · ${u.accountType}` }))}
              onPick={(id) => {
                const u = users.find((x) => x.username === id) ?? null;
                setUser(u);
                if (u) setUserQuery(u.username);
              }}
            />
          </div>
        )}
        {userIssue && <InlineAlert tone="red">{userIssue}</InlineAlert>}
      </FormSection>

      <FormSection step={2} title="Destination account" done={!!dest && !destIssue} disabled={!userOk}>
        {dest && userOk ? (
          <SelectedItem
            title={dest.name}
            meta={`Account ID ${dest.id} · ${dest.type} · ${dest.active ? "Active" : "Inactive"} · ${dest.sharing}`}
            error={!!destIssue}
            changeLabel="Change destination account"
            onChange={() => {
              setDest(null);
              setRole("");
              refocus(destInput);
            }}
          />
        ) : (
          <div ref={destInput}>
            <SearchSelect
              label="Destination account"
              query={destQuery}
              onQuery={setDestQuery}
              placeholder="Search by account name or Account ID"
              empty="No account found."
              disabled={!userOk}
              options={accounts.map((d) => ({
                id: d.id,
                label: d.name,
                meta: `Account ID ${d.id} · ${d.type}`,
                aside: <StatusChip tone={d.active ? "green" : "gray"}>{d.active ? "Active" : "Inactive"}</StatusChip>,
              }))}
              onPick={(id) => {
                const d = accounts.find((x) => x.id === id) ?? null;
                setDest(d);
                if (d) setDestQuery(d.name);
              }}
            />
          </div>
        )}
        {userOk && destIssue && <InlineAlert tone="red">{destIssue}</InlineAlert>}
      </FormSection>

      <FormSection step={3} title="Destination role" done={!!role && ready} disabled={!userOk || !dest || !!destIssue}>
        <Dropdown
          label="Destination role"
          placeholder="Select role"
          value={role}
          options={ROLES}
          onChange={setRole}
          disabled={!userOk || !dest || !!destIssue}
          className="w-full"
        />
      </FormSection>

      <div className="flex justify-end pt-6">
        <PrimaryButton disabled={!ready} onClick={() => setReviewing(true)}>
          Review move
        </PrimaryButton>
      </div>

      {reviewing && ready && user && dest && (
        <ReviewDialog user={user} dest={dest} role={role} onClose={() => setReviewing(false)} onConfirm={() => onConfirm(user, dest, role)} />
      )}
    </div>
  );
}

/** Same section pattern as Account Settings (16px title, divider below), numbered so the order is clear. */
function FormSection({
  step,
  title,
  done = false,
  disabled = false,
  children,
}: {
  step: number;
  title: string;
  done?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-b border-g-gray-200 py-6 first:pt-0">
      <h2 className={`flex items-center gap-3 text-base font-medium leading-6 ${disabled ? "text-g-gray-400" : "text-g-gray-800"}`}>
        <span
          aria-hidden
          className={`flex size-6 items-center justify-center rounded-full text-xs font-medium leading-[18px] ${
            done ? "bg-g-blue-600 text-g-white" : disabled ? "bg-g-gray-100 text-g-gray-400" : "bg-g-blue-100 text-g-blue-600"
          }`}
        >
          {done ? (
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
          ) : (
            step
          )}
        </span>
        {title}
      </h2>
      <div className="flex flex-col gap-4 pl-9">{children}</div>
    </section>
  );
}

/** PRD 5.5 and AC 7. Same dialog as "Add free prompts". */
function ReviewDialog({
  user,
  dest,
  role,
  onClose,
  onConfirm,
}: {
  user: MoveCandidate;
  dest: DestinationAccount;
  role: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { saved, imported, purchased, exports } = user.data;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-move-title"
        className="flex max-h-[90vh] w-[560px] flex-col gap-6 overflow-y-auto rounded-xl bg-g-white p-8 shadow-[0px_20px_40px_0px_rgba(10,17,26,0.18)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="review-move-title" className="text-[20px] font-medium leading-[30px] text-g-gray-800">
            Review and confirm
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-2 text-g-gray-600 hover:bg-g-gray-100">
            <XmarkIcon />
          </button>
        </div>

        <Details
          rows={[
            ["Username", user.username],
            ["Email address", user.email],
            ["Source account", user.account],
            ["Destination account", dest.name],
            ["Destination role", role],
            ["Sharing configuration", dest.sharing],
          ]}
        />

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium leading-5 text-g-gray-800">Data that moves with the user</h3>
          <Details
            rows={[
              ["Saved Lists", saved],
              ...(imported === null ? [] : ([["Imported Lists", imported]] as [string, ReactNode][])),
              ["Purchased Lists", purchased],
              ["Export History", exports],
            ]}
          />
        </div>

        <div className="flex flex-col gap-2">
          {dest.sharing === "Share All" && (
            <InlineAlert tone="orange">
              {dest.name} is set to Share All. The transferred Saved Lists, Purchased Lists and Export History may become visible to all users in this account.
            </InlineAlert>
          )}
          <InlineAlert tone="orange">The source and destination accounts will be placed in maintenance mode during the move.</InlineAlert>
        </div>

        <div className="flex justify-end gap-3">
          <SecondaryMd onClick={onClose}>Cancel</SecondaryMd>
          <PrimaryButton onClick={onConfirm}>Confirm move</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

/** 40px secondary button, as in the "Add free prompts" dialog. */
function SecondaryMd({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-lg border border-g-gray-300 bg-g-white px-4 py-2.5 text-sm font-medium leading-5 text-g-gray-600 hover:bg-g-gray-50"
    >
      {children}
    </button>
  );
}

function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col">
      {rows.map(([k, v]) => (
        <div key={k} className="flex gap-4 border-b border-g-gray-200 py-2 last:border-b-0">
          <dt className="w-[180px] shrink-0 text-sm leading-5 text-g-gray-500">{k}</dt>
          <dd className="min-w-0 flex-1 text-sm leading-5 text-g-gray-800">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── One move request: details panel ─────────────────────────── */

/**
 * Same pattern as the record details drawer in Search / Saved lists (Figma KLlasWhO7YkfJWYcDCLKR6, 2197:29302):
 * 695px panel on the right over the list, 40px padding, title + status chip, previous / next / Close, icon + label + value rows.
 */
function DetailsPanel({
  record: r,
  onPrev,
  onNext,
  onClose,
  onCancel,
}: {
  record: MoveRecord;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onCancel: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus();
  }, [r.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rows: { icon: IconDefinition; label: string; value: ReactNode; wide?: boolean }[] = [
    { icon: faUser, label: "Username", value: r.username },
    { icon: faEnvelope, label: "Email address", value: r.email },
    { icon: faBuilding, label: "Source account", value: r.source },
    { icon: faBuilding, label: "Destination account", value: r.destination },
    { icon: faIdBadge, label: "Destination role", value: r.role },
    { icon: faClock, label: "Started", value: r.started },
  ];
  if (r.finished) rows.push({ icon: r.status === "Completed" ? faCircleCheck : faClock, label: r.status === "Completed" ? "Completed" : "Ended", value: r.finished });
  if (r.reason) rows.push({ icon: faCircleXmark, label: "Failure reason", value: r.reason, wide: true });
  if (r.reason && r.rollback) rows.push({ icon: faRotateLeft, label: "Rollback result", value: r.rollback, wide: true });
  if (r.manualAction) rows.push({ icon: faWrench, label: "Required manual action", value: r.manualAction, wide: true });

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label={`Move request ${r.id}`}
      className="absolute inset-y-0 right-0 z-20 flex w-full max-w-[695px] flex-col border-l border-g-gray-200 bg-g-white shadow-[-12px_0px_24px_-12px_rgba(16,24,40,0.12)] outline-none"
    >
      <div className="flex shrink-0 flex-col gap-4 border-b border-g-gray-200 px-10 pt-10 pb-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="truncate text-[20px] font-medium leading-[30px] text-g-gray-800">{r.id}</h2>
          <div className="flex shrink-0 gap-2">
            {r.status === "In Progress" && <SecondaryMd onClick={onCancel}>Cancel move</SecondaryMd>}
            <IconButton label="Previous move request" onClick={onPrev}><AngleIcon dir="left" /></IconButton>
            <IconButton label="Next move request" onClick={onNext}><AngleIcon dir="right" /></IconButton>
            <SecondaryMd onClick={onClose}>Close</SecondaryMd>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusChip tone={STATUS_TONE[r.status]}>{r.status}</StatusChip>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-10 py-6">
        {r.status === "In Progress" && <InlineAlert tone="blue">The source and destination accounts are in maintenance mode during the move.</InlineAlert>}
        {r.status === "Completed" && <InlineAlert tone="green">{r.username} can now access {r.destination} with their existing login.</InlineAlert>}
        {r.status === "Failed" && <InlineAlert tone="red">The move failed and was rolled back. The user remains in the source account.</InlineAlert>}
        {r.status === "Manual Resolution Required" && (
          <InlineAlert tone="orange">The move failed and the rollback could not be completed. Manual action is required.</InlineAlert>
        )}
        {r.status === "Cancelled" && (
          <InlineAlert tone="blue">The move was cancelled. Maintenance mode was removed from both accounts and no changes were kept.</InlineAlert>
        )}

        <section className="flex flex-col gap-6">
          <h3 className="text-base font-semibold leading-6 text-g-gray-800">Move details</h3>
          <dl className="grid grid-cols-2 gap-4 px-4">
            {rows.map((row) => (
              <div key={row.label} className={`flex flex-col gap-1 ${row.wide ? "col-span-2" : ""}`}>
                <dt className="flex items-center gap-1 text-sm font-medium leading-5 text-g-gray-800">
                  <FontAwesomeIcon icon={row.icon} aria-hidden className="size-3.5 shrink-0 text-g-gray-400" />
                  {row.label}
                </dt>
                <dd className="break-words pl-[18px] text-sm leading-5 text-g-gray-600">{row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="h-px bg-g-gray-200" />
        </section>
      </div>
    </aside>
  );
}

/** 40px square secondary icon button (Figma: previous / next in the details drawer). */
function IconButton({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={!onClick}
      className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-g-gray-300 bg-g-white text-g-gray-600 hover:bg-g-gray-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-g-white"
    >
      {children}
    </button>
  );
}

/* ── Move history ────────────────────────────────────────────── */

const STATUS_OPTIONS = ["All statuses", ...Object.keys(STATUS_TONE)];

function History({
  rows,
  openId,
  onOpen,
  onCancel,
}: {
  rows: MoveRecord[];
  openId: string | null;
  onOpen: (id: string | null) => void;
  onCancel: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(STATUS_OPTIONS[0]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(30);
  const list = match(rows, query, (r) => [r.username, r.id], true).filter((r) => status === STATUS_OPTIONS[0] || r.status === status);
  const shown = list.slice((page - 1) * perPage, page * perPage);
  const at = list.findIndex((r) => r.id === openId);
  const open = at >= 0 ? list[at] : rows.find((r) => r.id === openId);

  return (
    <div className="rounded-lg border border-g-gray-200">
      <div className="flex items-center gap-2 p-4">
        <SearchField
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          placeholder="Search by username or Move Request ID"
          className="h-10 w-[377px]"
        />
        <Dropdown
          label="Status"
          value={status}
          options={STATUS_OPTIONS}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          className="w-[256px]"
        />
      </div>
      <table className="w-full table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[17%]" />
          <col className="w-[14%]" />
          <col className="w-[15%]" />
          <col className="w-[16%]" />
          <col className="w-[20%]" />
          <col />
        </colgroup>
        <thead>
          <tr className="h-10 border-y border-g-gray-200 bg-g-gray-100">
            {["Move Request ID", "Username", "Source account", "Destination account", "Status", "Started"].map((h) => <Th key={h}>{h}</Th>)}
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr
              key={r.id}
              tabIndex={0}
              onClick={() => onOpen(r.id)}
              onKeyDown={(e) => e.key === "Enter" && onOpen(r.id)}
              aria-selected={r.id === openId}
              className={`cursor-pointer border-b border-g-gray-200 text-sm leading-5 text-g-gray-800 ${r.id === openId ? "bg-g-blue-50" : "hover:bg-g-gray-50"}`}
            >
              <td className="h-[57px] truncate px-4 font-medium text-g-blue-600">{r.id}</td>
              <td className="truncate px-4">{r.username}</td>
              <td className="truncate px-4">{r.source}</td>
              <td className="truncate px-4">{r.destination}</td>
              <td className="px-4"><StatusChip tone={STATUS_TONE[r.status]}>{r.status}</StatusChip></td>
              <td className="truncate px-4">{r.started}</td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-sm text-g-gray-500">No moves match your filters.</td>
            </tr>
          )}
        </tbody>
      </table>
      <TablePagination
        total={list.length}
        page={page}
        perPage={perPage}
        onPage={setPage}
        onPerPage={(n) => {
          setPerPage(n);
          setPage(1);
        }}
        className="rounded-b-lg bg-g-gray-50 p-4"
      />
      {open && (
        <DetailsPanel
          record={open}
          onPrev={at > 0 ? () => onOpen(list[at - 1].id) : undefined}
          onNext={at >= 0 && at < list.length - 1 ? () => onOpen(list[at + 1].id) : undefined}
          onClose={() => onOpen(null)}
          onCancel={() => onCancel(open.id)}
        />
      )}
    </div>
  );
}

/* ── Helpers ─────────────────────────────────────────────────── */

/** Case-insensitive contains. An empty query returns nothing unless `all`. */
function match<T>(list: T[], query: string, fields: (x: T) => string[], all = false): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return all ? list : [];
  return list.filter((x) => fields(x).some((f) => f.toLowerCase().includes(q)));
}

interface Preset {
  userQuery: string;
  user: MoveCandidate | null;
  destQuery: string;
  dest: DestinationAccount | null;
  role: string;
  reviewing: boolean;
}

function presetFor(start: MoveUserStart): Preset {
  const [john, , maria] = MOVE_USERS;
  const [xCompany, smartHealth, northwind] = DESTINATIONS;
  const base: Preset = { userQuery: "", user: null, destQuery: "", dest: null, role: "", reviewing: false };
  switch (start) {
    case "review":
      return { userQuery: "jsmith", user: john, destQuery: "X Company", dest: xCompany, role: "User", reviewing: true };
    case "review-share-all":
      return { userQuery: "jsmith", user: john, destQuery: "Smart", dest: smartHealth, role: "User", reviewing: true };
    case "blocked-user":
      return { ...base, userQuery: "mlopez", user: maria };
    case "blocked-destination":
      return { ...base, userQuery: "jsmith", user: john, destQuery: "Northwind", dest: northwind };
    default:
      return base;
  }
}

/** Scenarios that open on a finished or running move add that move to the history first. */
function initialState(start: MoveUserStart): { tab: "new" | "history"; history: MoveRecord[]; openId: string | null; email: boolean } {
  const ending: Partial<Record<MoveUserStart, MoveOutcome | "cancelled" | "running">> = {
    running: "running",
    completed: "success",
    failed: "failed",
    manual: "manual",
    cancelled: "cancelled",
    "email-completed": "success",
    "email-failed": "failed",
    "email-manual": "manual",
  };
  const how = ending[start];
  if (!how) return { tab: start === "history" ? "history" : "new", history: MOVE_HISTORY, openId: null, email: false };
  const running = startRecord(MOVE_USERS[0], DESTINATIONS[0], "User");
  const record = how === "running" ? running : finish(running, how);
  return { tab: "history", history: [record, ...MOVE_HISTORY], openId: record.id, email: start.startsWith("email-") };
}

function startRecord(user: MoveCandidate, dest: DestinationAccount, role: string): MoveRecord {
  return {
    id: nextMoveId(),
    username: user.username,
    email: user.email,
    source: user.account,
    destination: dest.name,
    role,
    status: "In Progress",
    started: nowLabel(),
  };
}

function finish(r: MoveRecord, how: MoveOutcome | "cancelled"): MoveRecord {
  const finished = nowLabel();
  switch (how) {
    case "success":
      return { ...r, status: "Completed", finished };
    case "failed":
      return { ...r, status: "Failed", finished, reason: FAILURE_REASON, rollback: "Rolled back. The user remains in the Freemium account." };
    case "manual":
      return { ...r, status: "Manual Resolution Required", finished, reason: FAILURE_REASON, rollback: "Rollback could not be completed.", manualAction: MANUAL_ACTION };
    case "cancelled":
      return { ...r, status: "Cancelled", finished };
  }
}
