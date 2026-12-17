/**
 * The email the initiating Super Admin gets (PRD §10). It is not a product screen, so it fills the window without the
 * app shell. Opened from its own scenarios or from the prototype panel. No email template yet: layout is a placeholder.
 */
import dataAxleLogo from "../../assets/data-axle-logo.svg";
import salesgenieWordmark from "../../assets/salesgenie-wordmark.svg";
import type { MoveRecord } from "../../data/moveUser";
import { PrototypePanel } from "./AdminParts";

export default function MoveEmail({ record: r, onClose }: { record: MoveRecord; onClose: () => void }) {
  const ok = r.status === "Completed";
  const rows: [string, string | undefined][] = [
    ["Move Request ID", r.id],
    ["Username", r.username],
    ["Email address", r.email],
    ["Source account", r.source],
    ["Destination account", r.destination],
    ["Status", r.status],
    ["Completed", ok ? r.finished : undefined],
    ["Failure reason", r.reason],
    ["Rollback result", r.rollback],
    ["Required manual action", r.manualAction],
  ];
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-g-gray-100 px-4 py-16">
      <div className="mx-auto w-[600px] max-w-full overflow-hidden rounded-lg border border-g-gray-200 bg-g-white">
        <div className="flex h-16 items-center gap-2 bg-g-gray-800 px-8">
          <img src={dataAxleLogo} alt="Data Axle" className="size-10" />
          <img src={salesgenieWordmark} alt="salesgenie" className="h-6" />
        </div>
        <div className="flex flex-col gap-6 p-8">
          <div className="flex flex-col gap-2">
            <h1 className="text-[20px] font-medium leading-[30px] text-g-gray-800">{ok ? "User move completed" : "User move failed"}</h1>
            <p className="text-sm leading-5 text-g-gray-600">
              {ok ? `${r.username} was moved from ${r.source} to ${r.destination}.` : `${r.username} could not be moved from ${r.source} to ${r.destination}.`}
            </p>
          </div>
          <dl>
            {rows.map(([k, v]) =>
              v ? (
                <div key={k} className="flex gap-4 border-t border-g-gray-200 py-3">
                  <dt className="w-[180px] shrink-0 text-sm leading-5 text-g-gray-500">{k}</dt>
                  <dd className="min-w-0 flex-1 text-sm leading-5 text-g-gray-800">{v}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      </div>
      <PrototypePanel title="Email to the Super Admin">
        <button type="button" onClick={onClose} className="text-xs font-medium leading-[18px] text-g-blue-600 hover:text-g-blue-700">
          Back to Move User
        </button>
      </PrototypePanel>
    </div>
  );
}
