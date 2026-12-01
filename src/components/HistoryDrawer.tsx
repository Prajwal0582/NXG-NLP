interface HistoryItem {
  title: string;
  date: string;
  time: string;
  creator: string;
  prompt: string;
}

interface HistoryGroup {
  label: string;
  count: number;
  items: HistoryItem[];
}

const HISTORY_GROUPS: HistoryGroup[] = [
  {
    label: "Today",
    count: 3,
    items: [
      {
        title: "Dallas leads",
        date: "Apr 18, 2023",
        time: "10:00 AM",
        creator: "Frank S",
        prompt: "Find businesses in Dallas with more than 20 employees",
      },
      {
        title: "New York trails",
        date: "Apr 19, 2023",
        time: "11:30 AM",
        creator: "Sarah J",
        prompt: "Show New York businesses with verified contacts",
      },
      {
        title: "Los Angeles holds steady",
        date: "Apr 20, 2023",
        time: "1:15 PM",
        creator: "Alex R",
        prompt: "Find restaurants in Los Angeles with more than 50 employees",
      },
    ],
  },
  {
    label: "Yesterday",
    count: 1,
    items: [
      {
        title: "Dallas leads",
        date: "Apr 18, 2023",
        time: "10:00 AM",
        creator: "Frank S",
        prompt: "Find businesses in Dallas with more than 20 employees",
      },
    ],
  },
];

interface HistoryDrawerProps {
  isFreemium: boolean;
  onClose: () => void;
  onSelectHistory?: (prompt: string) => void;
  onUpgrade?: () => void;
}

export default function HistoryDrawer({ isFreemium, onClose, onSelectHistory, onUpgrade }: HistoryDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      <div className="flex-1 relative" />

      <div
        className="relative bg-g-gray-100 w-[38%] min-w-[420px] max-w-[560px] h-full flex flex-col shadow-2xl animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 shrink-0 bg-g-white border-b border-g-gray-200">
          <h2 className="text-xl font-semibold text-g-gray-800">Search history</h2>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm font-medium text-g-gray-700 border border-g-gray-300 rounded-lg bg-g-white hover:bg-g-gray-50 transition-colors"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pt-5 pb-6 flex flex-col gap-5">
          {HISTORY_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm font-medium text-g-gray-500">{group.label}</span>
                <span className="flex items-center justify-center size-5 rounded bg-g-gray-200 text-[11px] font-semibold text-g-gray-600">
                  {group.count}
                </span>
              </div>

              <div className="h-px bg-g-gray-200 mb-3" />

              <div className="flex flex-col gap-2">
                {group.items.map((item) => (
                  <button
                    key={`${group.label}-${item.title}-${item.time}`}
                    onClick={() => {
                      onClose();
                      onSelectHistory?.(item.prompt);
                    }}
                    className="w-full text-left bg-g-white border border-g-gray-200 rounded-lg px-4 py-3 hover:border-g-blue-200 hover:bg-g-blue-50/40 transition-colors"
                  >
                    <p className="text-[14px] font-semibold leading-5 text-g-gray-800">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[12px] font-normal leading-[18px] text-g-gray-600">
                      {item.date} · {item.time} · {item.creator}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Retention note (Figma 3.1 / 04, 4.1 / 04) */}
        <div className="shrink-0 px-3 pb-3">
          <div className="flex items-center gap-2 rounded-lg border border-g-gray-200 bg-white px-3.5 py-3">
            <svg viewBox="0 0 16 16" fill="none" className="size-3.5 shrink-0 text-g-gray-600" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
              <circle cx="8" cy="8" r="6.25" />
              <path d="M8 7.25v3.75" />
              <circle cx="8" cy="5" r="0.5" fill="currentColor" stroke="none" />
            </svg>
            <p className="text-[12px] font-normal leading-[18px] text-g-gray-800">
              {isFreemium ? (
                <>
                  Free accounts keep 7 days of search history.{" "}
                  <button type="button" onClick={onUpgrade} className="underline hover:text-g-blue-700">
                    Upgrade to get 12 months.
                  </button>
                </>
              ) : (
                "Your search history is kept for 12 months."
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
