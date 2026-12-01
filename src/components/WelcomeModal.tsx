interface WelcomeModalProps {
  /** Kept for callers; Figma uses the same copy for free and subscriber accounts (3.1 / 01, 4.1 / 01). */
  isSubscriber?: boolean;
  onGetStarted: () => void;
}

/** Font Awesome "bolt" (Regular) in Blue/600. */
function BoltIcon({ size = 16 }: { size?: 16 | 20 }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" width={size} height={size} aria-hidden>
      <path d="M9.2 1.5 3.5 9h4.1l-.8 5.5L12.5 7H8.4l.8-5.5Z" stroke="#008DC3" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}

function Feature({ title, desc, isNew = false }: { title: string; desc: string; isNew?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 shrink-0 items-center justify-center rounded-lg bg-g-blue-100 px-3 py-2">
        <BoltIcon />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
        <div className="flex items-center gap-2">
          <p className="text-[14px] font-medium leading-5 text-g-gray-800">{title}</p>
          {isNew && (
            <span className="rounded-2xl bg-g-blue-100 px-2 py-0.5 text-[12px] font-semibold leading-[18px] text-g-blue-700">New</span>
          )}
        </div>
        <p className="text-[12px] font-normal leading-[18px] text-g-gray-500">{desc}</p>
      </div>
    </div>
  );
}

/** Onboarding Option 2 · Welcome pop-up (Figma 02 Onboarding, 1417:14533). */
export default function WelcomeModal({ onGetStarted }: WelcomeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,41,57,0.6)]">
      <div className="w-[min(520px,calc(100vw-32px))] overflow-hidden rounded-xl bg-white shadow-[0px_8px_8px_-4px_rgba(15,23,41,0.03),0px_20px_24px_-4px_rgba(15,23,41,0.08)] animate-fade-in">
        <div className="h-2 bg-gradient-to-r from-[#8b5cf6] via-[#3b82f6] to-[#06b6d4]" />
        <div className="flex flex-col items-center gap-8 px-6 py-8 sm:px-10">
          <div className="flex w-full flex-col items-center gap-6">
            <span className="flex h-11 items-center justify-center rounded-[22px] bg-g-blue-100 px-3 py-2">
              <BoltIcon size={20} />
            </span>
            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="text-[20px] font-semibold leading-[30px] text-g-gray-800">Welcome to Salesgenie</h2>
              <p className="text-[14px] font-normal leading-5 text-g-gray-600">
                Find leads faster with the new Smart Search. Whether you sell to businesses or consumers, just describe who you
                want to reach, and we’ll build your list.
              </p>
            </div>
            <div className="flex w-full flex-col gap-4">
              <Feature title="Just ask" desc="Describe who you want to reach. Skip the filters." isNew />
              <Feature title="Instant insights" desc="See how many leads match, what they look like, and where to go next." />
              <Feature title="20 free prompts" desc="Plenty to build, test, and refine your first lists." />
            </div>
          </div>
          <button
            type="button"
            onClick={onGetStarted}
            className="w-full max-w-[352px] rounded-lg border border-g-blue-600 bg-g-blue-600 px-5 py-3.5 text-[18px] font-medium leading-7 text-white transition-colors hover:bg-g-blue-700"
          >
            Build your first list
          </button>
        </div>
      </div>
    </div>
  );
}
