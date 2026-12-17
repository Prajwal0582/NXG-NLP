/**
 * Admin › Move User (Super Admin). PRD: NXG/documents/Move user PRD.pdf · notes: NXG/knowledge/move-user.md
 * No Figma yet: layout follows the existing admin pages (AdminView). Copy is drafted from the PRD.
 * Freemium → Subscription only.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  DESTINATIONS,
  FAIL_AT,
  FAILURE_REASON,
  MANUAL_ACTION,
  MOVE_HISTORY,
  MOVE_STEPS,
  MOVE_USERS,
  ROLES,
  destinationBlock,
  nextMoveId,
  nowLabel,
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
  | "history";

interface Props {
  start: MoveUserStart;
  outcome: MoveOutcome;
  onOutcome: (o: MoveOutcome) => void;
  onBack: () => void;
}

const BLUE = "bg-[#008DC3] hover:bg-[#007AAB] text-white";

export default function MoveUserView({ start, outcome, onOutcome, onBack }: Props) {
  const [tab, setTab] = useState<"new" | "history">(start === "history" ? "history" : "new");
  const [history, setHistory] = useState<MoveRecord[]>(MOVE_HISTORY);
  const [email, setEmail] = useState<MoveRecord | null>(null);
  // `run` = the move in progress / finished, shown instead of the form.
  const [run, setRun] = useState<MoveRecord | null>(null);
  const [step, setStep] = useState(0);

  // Form state
  const preset = useMemo(() => presetFor(start), [start]);
  const [userQuery, setUserQuery] = useState(preset.userQuery);
  const [userResults, setUserResults] = useState<MoveCandidate[] | null>(preset.userQuery ? search(preset.userQuery) : null);
  const [user, setUser] = useState<MoveCandidate | null>(preset.user);
  const [destQuery, setDestQuery] = useState(preset.destQuery);
  const [destResults, setDestResults] = useState<DestinationAccount[] | null>(preset.destQuery ? searchDest(preset.destQuery) : null);
  const [dest, setDest] = useState<DestinationAccount | null>(preset.dest);
  const [role, setRole] = useState(preset.role);

  const userBlock = user?.block;
  const destBlock = user && dest ? destinationBlock(user, dest) : undefined;
  const ready = !!user && !userBlock && !!dest && !destBlock && !!role;

  // Scenarios that open on a running / finished move. Ref guard: React dev mode runs effects twice.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    if (["running", "completed", "failed", "manual", "cancelled"].includes(start) && preset.user && preset.dest) {
      const r = startRecord(preset.user, preset.dest, preset.role || ROLES[0]);
      if (start === "running") {
        setRun(r);
        setStep(1);
        setHistory((h) => [r, ...h]);
      } else {
        const finished = finish(r, start === "completed" ? "success" : start === "cancelled" ? "cancelled" : (start as MoveOutcome));
        setRun(finished);
        setStep(start === "completed" ? MOVE_STEPS.length : FAIL_AT);
        setHistory((h) => [finished, ...h]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Progress through PRD 5.6 steps while In Progress.
  useEffect(() => {
    if (!run || run.status !== "In Progress") return;
    const stopAt = outcome === "success" ? MOVE_STEPS.length : FAIL_AT;
    if (step >= stopAt) {
      const done = finish(run, outcome);
      setRun(done);
      setHistory((h) => h.map((x) => (x.id === done.id ? done : x)));
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 700);
    return () => clearTimeout(t);
  }, [run, step, outcome]);

  function confirmMove() {
    if (!ready || !user || !dest) return;
    const r = startRecord(user, dest, role);
    setRun(r);
    setStep(1);
    setHistory((h) => [r, ...h]);
  }

  function cancelRunning() {
    if (!run) return;
    const c = finish(run, "cancelled");
    setRun(c);
    setHistory((h) => h.map((x) => (x.id === c.id ? c : x)));
  }

  function resetForm() {
    setRun(null);
    setStep(0);
    setUserQuery("");
    setUserResults(null);
    setUser(null);
    setDestQuery("");
    setDestResults(null);
    setDest(null);
    setRole("");
  }

  return (
    <div className="relative h-full overflow-y-auto bg-g-white">
      <div className="flex min-h-full flex-col gap-6 p-4 sm:p-10">
        <div className="flex w-full items-start gap-2 border-b border-g-gray-200 pb-4">
          <button type="button" onClick={onBack} aria-label="Back" className="mt-[5px] text-g-gray-600 hover:text-g-gray-800">
            ←
          </button>
          <div className="flex flex-col gap-1">
            <h1 className="text-[20px] font-medium leading-[30px] text-g-gray-800">Move User</h1>
            <p className="text-base leading-6 text-g-gray-500">Move a Freemium user to a Subscription account without recreating the user.</p>
          </div>
        </div>

        <div className="flex gap-6 border-b border-g-gray-200">
          {(["new", "history"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 pb-2 text-base font-medium ${tab === t ? "border-[#05587C] text-[#05587C]" : "border-transparent text-g-gray-400"}`}
            >
              {t === "new" ? "New move" : "Move history"}
            </button>
          ))}
        </div>

        {tab === "history" ? (
          <HistoryTable rows={history} onEmail={setEmail} />
        ) : run ? (
          <RunPanel
            run={run}
            step={step}
            onCancel={cancelRunning}
            onEmail={() => setEmail(run)}
            onAnother={resetForm}
            onHistory={() => setTab("history")}
          />
        ) : (
          <div className="flex max-w-[880px] flex-col gap-4">
            {/* 1 · Find user */}
            <StepCard n={1} title="Find user" done={!!user && !userBlock}>
              <SearchRow
                placeholder="Search by username"
                value={userQuery}
                onChange={setUserQuery}
                onSearch={() => {
                  setUserResults(search(userQuery));
                  setUser(null);
                  setDest(null);
                  setDestResults(null);
                }}
              />
              <p className="text-xs text-g-gray-500">Search by username. Email addresses aren't unique, so they can't be used to find a user.</p>
              {userResults &&
                (userResults.length === 0 ? (
                  <p className="text-sm text-g-gray-600">No user found with this username.</p>
                ) : (
                  <ResultTable
                    head={["Username", "Current account name", "Current account type"]}
                    rows={userResults.map((u) => ({
                      key: u.username,
                      cells: [u.username, u.account, u.accountType],
                      selected: user?.username === u.username,
                      onSelect: () => {
                        setUser(u);
                        setDest(null);
                      },
                    }))}
                  />
                ))}
              {userBlock && <Alert tone="error">{userBlock}</Alert>}
            </StepCard>

            {/* 2 · Destination account + role */}
            <StepCard n={2} title="Select destination account" disabled={!user || !!userBlock} done={!!dest && !destBlock && !!role}>
              <SearchRow
                placeholder="Search by account name or Account ID"
                value={destQuery}
                onChange={setDestQuery}
                onSearch={() => {
                  setDestResults(searchDest(destQuery));
                  setDest(null);
                }}
              />
              {destResults &&
                (destResults.length === 0 ? (
                  <p className="text-sm text-g-gray-600">No account found.</p>
                ) : (
                  <ResultTable
                    head={["Account name", "Account ID", "Account type"]}
                    rows={destResults.map((d) => ({
                      key: d.id,
                      cells: [d.name, d.id, `${d.type}${d.type === "Subscription" ? (d.active ? " · Active" : " · Inactive") : ""}`],
                      selected: dest?.id === d.id,
                      onSelect: () => setDest(d),
                    }))}
                  />
                ))}
              {destBlock && <Alert tone="error">{destBlock}</Alert>}
              {dest && !destBlock && (
                <label className="flex max-w-[320px] flex-col gap-1 text-sm text-g-gray-700">
                  Destination role
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 rounded-lg border border-g-gray-300 bg-white px-3 text-sm text-g-gray-700 focus:border-[#008DC3] focus:outline-none"
                  >
                    <option value="">Select role</option>
                    {ROLES.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              )}
            </StepCard>

            {/* 3 · Review and confirm */}
            <StepCard n={3} title="Review and confirm" disabled={!user || !!userBlock || !dest || !!destBlock}>
              {user && dest && !userBlock && !destBlock && (
                <>
                  <Summary
                    rows={[
                      ["Username", user.username],
                      ["Email address", user.email],
                      ["Source account", `${user.account} (Freemium)`],
                      ["Destination account", `${dest.name} (Subscription · ID ${dest.id})`],
                      ["Destination role", role || "—"],
                      ["Sharing configuration", dest.sharing],
                    ]}
                  />
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium text-g-gray-800">Data that moves with the user</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <DataTile label="Saved Lists" value={user.data.saved} />
                      <DataTile label="Imported Lists" value={user.data.imported ?? "Not enabled"} />
                      <DataTile label="Purchased Lists" value={user.data.purchased} />
                      <DataTile label="Export History" value={user.data.exports} />
                    </div>
                    <p className="text-xs text-g-gray-500">
                      The user keeps their login, Contact ThinkId and Preferred Database. {dest.name}'s settings, preferences, access and permissions will apply.
                    </p>
                  </div>
                  {dest.sharing === "Share All" && (
                    <Alert tone="warning">{dest.name} is set to Share All. The transferred Saved Lists, Purchased Lists and Export History may become visible to all users in this account.</Alert>
                  )}
                  <Alert tone="warning">The source and destination accounts will be placed in maintenance mode during the move.</Alert>
                  {!role && <p className="text-sm text-[#B42318]">Select a destination role to continue.</p>}
                  <div className="flex flex-wrap gap-3">
                    <button type="button" disabled={!ready} onClick={confirmMove} className={`h-10 rounded-lg px-5 text-sm font-medium disabled:opacity-50 ${BLUE}`}>
                      Confirm move
                    </button>
                    <button type="button" onClick={resetForm} className="h-10 rounded-lg border border-g-gray-300 px-5 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50">
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </StepCard>
          </div>
        )}
      </div>

      {email && <EmailPreview record={email} onClose={() => setEmail(null)} />}

      {/* Prototype-only: choose how the next move ends. */}
      <div className="mx-4 mb-6 flex w-fit flex-wrap items-center gap-2 rounded-lg border border-g-gray-200 bg-white p-2 text-xs shadow-lg sm:mx-10 lg:fixed lg:right-24 lg:bottom-20 lg:z-40 lg:m-0">
        <span className="px-1 text-g-gray-500">Prototype · move outcome</span>
        {(["success", "failed", "manual"] as const).map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onOutcome(o)}
            className={`rounded px-2 py-1 ${outcome === o ? "bg-g-gray-800 text-white" : "text-g-gray-700 hover:bg-g-gray-100"}`}
          >
            {o === "success" ? "Completed" : o === "failed" ? "Failed" : "Manual"}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Helpers ─────────────────────────────────────────────────── */

function search(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return MOVE_USERS.filter((u) => u.username.toLowerCase().includes(s));
}
function searchDest(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return DESTINATIONS.filter((d) => d.name.toLowerCase().includes(s) || d.id.includes(s));
}

function presetFor(start: MoveUserStart) {
  const john = MOVE_USERS[0];
  const x = DESTINATIONS[0];
  const empty = { userQuery: "", user: null as MoveCandidate | null, destQuery: "", dest: null as DestinationAccount | null, role: "" };
  switch (start) {
    case "review":
    case "running":
    case "completed":
    case "failed":
    case "manual":
    case "cancelled":
      return { userQuery: "jsmith", user: john, destQuery: "X Company", dest: x, role: "User" };
    case "review-share-all":
      return { userQuery: "jsmith", user: john, destQuery: "Smart", dest: DESTINATIONS[1], role: "User" };
    case "blocked-user":
      return { ...empty, userQuery: "mlopez", user: MOVE_USERS[2] };
    case "blocked-destination":
      return { ...empty, userQuery: "jsmith", user: john, destQuery: "Northwind", dest: DESTINATIONS[2] };
    default:
      return empty;
  }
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
      return { ...r, status: "Cancelled", finished, rollback: "Maintenance mode was removed from both accounts and no changes were kept." };
  }
}

/* ── Pieces ──────────────────────────────────────────────────── */

function StepCard({ n, title, children, disabled, done }: { n: number; title: string; children: ReactNode; disabled?: boolean; done?: boolean }) {
  return (
    <section className={`flex flex-col gap-4 rounded-lg border border-g-gray-200 p-4 sm:p-6 ${disabled ? "opacity-50" : ""}`} aria-disabled={disabled || undefined}>
      <h2 className="flex items-center gap-3 text-lg font-medium text-g-gray-800">
        <span className={`flex size-7 items-center justify-center rounded-full text-sm ${done ? "bg-g-green-600 text-white" : "bg-g-gray-100 text-g-gray-700"}`}>
          {done ? "✓" : n}
        </span>
        {title}
      </h2>
      {!disabled && children}
    </section>
  );
}

function SearchRow({ placeholder, value, onChange, onSearch }: { placeholder: string; value: string; onChange: (v: string) => void; onSearch: () => void }) {
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 flex-1 rounded-lg border border-g-gray-300 px-3 text-sm text-g-gray-800 placeholder:text-g-gray-500 focus:border-[#008DC3] focus:outline-none sm:max-w-[420px]"
      />
      <button type="submit" className={`h-10 rounded-lg px-5 text-sm font-medium ${BLUE}`}>
        Search
      </button>
    </form>
  );
}

function ResultTable({ head, rows }: { head: string[]; rows: { key: string; cells: string[]; selected: boolean; onSelect: () => void }[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-g-gray-200">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-g-gray-50 text-g-gray-600">
          <tr>
            <th className="w-10 px-3 py-2" />
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} onClick={r.onSelect} className={`cursor-pointer border-t border-g-gray-200 ${r.selected ? "bg-g-blue-50" : "hover:bg-g-gray-50"}`}>
              <td className="px-3 py-2">
                <input type="radio" readOnly checked={r.selected} className="accent-[#008DC3]" aria-label={`Select ${r.cells[0]}`} />
              </td>
              {r.cells.map((c, i) => (
                <td key={i} className={`px-3 py-2 ${i === 0 ? "font-medium text-g-gray-800" : "text-g-gray-600"}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Alert({ tone, children }: { tone: "error" | "warning" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]",
    warning: "border-[#FEDF89] bg-[#FFFAEB] text-[#B54708]",
    success: "border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]",
    info: "border-g-gray-200 bg-g-gray-50 text-g-gray-700",
  }[tone];
  const icon = { error: "⊘", warning: "⚠", success: "✓", info: "ⓘ" }[tone];
  return (
    <div role={tone === "error" ? "alert" : undefined} className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${styles}`}>
      <span aria-hidden className="leading-5">{icon}</span>
      <span>{children}</span>
    </div>
  );
}

function Summary({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg bg-g-gray-50 p-4 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-col">
          <dt className="text-xs text-g-gray-500">{k}</dt>
          <dd className="text-sm font-medium text-g-gray-800">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function DataTile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-g-gray-200 p-3">
      <p className="text-xs text-g-gray-500">{label}</p>
      <p className="text-base font-medium text-g-gray-800">{value}</p>
    </div>
  );
}

export function StatusBadge({ status }: { status: MoveStatus }) {
  const s = {
    "In Progress": "bg-g-blue-50 text-g-blue-700",
    Completed: "bg-[#ECFDF3] text-[#067647]",
    Failed: "bg-[#FEF3F2] text-[#B42318]",
    "Manual Resolution Required": "bg-[#FFFAEB] text-[#B54708]",
    Cancelled: "bg-g-gray-100 text-g-gray-700",
  }[status];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${s}`}>{status}</span>;
}

function RunPanel({
  run,
  step,
  onCancel,
  onEmail,
  onAnother,
  onHistory,
}: {
  run: MoveRecord;
  step: number;
  onCancel: () => void;
  onEmail: () => void;
  onAnother: () => void;
  onHistory: () => void;
}) {
  const running = run.status === "In Progress";
  const failed = run.status === "Failed" || run.status === "Manual Resolution Required";
  return (
    <div className="flex max-w-[880px] flex-col gap-4 rounded-lg border border-g-gray-200 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-medium text-g-gray-800">Move request {run.id}</h2>
        <StatusBadge status={run.status} />
      </div>
      <Summary
        rows={[
          ["Username", run.username],
          ["Email address", run.email],
          ["Source account", run.source],
          ["Destination account", run.destination],
          ["Destination role", run.role],
          [run.finished ? (run.status === "Completed" ? "Completed" : "Ended") : "Started", run.finished ?? run.started],
        ]}
      />

      {run.status === "Completed" && <Alert tone="success">{run.username} now uses their existing login to access {run.destination}. They won't receive a notification about the move.</Alert>}
      {run.status === "Failed" && <Alert tone="error">The move failed: {run.reason} {run.rollback}</Alert>}
      {run.status === "Manual Resolution Required" && (
        <Alert tone="warning">
          The move failed and {run.rollback?.toLowerCase()} Required manual action: {run.manualAction}
        </Alert>
      )}
      {run.status === "Cancelled" && <Alert tone="info">Move cancelled. {run.rollback}</Alert>}

      {run.status !== "Cancelled" && (
        <ol className="flex flex-col gap-2">
          {MOVE_STEPS.map((label, i) => {
            const isDone = i < step && !(failed && i === FAIL_AT);
            const isFail = failed && i === FAIL_AT;
            const isNow = running && i === step;
            return (
              <li key={label} className={`flex items-center gap-3 text-sm ${i > step && !isDone ? "text-g-gray-400" : "text-g-gray-700"}`}>
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                    isFail ? "bg-[#FEF3F2] text-[#B42318]" : isDone ? "bg-g-green-600 text-white" : isNow ? "animate-pulse bg-g-blue-100 text-g-blue-700" : "bg-g-gray-100"
                  }`}
                >
                  {isFail ? "✕" : isDone ? "✓" : ""}
                </span>
                {label}
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        {running ? (
          <button type="button" onClick={onCancel} className="h-10 rounded-lg border border-g-gray-300 px-5 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50">
            Cancel move
          </button>
        ) : (
          <>
            {run.status !== "Cancelled" && (
              <button type="button" onClick={onEmail} className={`h-10 rounded-lg px-5 text-sm font-medium ${BLUE}`}>
                View email sent to you
              </button>
            )}
            <button type="button" onClick={onAnother} className="h-10 rounded-lg border border-g-gray-300 px-5 text-sm font-medium text-g-gray-700 hover:bg-g-gray-50">
              Start another move
            </button>
            <button type="button" onClick={onHistory} className="h-10 rounded-lg px-3 text-sm font-medium text-[#008DC3] hover:underline">
              View move history
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function HistoryTable({ rows, onEmail }: { rows: MoveRecord[]; onEmail: (r: MoveRecord) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-g-gray-200">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-g-gray-50 text-g-gray-600">
          <tr>
            {["Move Request ID", "Username", "Source account", "Destination account", "Status", "Started", "Completed / ended", ""].map((h) => (
              <th key={h} className="px-3 py-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-g-gray-200 align-top">
              <td className="px-3 py-3 font-medium text-g-gray-800">{r.id}</td>
              <td className="px-3 py-3 text-g-gray-700">{r.username}</td>
              <td className="px-3 py-3 text-g-gray-700">{r.source}</td>
              <td className="px-3 py-3 text-g-gray-700">{r.destination}</td>
              <td className="px-3 py-3">
                <StatusBadge status={r.status} />
                {r.reason && <p className="mt-1 max-w-[220px] text-xs text-g-gray-500">{r.reason}</p>}
              </td>
              <td className="px-3 py-3 text-g-gray-600">{r.started}</td>
              <td className="px-3 py-3 text-g-gray-600">{r.finished ?? "—"}</td>
              <td className="px-3 py-3">
                {r.status !== "In Progress" && r.status !== "Cancelled" && (
                  <button type="button" onClick={() => onEmail(r)} className="whitespace-nowrap text-sm font-medium text-[#008DC3] hover:underline">
                    View email
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** PRD §10 — email to the initiating Super Admin. */
function EmailPreview({ record, onClose }: { record: MoveRecord; onClose: () => void }) {
  const ok = record.status === "Completed";
  const rows: [string, string][] = [
    ["Move Request ID", record.id],
    ["Username", record.username],
    ["Email address", record.email],
    ["Source account", record.source],
    ["Destination account", record.destination],
    [ok ? "Move status" : "Failure status", record.status],
  ];
  if (ok) rows.push(["Completion date and time", record.finished ?? ""]);
  else {
    rows.push(["Failure reason", record.reason ?? ""], ["Rollback result", record.rollback ?? ""]);
    if (record.manualAction) rows.push(["Required manual action", record.manualAction]);
  }
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[rgba(29,41,57,0.5)]" onClick={onClose} />
      <div role="dialog" aria-modal className="relative flex max-h-[90vh] w-[560px] max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-g-gray-200 px-6 py-4">
          <div>
            <p className="text-xs text-g-gray-500">Email preview · sent to you (initiating Super Admin)</p>
            <h2 className="text-lg font-medium text-g-gray-800">
              {ok ? `Move request ${record.id} completed` : `Move request ${record.id} failed`}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-g-gray-500 hover:text-g-gray-800">✕</button>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
          <p className="text-sm text-g-gray-700">
            {ok
              ? `${record.username} was moved from ${record.source} to ${record.destination}.`
              : `The move of ${record.username} from ${record.source} to ${record.destination} did not complete.`}
          </p>
          <table className="w-full text-left text-sm">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-t border-g-gray-200">
                  <th className="w-[44%] py-2 pr-3 font-normal text-g-gray-500">{k}</th>
                  <td className="py-2 font-medium text-g-gray-800">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-g-gray-200 px-6 py-4">
          <button type="button" onClick={onClose} className={`h-10 w-full rounded-lg text-sm font-medium ${BLUE}`}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
