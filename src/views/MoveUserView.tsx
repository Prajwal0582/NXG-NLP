/**
 * Admin › Move User (Super Admin). PRD: NXG/documents/Move user PRD.pdf · notes: NXG/knowledge/move-user.md
 * No Figma yet: built only from the approved admin page's parts (components/admin/AdminParts). Copy is drafted from the PRD.
 * Freemium → Subscription only.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftIcon,
  Dropdown,
  InlineAlert,
  PrimaryButton,
  PrototypePanel,
  Radio,
  SearchField,
  StatusChip,
  TablePagination,
  Tabs,
  Th,
  XmarkIcon,
  type Tone,
} from "../components/admin/AdminParts";
import MoveEmail from "../components/admin/MoveEmail";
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
    setAutoId(r.id);
    setFormKey((k) => k + 1);
  }

  if (email && open) return <MoveEmail record={open} onClose={() => setEmail(false)} />;

  return (
    <div className="relative h-full overflow-y-auto bg-g-white">
      {open ? (
        <RequestPage
          record={open}
          onBack={() => {
            setOpenId(null);
            setTab("history");
          }}
          onCancel={() => end(open.id, "cancelled")}
        />
      ) : (
        <div className="flex min-h-full flex-col gap-6 px-10 pt-6 pb-24">
          <h1 className="text-[20px] font-medium leading-[30px] text-g-gray-800">Move User</h1>
          <Tabs
            tabs={[
              { id: "new", label: "New move" },
              { id: "history", label: "Move history" },
            ]}
            active={tab}
            onChange={setTab}
          />
          {tab === "new" ? (
            <MoveForm key={formKey} start={formKey === 0 ? start : "start"} history={history} onConfirm={confirm} />
          ) : (
            <History rows={history} onOpen={setOpenId} />
          )}
        </div>
      )}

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

  return (
    <div className="flex flex-col">
      <FormSection title="User">
        <SearchField
          value={userQuery}
          onChange={(v) => {
            setUserQuery(v);
            setUser(null);
          }}
          placeholder="Search by username"
          className="h-10 w-[377px]"
        />
        {userQuery.trim() && (
          <PickTable
            name="move-user"
            head={["Username", "Current account name", "Current account type"]}
            empty="No user found with this username."
            rows={users.map((u) => ({
              id: u.username,
              cells: [u.username, u.account, u.accountType],
              selected: user?.username === u.username,
              onSelect: () => setUser(u),
            }))}
          />
        )}
        {userIssue && <InlineAlert tone="red">{userIssue}</InlineAlert>}
      </FormSection>

      <FormSection title="Destination account">
        <SearchField
          value={destQuery}
          onChange={(v) => {
            setDestQuery(v);
            setDest(null);
          }}
          placeholder="Search by account name or Account ID"
          disabled={!userOk}
          className="h-10 w-[377px]"
        />
        {userOk && destQuery.trim() && (
          <PickTable
            name="move-destination"
            head={["Account name", "Account ID", "Account type", "Status"]}
            empty="No account found."
            rows={accounts.map((d) => ({
              id: d.id,
              cells: [
                d.name,
                d.id,
                d.type,
                <StatusChip key="s" tone={d.active ? "green" : "gray"}>{d.active ? "Active" : "Inactive"}</StatusChip>,
              ],
              selected: dest?.id === d.id,
              onSelect: () => setDest(d),
            }))}
          />
        )}
        {destIssue && <InlineAlert tone="red">{destIssue}</InlineAlert>}
      </FormSection>

      <FormSection title="Destination role">
        <Dropdown
          label="Destination role"
          placeholder="Select role"
          value={role}
          options={ROLES}
          onChange={setRole}
          disabled={!userOk || !dest || !!destIssue}
          className="w-[377px]"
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

/** Same section pattern as Account Settings: 16px title, divider below. */
function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-b border-g-gray-200 py-6 first:pt-0">
      <h2 className="text-base font-medium leading-6 text-g-gray-800">{title}</h2>
      {children}
    </section>
  );
}

