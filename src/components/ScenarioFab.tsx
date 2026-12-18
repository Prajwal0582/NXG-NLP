import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLayerGroup, faMagnifyingGlass, faRotateLeft, faXmark } from "@fortawesome/free-solid-svg-icons";
import { SCENARIO_GROUPS, type ScenarioJumpId } from "../data/prototypeScenarios";
import { PRESETS, useMcpAwareness } from "../data/mcpAwareness";
import { SHARE_GROUP, SHARE_VIEW } from "../data/shareView";

export interface DesignOption {
  id: string;
  label: string;
  value: string;
  choices: { value: string; label: string }[];
  onChange: (value: string) => void;
}

interface ScenarioFabProps {
  /** Highlights the scenario that was opened last. */
  current: ScenarioJumpId | null;
  onJump: (id: ScenarioJumpId) => void;
  designOptions: DesignOption[];
}

/**
 * Prototype-only control (not product UI). Lists every Figma scenario so a reviewer can
 * jump straight to it inside the product, plus the open design options and MCP awareness.
 */
export default function ScenarioFab({ current, onJump, designOptions }: ScenarioFabProps) {
  // A share link opens with the panel showing, so the reviewer sees what they can open.
  const [open, setOpen] = useState(SHARE_VIEW !== null);
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const mcp = useMcpAwareness();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const only = SHARE_VIEW ? SHARE_GROUP[SHARE_VIEW] : null;
    const all = only ? SCENARIO_GROUPS.filter((g) => g.title === only) : SCENARIO_GROUPS;
    if (!q) return all;
    return all.map((g) => ({
      ...g,
      items: g.items.filter((i) => `${i.code} ${i.label} ${i.hint} ${g.title}`.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  function jump(id: ScenarioJumpId) {
    // Stays open so reviewers can step through scenarios. On a phone it covers the screen, so it closes.
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
    onJump(id);
  }

  return (
    <div ref={panelRef} className="fixed bottom-4 right-4 z-[95] flex flex-col items-end gap-3 max-sm:bottom-auto max-sm:top-[45%] max-sm:right-2">
      {open && (
        <div
          role="dialog"
          aria-label="Prototype scenarios"
          className="flex max-h-[min(720px,calc(100vh-96px))] w-[380px] flex-col max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-[72px] max-sm:w-auto max-sm:max-h-[calc(100vh-96px)] overflow-hidden rounded-xl border border-g-gray-200 bg-white shadow-[0px_20px_24px_-4px_rgba(16,24,40,0.08),0px_8px_8px_-4px_rgba(16,24,40,0.03)] animate-fade-in"
        >
          <div className="flex items-start gap-3 border-b border-g-gray-200 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-5 text-g-gray-800">Prototype scenarios</p>
              <p className="text-xs leading-[18px] text-g-gray-500">Jump to any flow. Not part of the product.</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="flex size-7 items-center justify-center rounded-md text-g-gray-500 hover:bg-g-gray-100"
            >
              <FontAwesomeIcon icon={faXmark} className="text-sm" />
            </button>
          </div>

          <div className="flex items-center gap-2 border-b border-g-gray-200 px-4 py-2.5">
            <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-g-gray-300 px-2.5 focus-within:border-g-blue-600">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="text-[11px] text-g-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search scenarios"
                className="min-w-0 flex-1 bg-transparent text-xs text-g-gray-800 placeholder:text-g-gray-400 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => jump("reset")}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-g-gray-300 px-2.5 text-xs font-medium text-g-gray-700 hover:bg-g-gray-50"
            >
              <FontAwesomeIcon icon={faRotateLeft} className="text-[11px]" />
              Start over
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto py-1">
            {groups.map((g) => (
              <div key={g.title} className="px-2 py-1.5">
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase leading-4 tracking-[0.04em] text-g-gray-500">{g.title}</p>
                {g.items.map((item) => {
                  const active = current === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.ready}
                      onClick={() => jump(item.id)}
                      className={`flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors ${
                        active ? "bg-g-blue-50" : item.ready ? "hover:bg-g-gray-50" : "cursor-default"
                      }`}
                    >
                      <span
                        className={`mt-px w-9 shrink-0 rounded px-1 py-px text-center text-[11px] font-semibold leading-4 ${
                          item.ready ? "bg-g-gray-100 text-g-gray-700" : "bg-g-gray-50 text-g-gray-400"
                        }`}
                      >
                        {item.code}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-[13px] font-medium leading-[18px] ${item.ready ? "text-g-gray-800" : "text-g-gray-400"}`}>
                          {item.label}
                        </span>
                        <span className={`block text-[11px] leading-4 ${item.ready ? "text-g-gray-500" : "text-g-gray-400"}`}>{item.hint}</span>
                      </span>
                      {!item.ready && (
                        <span className="mt-px shrink-0 rounded-full bg-g-gray-100 px-1.5 py-px text-[10px] font-medium leading-4 text-g-gray-500">
                          Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
            {groups.length === 0 && <p className="px-4 py-6 text-center text-xs text-g-gray-500">No scenarios match “{query}”.</p>}

            {!query && !SHARE_VIEW && (
              <div className="mx-4 mb-3 mt-1 flex flex-col gap-2.5 border-t border-g-gray-200 pt-3">
                <p className="text-[11px] font-semibold uppercase leading-4 tracking-[0.04em] text-g-gray-500">Prototype options</p>
                {designOptions.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-3">
                    <span className="text-xs text-g-gray-700">{o.label}</span>
                    <div className="flex rounded-md border border-g-gray-300 p-0.5">
                      {o.choices.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => o.onChange(c.value)}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                            o.value === c.value ? "bg-g-gray-800 text-white" : "text-g-gray-600 hover:bg-g-gray-50"
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-g-gray-700">MCP awareness</span>
                  <select
                    value={mcp.preset}
                    onChange={(e) => mcp.setPreset(e.target.value as typeof mcp.preset)}
                    className="h-7 max-w-[190px] rounded-md border border-g-gray-300 bg-white px-1.5 text-[11px] text-g-gray-700 focus:border-g-blue-600 focus:outline-none"
                  >
                    {PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                {mcp.preset !== "off" && (
                  <p className="text-[11px] leading-4 text-g-gray-500">
                    {PRESETS.find((p) => p.id === mcp.preset)?.hint}{" "}
                    <button type="button" onClick={mcp.reset} className="font-medium text-g-blue-700 hover:underline">
                      Show again
                    </button>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Scenarios"
        title="Prototype scenarios"
        className="group flex size-11 max-sm:size-9 max-sm:opacity-90 items-center justify-center rounded-full bg-g-gray-800 text-white shadow-[0px_12px_16px_-4px_rgba(16,24,40,0.18),0px_4px_6px_-2px_rgba(16,24,40,0.08)] transition-colors hover:bg-g-gray-700"
      >
        <FontAwesomeIcon icon={open ? faXmark : faLayerGroup} className="text-base" />
      </button>
    </div>
  );
}
