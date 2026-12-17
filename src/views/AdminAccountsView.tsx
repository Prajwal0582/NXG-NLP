/**
 * Admin › Accounts — where Admin opens. From the live product screenshots the user shared (17 Dec):
 * search, "All Accounts / External / Internal" and "All / Active / Inactive" filters, sortable table, pagination.
 * Clicking a row opens that account (AdminView).
 */
import { useMemo, useState } from "react";
import { Dropdown, SearchField, SortIcon, StatusChip, TablePagination } from "../components/admin/AdminParts";
import { ADMIN_ACCOUNTS, type AdminAccount } from "../data/adminAccounts";

type SortKey = "name" | "email";

export default function AdminAccountsView({ onOpenAccount }: { onOpenAccount: (account: AdminAccount) => void }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All Accounts");
  const [status, setStatus] = useState("Active");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [perPage, setPerPage] = useState(30);
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ADMIN_ACCOUNTS.filter(
      (a) =>
        (!q || [a.name, a.email, a.thinkId].some((v) => v.toLowerCase().includes(q))) &&
        (type === "All Accounts" || (type === "Internal") === a.internal) &&
        (status === "All" || (status === "Active") === a.active),
    );
    return sort ? [...list].sort((a, b) => a[sort.key].localeCompare(b[sort.key]) * sort.dir) : list;
  }, [query, type, status, sort]);

  /** Any filter change goes back to page 1. */
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const toggleSort = (key: SortKey) => setSort((s) => ({ key, dir: s?.key === key && s.dir === 1 ? -1 : 1 }));
  const shown = rows.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="flex h-full flex-col gap-8 overflow-hidden bg-g-white px-10 pt-6 pb-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[20px] font-medium leading-[30px] text-g-gray-800">Accounts</h1>
        <button
          type="button"
          className="h-12 rounded-lg border border-g-blue-600 bg-g-blue-600 px-5 text-base font-medium leading-6 text-g-white shadow-[0px_1px_2px_0px_rgba(16,24,40,0.05)] hover:bg-g-blue-700"
        >
          New Account
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-8">
        <div className="flex gap-2">
          <SearchField value={query} onChange={reset(setQuery)} placeholder="Search Account Name or Account Number or Email" className="h-12 flex-1" />
          <Dropdown size="lg" label="Account type" value={type} options={["All Accounts", "External", "Internal"]} onChange={reset(setType)} className="w-[200px] xl:w-[256px]" />
          <Dropdown size="lg" label="Status" value={status} options={["All", "Active", "Inactive"]} onChange={reset(setStatus)} className="w-[200px] xl:w-[256px]" />
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-g-gray-200">
          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full table-fixed border-collapse text-left">
              <colgroup>
                <col className="w-[25%]" />
                <col className="w-[25%]" />
                <col className="w-[17%]" />
                <col className="w-[17%]" />
                <col />
              </colgroup>
              <thead className="sticky top-0 z-10">
                <tr className="h-10 bg-g-gray-100 text-sm font-medium leading-5 text-g-gray-600">
                  <HeadCell onSort={() => toggleSort("name")}>Account Name</HeadCell>
                  <HeadCell onSort={() => toggleSort("email")}>Email</HeadCell>
                  <HeadCell>Think Id</HeadCell>
                  <HeadCell>Phone</HeadCell>
                  <HeadCell>Status</HeadCell>
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr
                    key={a.thinkId}
                    tabIndex={0}
                    onClick={() => onOpenAccount(a)}
                    onKeyDown={(e) => e.key === "Enter" && onOpenAccount(a)}
                    className="cursor-pointer border-b border-g-gray-200 text-sm leading-5 tracking-[0.14px] text-g-gray-800 hover:bg-g-gray-50"
                  >
                    <td className="h-[52px] truncate px-4">{a.name}</td>
                    <td className="truncate px-4">{a.email}</td>
                    <td className="px-4">{a.thinkId}</td>
                    <td className="px-4">{a.phone}</td>
                    <td className="px-4">
                      <StatusChip size="lg" tone={a.active ? "green" : "gray"}>{a.active ? "Active" : "Inactive"}</StatusChip>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-g-gray-500">No accounts match your filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <TablePagination
            total={rows.length}
            page={page}
            perPage={perPage}
            onPage={setPage}
            onPerPage={reset(setPerPage)}
            className="border-t border-g-gray-200 px-20 py-4"
          />
        </div>
      </div>
    </div>
  );
}

/** Column header with the thin divider on its right edge. */
function HeadCell({ children, onSort }: { children: string; onSort?: () => void }) {
  return (
    <th className="relative px-4 font-medium after:absolute after:top-1/2 after:right-0 after:h-5 after:w-px after:-translate-y-1/2 after:bg-g-gray-300">
      {onSort ? (
        <button type="button" onClick={onSort} className="flex items-center gap-2 whitespace-nowrap">
          {children}
          <SortIcon />
        </button>
      ) : (
        children
      )}
    </th>
  );
}
