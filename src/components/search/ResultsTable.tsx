/** Results on Search for leads. Figma Data Table: 31279:40936 (consumer), 7321:69470 (business). */
import { useState, type ReactNode } from "react";
import { TablePagination } from "../admin/AdminParts";
import type { IntentDatabase } from "../../data/intentCrossSell";
import { resultRows, type ResultRow } from "../../data/searchResults";
import { Fa, type FaName } from "./SearchIcons";

const ROW = "grid grid-cols-1 border-b border-g-gray-200 sm:grid-cols-3";

function Line({ icon, children }: { icon: FaName; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 text-sm leading-5 text-g-gray-600">
      <Fa name={icon} className="text-g-gray-400" />
      {children}
    </span>
  );
}

function Bar({ className }: { className: string }) {
  return <span className={`block animate-pulse rounded bg-g-gray-200 ${className}`} />;
}

function SkeletonRow() {
  return (
    <div className={ROW}>
      {[0, 1, 2].map((i) => (
        <div key={i} className={`flex-col gap-4 px-4 pt-3 pb-4 ${i ? "hidden sm:flex" : "flex"}`}>
          <Bar className="h-6 w-2/5" />
          <div className="flex flex-col gap-2">
            <Bar className="h-5 w-3/5" />
            <Bar className="h-5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Row({ row, consumer, onUnlock }: { row: ResultRow; consumer: boolean; onUnlock?: () => void }) {
  const icons: FaName[] = consumer ? ["moneyBills", "home"] : ["industry", "moneyBills", "userGroup"];
  return (
    <div className={`${ROW} hover:bg-g-blue-50`}>
      <div className="flex min-w-0 flex-col gap-4 px-4 pt-3 pb-4">
        <div className="flex items-center gap-2">
          <span className="truncate text-base font-medium leading-6 text-g-gray-800">{row.name}</span>
          {row.badge === "verified" && <Fa name="badgeCheck" className="text-g-green-600" />}
          {row.badge === "warning" && <Fa name="sealExclamation" className="text-g-orange-600" />}
          {row.customer && (
            <span className="rounded-full bg-[#f2f9f7] px-2 py-0.5 text-xs font-medium leading-[18px] text-g-green-600">Customer</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Line icon="locationDot">{row.street ? `${row.street}, ${row.city}`.replace("***, ", "*** ") : row.city}</Line>
          <Line icon="phone">{row.phone}</Line>
        </div>
      </div>
      <div className={`flex min-w-0 flex-col gap-2 px-4 pb-4 sm:pb-0 ${consumer ? "sm:pt-11" : "sm:pt-4"}`}>
        {row.details.map((d, i) => (
          <Line key={icons[i]} icon={icons[i]}>{d}</Line>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-4 px-4 pb-4 sm:pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-base font-medium leading-6 text-g-gray-800">{row.contact}</span>
          <Fa name="caretDown" className="text-g-gray-400" />
        </div>
        <div className="flex flex-col gap-2">
          <Line icon="user">{row.role}</Line>
          <Line icon="at">
            {onUnlock ? (
              <button type="button" onClick={onUnlock} className="text-left text-g-blue-600 hover:underline">
                {row.email}
              </button>
            ) : (
              <span className={`truncate ${row.email.includes("@") ? "" : "text-g-blue-600"}`}>{row.email}</span>
            )}
          </Line>
        </div>
      </div>
    </div>
  );
}

export default function ResultsTable({
  dataset,
  total,
  loading,
  onUnlock,
}: {
  dataset: IntentDatabase;
  total: number;
  loading: boolean;
  /** Freemium: rows are masked and the email line opens pricing. */
  onUnlock?: () => void;
}) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const consumer = dataset === "consumer";
  const rows = resultRows(dataset, !!onUnlock);
  // Ten mock rows, started from a different one on each page.
  const shown = Array.from({ length: perPage }, (_, i) => rows[(i + (page - 1) * 3) % rows.length]);
  const heads = consumer ? ["Household Information", "Household Details", "Contacts"] : ["Business Information", "Business Details", "Contacts"];
  return (
    <div>
      <div className="overflow-hidden rounded-lg border border-g-gray-200">
        <div className={`${ROW} bg-g-gray-100`}>
          {heads.map((h, i) => (
            <div key={h} className={`h-9 items-center gap-2 px-4 text-sm font-medium leading-5 text-g-gray-600 ${i ? "hidden sm:flex" : "flex"}`}>
              {h}
              {!consumer && <Fa name="sort" className="text-g-gray-400" />}
            </div>
          ))}
        </div>
        <div className="-mb-px">
          {loading
            ? Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} />)
            : shown.map((r, i) => <Row key={`${page}-${i}`} row={r} consumer={consumer} onUnlock={onUnlock} />)}
        </div>
      </div>
      {!loading && (
        <TablePagination
          total={total}
          page={page}
          perPage={perPage}
          onPage={setPage}
          onPerPage={(n) => {
            setPerPage(n);
            setPage(1);
          }}
          className="flex-wrap pt-4"
        />
      )}
    </div>
  );
}