/** Search results with one selectable row (Genie data table, radio button). */
function PickTable({
  name,
  head,
  rows,
  empty,
}: {
  name: string;
  head: string[];
  rows: { id: string; cells: ReactNode[]; selected: boolean; onSelect: () => void }[];
  empty: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-g-gray-200">
      <table className="w-full table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[52px]" />
          {head.map((h) => <col key={h} />)}
        </colgroup>
        <thead>
          <tr className="h-10 border-b border-g-gray-200 bg-g-gray-100">
            <th />
            {head.map((h) => <Th key={h}>{h}</Th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.id}
              onClick={r.onSelect}
              className={`cursor-pointer border-b border-g-gray-200 last:border-b-0 ${r.selected ? "bg-g-blue-50" : "hover:bg-g-gray-50"}`}
            >
              <td className="h-[57px] pl-4">
                <label className="flex cursor-pointer rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-g-blue-600 w-fit">
                  <input type="radio" name={name} className="sr-only" checked={r.selected} onChange={r.onSelect} aria-label={`Select ${r.id}`} />
                  <Radio selected={r.selected} size="md" />
                </label>
              </td>
              {r.cells.map((c, i) => <td key={i} className="truncate px-4 text-sm leading-5 text-g-gray-800">{c}</td>)}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={head.length + 1} className="px-4 py-8 text-center text-sm text-g-gray-500">{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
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

/* ── One move request ────────────────────────────────────────── */

function RequestPage({ record: r, onBack, onCancel }: { record: MoveRecord; onBack: () => void; onCancel: () => void }) {
  const rows: [string, ReactNode][] = [
    ["Username", r.username],
    ["Email address", r.email],
    ["Source account", r.source],
    ["Destination account", r.destination],
    ["Destination role", r.role],
    ["Started", r.started],
  ];
  if (r.finished) rows.push([r.status === "Completed" ? "Completed" : "Ended", r.finished]);
  if (r.reason) rows.push(["Failure reason", r.reason]);
  if (r.reason && r.rollback) rows.push(["Rollback result", r.rollback]);
  if (r.manualAction) rows.push(["Required manual action", r.manualAction]);

  return (
    <div className="flex min-h-full flex-col gap-6 p-10">
      <div className="flex w-full items-start gap-2 border-b border-g-gray-200 pb-4">
        <button type="button" onClick={onBack} aria-label="Back to Move history" className="mt-[5px] text-g-gray-600 hover:text-g-gray-800">
          <ArrowLeftIcon />
        </button>
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center gap-3">
            <h1 className="text-[20px] font-medium leading-[30px] text-g-gray-800">{r.id}</h1>
            <StatusChip tone={STATUS_TONE[r.status]}>{r.status}</StatusChip>
          </div>
          <p className="text-base leading-6 text-g-gray-500">{r.username}</p>
        </div>
        {r.status === "In Progress" && <SecondaryMd onClick={onCancel}>Cancel move</SecondaryMd>}
      </div>

      <div className="flex w-full max-w-[880px] flex-col gap-6">
        {r.status === "In Progress" && <InlineAlert tone="blue">The source and destination accounts are in maintenance mode during the move.</InlineAlert>}
        {r.status === "Completed" && (
          <InlineAlert tone="green">{r.username} can now access {r.destination} with their existing login.</InlineAlert>
        )}
        {r.status === "Failed" && <InlineAlert tone="red">The move failed and was rolled back. The user remains in the source account.</InlineAlert>}
        {r.status === "Manual Resolution Required" && (
          <InlineAlert tone="orange">The move failed and the rollback could not be completed. Manual action is required.</InlineAlert>
        )}
        {r.status === "Cancelled" && (
          <InlineAlert tone="blue">The move was cancelled. Maintenance mode was removed from both accounts and no changes were kept.</InlineAlert>
        )}
        <Details rows={rows} />
      </div>
    </div>
  );
}

/* ── Move history ────────────────────────────────────────────── */

const STATUS_OPTIONS = ["All statuses", ...Object.keys(STATUS_TONE)];

function History({ rows, onOpen }: { rows: MoveRecord[]; onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(STATUS_OPTIONS[0]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(30);
  const list = match(rows, query, (r) => [r.username, r.id], true).filter((r) => status === STATUS_OPTIONS[0] || r.status === status);
  const shown = list.slice((page - 1) * perPage, page * perPage);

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
              className="cursor-pointer border-b border-g-gray-200 text-sm leading-5 text-g-gray-800 hover:bg-g-gray-50"
            >
              <td className="h-[57px] truncate px-4">{r.id}</td>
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
