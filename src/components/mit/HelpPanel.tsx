/**
 * Mock of the in-app help widget (the UserGuiding resource center that Salesgenie uses).
 * The real widget is set up in UserGuiding: launcher, position and modules may differ. Only the
 * "Explore services" item is part of the MIT proposal; it opens the same services drawer as Saved lists.
 * User-facing copy never says "UserGuiding" (meeting 18 Dec).
 */
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleQuestion } from "@fortawesome/free-regular-svg-icons";
import { faChevronRight, faHandshake } from "@fortawesome/free-solid-svg-icons";
import AdditionalServicesDrawer from "../AdditionalServicesDrawer";
import { CloseButton, IconTile, PhoneLink, SHADOW } from "./MitParts";

export default function HelpPanel() {
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      {/* Bottom right, above the prototype-only Scenarios button and clear of the Smart Search input. */}
      <div ref={ref} className="fixed right-4 bottom-[72px] z-[80] flex flex-col items-end gap-3 max-sm:right-3 max-sm:bottom-[120px]">
        {open && (
          <div
            role="dialog"
            aria-label="Help"
            className={`flex w-[360px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-xl border border-g-gray-200 bg-g-white animate-fade-in ${SHADOW}`}
          >
            <div className="flex items-center justify-between gap-4 border-b border-g-gray-200 px-4 py-3">
              <h2 className="text-base font-medium leading-6 text-g-gray-800">Help</h2>
              <CloseButton onClick={() => setOpen(false)} />
            </div>
            <div className="flex flex-col gap-2 p-4">
              <p className="text-xs font-medium leading-[18px] text-g-gray-500">Services</p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setDrawer(true);
                }}
                className="flex items-center gap-3 rounded-lg border border-g-gray-200 p-3 text-left transition-colors hover:border-g-blue-600"
              >
                <IconTile icon={faHandshake} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium leading-5 text-g-gray-800">Explore services</span>
                  <span className="text-xs leading-[18px] text-g-gray-600">
                    Managed campaigns, digital advertising, lookalike audiences, and search marketing.
                  </span>
                </span>
                <FontAwesomeIcon icon={faChevronRight} className="text-xs text-g-gray-400" />
              </button>
            </div>
            <p className="border-t border-g-gray-200 px-4 py-3 text-xs leading-[18px] text-g-gray-600">
              Not sure where to start? Call <PhoneLink />.
            </p>
          </div>
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex h-11 items-center gap-2 rounded-full bg-g-blue-600 px-4 text-sm font-medium leading-5 text-g-white shadow-[0px_12px_16px_-4px_rgba(16,24,40,0.18),0px_4px_6px_-2px_rgba(16,24,40,0.08)] hover:bg-g-blue-700"
        >
          <FontAwesomeIcon icon={faCircleQuestion} className="text-base" />
          Help
        </button>
      </div>
      {drawer && <AdditionalServicesDrawer source="help_panel" onClose={() => setDrawer(false)} />}
    </>
  );
}
