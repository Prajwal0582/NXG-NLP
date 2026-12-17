import { useEffect, useId, useRef } from "react";

interface PostSaveActionPlaceholderModalProps {
  title: string;
  listName: string;
  destination: string;
  onClose: () => void;
}

/** Lightweight confirmation when a campaign route is not fully implemented in the prototype. */
export default function PostSaveActionPlaceholderModal({
  title,
  listName,
  destination,
  onClose,
}: PostSaveActionPlaceholderModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-[rgba(29,41,57,0.6)] p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg animate-fade-in focus:outline-none"
      >
        <h2 id={titleId} className="text-lg font-semibold text-[#1D2939]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-5 text-[#667085]">
          You’re ready to continue with “{listName}”. In product this opens {destination} with this list preselected as the
          audience.
        </p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#008DC3] bg-[#008DC3] px-4 text-sm font-medium text-white hover:bg-[#00729F]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
