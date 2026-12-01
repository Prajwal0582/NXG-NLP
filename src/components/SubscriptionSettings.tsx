import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faGem } from "@fortawesome/free-solid-svg-icons";
import customizePlan from "../assets/settings/customize-plan.png";
import solidShapes from "../assets/settings/free-solid-shapes.svg";
import dottedLines from "../assets/settings/free-dotted-lines.svg";
import invertedLines from "../assets/settings/free-inverted-lines.svg";
import solidLines from "../assets/settings/free-solid-lines.svg";

const CARD_SHADOW =
  "0px 0px 0.5px rgba(71,84,103,0.04), 0px 1px 0.5px rgba(71,84,103,0.03), 0px 3px 1px rgba(71,84,103,0.02), 0px 5px 1px rgba(71,84,103,0.01)";

const CUSTOM_ITEMS = [
  "Contact information",
  "Performance tracking",
  "Mobile app",
  "Exports",
  "Customer profile analysis",
  "Email addresses",
  "Email marketing",
  "Direct mail marketing",
  "Membership discounts",
];

/** illustration_business_data_blue — four layers as in Figma. */
function FreeAccountIllustration() {
  return (
    <div className="relative h-[63px] w-[66px] shrink-0 overflow-hidden" aria-hidden>
      <img src={solidShapes} alt="" className="absolute" style={{ inset: "27.54% 24% 25.05% 15.75%" }} />
      <img src={dottedLines} alt="" className="absolute" style={{ inset: "0.55% 27.01% 1.97% 0.53%" }} />
      <img src={invertedLines} alt="" className="absolute" style={{ inset: "60.84% 61.07% 23.79% 27.26%" }} />
      <img src={solidLines} alt="" className="absolute" style={{ inset: "8.89% 0.53% 0.55% 4.84%" }} />
    </div>
  );
}

function SecondaryButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-sm font-medium leading-5 text-[#475467] hover:bg-[#F9FAFB]"
    >
      {children}
    </button>
  );
}

/** Settings › Subscription — free account (Figma "Pricing - Delivery 2", S6 / 01). */
export default function SubscriptionSettings({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="flex max-w-[968px] flex-col gap-8">
      <h2 className="text-lg font-medium leading-7 text-[#1D2939]">Subscription</h2>

      <section className="flex flex-col gap-4">
        <h3 className="text-base font-semibold leading-6 text-[#1D2939]">Your plan</h3>
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#EAECF0] bg-white p-4 sm:flex-nowrap sm:gap-6" style={{ boxShadow: CARD_SHADOW }}>
          <FreeAccountIllustration />
          <p className="flex-1 text-base font-semibold leading-6 text-[#1D2939]">Free account</p>
          <button
            type="button"
            onClick={onUpgrade}
            className="shrink-0 rounded-md border border-[#008DC3] bg-[#008DC3] px-3 py-1.5 text-sm font-medium leading-5 text-white hover:bg-[#00729F]"
          >
            Upgrade account
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <h3 className="text-base font-semibold leading-6 text-[#1D2939]">Additional features</h3>
          <span className="flex items-center gap-1 rounded bg-[#764FD9] px-2 py-0.5 text-xs font-medium text-[#F2F9F7]">
            <FontAwesomeIcon icon={faGem} className="text-[12px] text-[#F8F7FF]" aria-hidden />
            Add-on
          </span>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-lg border border-[#EAECF0] px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex flex-1 flex-col gap-1">
            <p className="text-sm font-medium leading-5 text-[#1D2939]">Buyer Intent</p>
            <p className="text-xs leading-[18px] text-[#667085]">
              Leverage the Buyer Intent add-on to discover which businesses are looking for solutions like yours. Enhance your
              prospecting and marketing strategies with this powerful tool.
            </p>
          </div>
          <SecondaryButton onClick={onUpgrade}>Upgrade account</SecondaryButton>
        </div>
        <div className="flex flex-col items-start gap-3 rounded-lg border border-[#EAECF0] bg-white p-4 sm:flex-row sm:gap-4">
          <div className="flex flex-1 flex-col gap-1">
            <p className="text-sm font-medium leading-5 text-[#1D2939]">Purchase Signals</p>
            <p className="text-xs leading-[18px] text-[#667085]">
              Leverage Purchase Signals to reach households showing real buying behavior, sharpen your targeting, and boost sales
              outcomes in Salesgenie.
            </p>
          </div>
          <SecondaryButton onClick={onUpgrade}>Upgrade account</SecondaryButton>
        </div>

        <div className="flex items-center gap-6 rounded-lg border border-[#EAECF0] bg-white p-4" style={{ boxShadow: CARD_SHADOW }}>
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium leading-5 text-[#1D2939]">Customizing your plan?</p>
              <p className="text-xs leading-[18px] text-[#475467]">
                Contact sales rep. @ <span className="text-[#008DC3]">866.872.6917</span> to get these services added to your plan
              </p>
            </div>
            <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2 sm:pr-4 lg:grid-cols-3">
              {CUSTOM_ITEMS.map((item) => (
                <li key={item} className="flex h-[34px] items-center gap-2 text-sm leading-5 text-[#475467]">
                  <FontAwesomeIcon icon={faCheck} className="text-[14px] text-[#98A2B3]" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <img src={customizePlan} alt="" aria-hidden width={125} height={115} className="hidden h-[115px] w-[125px] shrink-0 object-cover sm:block" />
        </div>

        <p className="text-xs leading-[18px] text-[#475467]">
          For any assistance or additional details, contact us: <span className="text-[#00A0DC]">jeannie.house@data-axle.com</span>
        </p>
      </section>
    </div>
  );
}
