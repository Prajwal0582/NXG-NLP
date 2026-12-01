import aiIcon24 from "../assets/icon-ai-24.svg";

interface CreditMilestoneModalProps {
  freePromptsTotal: number;
  /** Available credits shown in the body copy (Figma: "You have 30 credits left."). */
  credits?: number;
  onContinue: () => void;
  onViewBalance?: () => void;
  /** Backdrop click (credit confirm before a prompt is charged). */
  onDismiss?: () => void;
}

/** "Free prompts used → credits" modal (Figma 4.2 / 03 and 4.3 / 02 credit confirm). */
export default function CreditMilestoneModal({ freePromptsTotal, credits = 30, onContinue, onDismiss }: CreditMilestoneModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,41,57,0.6)]" onClick={onDismiss}>
      <div
        className="w-[min(520px,calc(100vw-32px))] overflow-hidden rounded-xl bg-white shadow-[0px_8px_8px_-4px_rgba(15,23,41,0.03),0px_20px_24px_-4px_rgba(15,23,41,0.08)] animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-2 bg-gradient-to-r from-[#8b5cf6] via-[#3b82f6] to-[#06b6d4]" />
        <div className="flex flex-col items-center gap-8 px-6 py-8 sm:px-10">
          <div className="flex w-full flex-col items-center gap-6 text-center">
            <span className="flex size-11 items-center justify-center rounded-[22px] bg-g-blue-100">
              <img src={aiIcon24} alt="" width={24} height={24} className="size-6" />
            </span>
            <h2 className="text-[20px] font-semibold leading-[30px] text-g-gray-800">
              You&apos;ve used all {freePromptsTotal} free prompts.
            </h2>
            <p className="text-[16px] font-normal leading-6 tracking-[0.16px] text-g-gray-600">
              From now on, each Smart Search prompt costs 2 credits. You have {credits} credits left.
            </p>
          </div>
          <div className="flex w-full items-center justify-between rounded-lg border border-g-blue-100 bg-g-blue-50 p-4 font-medium text-g-gray-800">
            <span className="text-[12px] uppercase leading-[18px] tracking-[0.36px]">From here on charged by:</span>
            <span className="text-[16px] leading-6">2 credits/prompt.</span>
          </div>
          <button
            type="button"
            onClick={onContinue}
            className="w-full max-w-[352px] rounded-lg border border-g-blue-600 bg-g-blue-600 px-5 py-3.5 text-[18px] font-medium leading-7 text-white transition-colors hover:bg-g-blue-700"
          >
            Continue with credits
          </button>
        </div>
      </div>
    </div>
  );
}
