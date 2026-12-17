import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { BillingPeriod, PlanId } from "../data/pricingPlans";
import { PLANS } from "../data/pricingPlans";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo, faGift } from "@fortawesome/free-solid-svg-icons";

/**
 * Checkout — dynamic payment plan (Option B, chosen Nov 24; Figma "Pricing - Delivery 2", section 11).
 * Billing + credits in one card; both billing prices include the credits chosen on the slider.
 */

interface SubscriptionCheckoutViewProps {
  planId: Exclude<PlanId, "buy-list">;
  billing: BillingPeriod;
  onBack: () => void;
  onComplete: (result: { billing: BillingPeriod; monthlyCredits: number }) => void;
  /** S5 · 05: reloading after a plan switch — skeleton prices and summary, Place order disabled. */
  loading?: boolean;
  /** Payment plan box treatment of the upfront benefit (Figma section 14): A banner · C ticket footer (default) · D best value. */
  paymentOption?: "a" | "c" | "d";
  /** Preselect Additional features checkboxes (Buyer Intent / Purchase Signals cross-sell). */
  initialAddons?: { buyerIntent?: boolean; purchaseSignals?: boolean };
}

const BONUS_TOOLTIP = "One-time bonus when you pay upfront for 12 months. Not added when your plan renews monthly.";

/** Small ⓘ with a hover / focus tooltip. Rendered as a span so it can sit inside the card buttons. */
function InfoTip({ text, light = false }: { text: string; light?: boolean }) {
  return (
    <span
      tabIndex={0}
      aria-label={text}
      onClick={(e) => e.stopPropagation()}
      className={`group relative inline-flex cursor-help focus:outline-none ${light ? "text-white/90" : "text-[#98A2B3]"}`}
    >
      <FontAwesomeIcon icon={faCircleInfo} className="text-[13px]" aria-hidden />
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+8px)] right-[-10px] z-20 hidden w-60 rounded-lg bg-[#101828] px-3 py-2 text-left text-xs font-normal leading-[18px] text-white shadow-lg group-hover:block group-focus:block"
      >
        {text}
      </span>
    </span>
  );
}
function BonusInfo({ light = false }: { light?: boolean }) {
  return <InfoTip text={BONUS_TOOLTIP} light={light} />;
}

function Sk({ w, h = 16, className = "" }: { w: number | string; h?: number; className?: string }) {
  return <span className={`block animate-pulse rounded-md bg-[#EAECF0] ${className}`} style={{ width: w, height: h }} />;
}

const PLAN_META = {
  basic: { seats: 1, includedCredits: 0, monthly: 99, annualList: 1188, annualPay: 990 },
  pro: { seats: 1, includedCredits: 500, monthly: 149, annualList: 1788, annualPay: 1490 },
  team: { seats: 5, includedCredits: 500, monthly: 299, annualList: 3588, annualPay: 2990 },
} as const;

/** Extra credits beyond plan inclusion — same $0.15/credit rate as the pricing page. */
const CREDIT_RATE_MONTHLY = 0.15;
/** Annual bonus credits on Pro / Team annual only (Surbhi, Dec 1). Not counted toward the 60,000/yr limit. */
const ANNUAL_BONUS = 1000;
/** Self-serve credit cap: 5,000/mo (60,000/yr). One step past it = "Contact sales" (Surbhi, Nov 18). */
const CREDIT_MAX = 5000;
/**
 * Credits move in fixed packs: 500/mo on monthly, 6,000/yr on annual (the same 500/mo).
 * State is kept as monthly-equivalent credits; annual shows ×12.
 */
const CREDIT_STEP = 500;
const ADDON_MONTHLY = 50;
const SALES_PHONE = "877.708.3844";
const SALES_EMAIL = "genie@data-axle.com";

function formatMoney(amount: number, opts?: { cents?: boolean }) {
  const withCents = opts?.cents !== false;
  const fixed = withCents ? amount.toFixed(2) : String(Math.round(amount));
  const [whole, frac] = fixed.split(".");
  const grouped = Number(whole).toLocaleString("en-US");
  return withCents ? `$${grouped}.${frac}` : `$${grouped}`;
}

function formatRenewDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function addOneYear(from: Date) {
  const d = new Date(from);
  d.setFullYear(d.getFullYear() + 1);
  return d;
}

function CheckBox({
  checked,
  onChange,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative size-4 shrink-0 rounded border transition-colors ${
        checked
          ? "border-[#008DC3] bg-[#E5F3FC]"
          : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]"
      }`}
    >
      {checked ? (
        <svg viewBox="0 0 12 12" className="absolute inset-0 m-auto size-2.5 text-[#008DC3]" aria-hidden>
          <path d="M2.5 6l2.5 2.5 4.5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </button>
  );
}

function AddonChip() {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium leading-[18px] text-[#F8F7FF] bg-[#764FD9]">
      <svg viewBox="0 0 12 12" className="size-3" fill="none" aria-hidden>
        <path d="M3.5 2h5L10.5 4.5 6 10.5 1.5 4.5 3.5 2z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M1.5 4.5h9" stroke="currentColor" strokeWidth="1.1" />
      </svg>
      Add-on
    </span>
  );
}

function MoneyParts({ amount, size = "md" }: { amount: number; size?: "md" | "lg" | "xl" }) {
  const [whole, frac] = amount.toFixed(2).split(".");
  const grouped = Number(whole).toLocaleString("en-US");
  if (size === "xl") {
    return (
      <span className="whitespace-nowrap text-[#1D2939]">
        <span className="text-2xl font-semibold leading-8">${grouped}</span>
        <span className="text-xs font-medium leading-[18px]">.{frac}</span>
      </span>
    );
  }
  if (size === "lg") {
    return (
      <span className="whitespace-nowrap text-[#1D2939]">
        <span className="text-lg font-semibold leading-7">${grouped}</span>
        <span className="text-xs font-semibold leading-[18px]">.{frac}</span>
      </span>
    );
  }
  return (
    <span className="whitespace-nowrap text-[#1D2939]">
      <span className="text-base font-medium leading-6">${grouped}</span>
      <span className="text-xs font-medium leading-[18px]">.{frac}</span>
    </span>
  );
}

/** Order-summary price: struck-through list price beside what you pay (as on the plan cards). */
function PriceWithList({ list, pay }: { list?: number; pay: number }) {
  return (
    <span className="flex items-baseline gap-2 whitespace-nowrap">
      {list !== undefined && list > pay && (
        <span className="text-sm font-medium leading-5 text-[#98A2B3] line-through">{formatMoney(list)}</span>
      )}
      <span className="text-base font-medium leading-6 text-[#1D2939]">{formatMoney(pay)}</span>
    </span>
  );
}

export default function SubscriptionCheckoutView({
  planId,
  billing: initialBilling,
  onBack,
  onComplete,
  loading = false,
  paymentOption = "a",
  initialAddons,
}: SubscriptionCheckoutViewProps) {
  const plan = PLANS.find((p) => p.id === planId)!;
  const meta = PLAN_META[planId];
  const [billing, setBilling] = useState<BillingPeriod>(initialBilling);
  // Start at what the plan includes (Basic: 0) — extra credits are opt-in.
  const [credits, setCredits] = useState<number>(meta.includedCredits);
  // Plan switched from the pricing drawer (S5): credits restart at the new plan's inclusion; add-ons are kept.
  useEffect(() => {
    setCredits(meta.includedCredits);
    setBilling(initialBilling);
  }, [planId]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Pro / Team (plans that include credits) get the bonus on annual billing. */
  const hasBonus = ANNUAL_BONUS > 0 && meta.includedCredits > 0;
  const [buyerIntent, setBuyerIntent] = useState(Boolean(initialAddons?.buyerIntent));
  const [purchaseSignals, setPurchaseSignals] = useState(Boolean(initialAddons?.purchaseSignals));
  useEffect(() => {
    setBuyerIntent(Boolean(initialAddons?.buyerIntent));
    setPurchaseSignals(Boolean(initialAddons?.purchaseSignals));
  }, [initialAddons?.buyerIntent, initialAddons?.purchaseSignals]);
  const [termsAgreed, setTermsAgreed] = useState(true);
  const [billingMatch, setBillingMatch] = useState(true);

  const renewDate = useMemo(() => formatRenewDate(addOneYear(new Date())), []);


  /** Slider/value box show credits per billing period: monthly → /mo, annual → /yr (×12). */
  const unit = billing === "annual" ? 12 : 1;
  const periodSuffix = billing === "annual" ? "/yr" : "/mo";
  const sliderMin = meta.includedCredits; // can't go below what the plan includes
  const sliderMax = CREDIT_MAX + CREDIT_STEP; // last notch = "5,000+" → contact sales
  const overCap = credits > CREDIT_MAX;
  const capLabel = `${(CREDIT_MAX * unit).toLocaleString()} credits${periodSuffix}`;
  const creditsLabel = overCap ? `${(CREDIT_MAX * unit).toLocaleString()}+` : (credits * unit).toLocaleString();

  const extraCredits = overCap ? 0 : Math.max(0, credits - meta.includedCredits);
  /** Extra credits per month; annual = 12 months' value, only 10 billed (same deal as the plan). */
  const creditMonthly = extraCredits * CREDIT_RATE_MONTHLY;
  const creditAnnualList = creditMonthly * 12;
  const creditAnnualPay = creditMonthly * 10;

  const addonCount = (buyerIntent ? 1 : 0) + (purchaseSignals ? 1 : 0);
  const addonMonthly = addonCount * ADDON_MONTHLY;
  const addonAnnual = addonMonthly * 10;

  const annual = billing === "annual";
  const planList = annual ? meta.annualList : meta.monthly;
  const planPay = annual ? meta.annualPay : meta.monthly;
  const creditList = annual ? creditAnnualList : creditMonthly;
  const creditPay = annual ? creditAnnualPay : creditMonthly;
  const addonCharge = annual ? addonAnnual : addonMonthly;
  /** Savings are already taken off each line (struck-through list price → price you pay). */
  const savings = annual ? planList - planPay + (creditList - creditPay) : 0;

  const selectedSubtotal = planPay + creditPay + addonCharge;
  const payable = selectedSubtotal;

  /** Billing-card prices include the chosen credits (both periods, same credit level). */
  const dyn = true;
  const hasCredits = meta.includedCredits > 0;
  const monthlyCardPrice = meta.monthly + (dyn ? creditMonthly : 0);
  const annualCardList = meta.annualList + (dyn ? creditAnnualList : 0);
  const annualCardPay = meta.annualPay + (dyn ? creditAnnualPay : 0);

  /** Upfront benefit shown on the annual card (bonus only on Pro / Team, hidden past the self-serve cap). */
  const showBonus = hasBonus && !overCap;
  const twoMonthsSaving = annualCardList - annualCardPay;
  /** Option D: one total — 2 months free + the bonus valued at the $0.15/credit rate (needs product confirmation). */
  const bonusValue = showBonus ? ANNUAL_BONUS * CREDIT_RATE_MONTHLY : 0;
  const totalSaving = twoMonthsSaving + bonusValue;
  const cardBase = "flex flex-1 flex-col items-center justify-center rounded-lg border text-center transition-colors";
  const cardState = (on: boolean) => (on ? "border-[#00729F] bg-[#F1F9FD]" : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]");

  const monthlyCard = (
    <button
      type="button"
      onClick={() => setBilling("monthly")}
      className={`${cardBase} min-h-[108px] p-4 ${cardState(billing === "monthly" && !loading)}`}
    >
      {loading ? (
        <Sk w={150} h={32} className="my-1.5" />
      ) : (
        <p className="flex w-full items-start justify-center tracking-tight text-[#1D2939]">
          <span className="text-[23px] font-semibold leading-[44px]">$</span>
          <span className="text-[36px] font-semibold leading-[44px] tabular-nums">{monthlyCardPrice.toLocaleString("en-US")}</span>
          <span className="pt-2 text-lg font-medium leading-7">.00</span>
          <span className="pt-2.5 text-base font-semibold leading-6">/mo</span>
        </p>
      )}
      <p className="mt-2 w-full text-sm font-medium leading-5 text-[#475467]">Pay monthly • Annual contract</p>
    </button>
  );

  const annualPrices = loading ? (
    <div className="flex h-11 items-center justify-center gap-5">
      <Sk w={48} h={16} />
      <Sk w={130} h={32} />
    </div>
  ) : (
    <div className="flex w-full flex-wrap items-center justify-center gap-3">
      <div className="flex flex-col items-center">
        {/* Always on the annual card, selected or not. Same saving and green tag as the Pricing page. */}
        <span className="flex h-5 items-center whitespace-nowrap rounded-md bg-[#0D7867] px-1.5 text-xs font-semibold leading-[18px] text-white">
          Save 17%
        </span>
        <p className="flex items-baseline tracking-tight text-[#1D2939] line-through decoration-solid">
          <span className="text-[12px] font-semibold leading-6">$</span>
          <span className="text-base font-medium leading-6 tabular-nums">{annualCardList.toLocaleString("en-US")}</span>
        </p>
      </div>
      <p className="flex items-start tracking-tight text-[#1D2939]">
        <span className="text-[23px] font-semibold leading-[44px]">$</span>
        <span className="text-[36px] font-semibold leading-[44px] tabular-nums">{annualCardPay.toLocaleString("en-US")}</span>
        <span className="pt-2.5 text-base font-medium leading-6">.00</span>
      </p>
    </div>
  );
  const upfrontChip = (
    <div className="mt-2 inline-flex h-6 items-center rounded bg-[#F2F9F7] px-2">
      <p className="text-xs font-medium leading-[18px] text-[#0D7867]">Upfront payment for 10 months</p>
    </div>
  );
  const annualOn = billing === "annual";

  let annualCard: ReactNode;
  if (paymentOption === "a") {
    // A · Banner on top (migration-card pattern). The card tucks 8px over the banner so its rounded
    // top corners curve with the blue showing behind (Figma "Checkout / Payment option" A Banner).
    annualCard = (
      <div className="@container flex flex-1 flex-col">
        <div
          className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-t-lg border border-b-0 bg-[#00A0DC] px-2 pb-4 pt-2 text-[11px] font-semibold leading-[18px] text-white transition-colors @[290px]:gap-2 @[290px]:px-3 @[290px]:text-xs ${
            annualOn && !loading ? "border-[#00729F]" : "border-[#00A0DC]"
          }`}
        >
          <FontAwesomeIcon icon={faGift} className="text-[13px]" aria-hidden />
          {loading ? (
            <span className="my-1 block h-2.5 w-[150px] animate-pulse rounded bg-white/40" />
          ) : (
            <>
              <span>{showBonus ? `2 months free + ${ANNUAL_BONUS.toLocaleString()} bonus credits` : "2 months free"}</span>
              {showBonus && <BonusInfo light />}
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setBilling("annual")}
          className={`${cardBase} relative z-[1] -mt-2 flex-1 p-4 ${
            annualOn && !loading ? "border-[#00729F] bg-[#F1F9FD]" : "border-[#D0D5DD] bg-white hover:border-[#98A2B3]"
          }`}
        >
          {annualPrices}
          <div className="mt-2 inline-flex h-6 items-center rounded bg-[#F1F9FD] px-2">
            <p className="text-xs font-medium leading-[18px] text-[#008DC3]">Upfront payment for 10 months</p>
          </div>
        </button>
      </div>
    );
  } else if (paymentOption === "d") {
    // D · Best value tag + one total saving.
    annualCard = (
      <button
        type="button"
        onClick={() => setBilling("annual")}
        className={`${cardBase} relative min-h-[108px] p-4 ${cardState(annualOn)}`}
      >
        <span className="absolute -top-3 left-3 rounded bg-[#00729F] px-2 py-0.5 text-[11px] font-semibold uppercase leading-4 tracking-[0.04em] text-white">
          Best value
        </span>
        {annualPrices}
        {!loading && (
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#0D7867] px-2.5 py-1 text-sm font-semibold leading-5 text-white">
            You save {formatMoney(totalSaving, { cents: false })}
            {showBonus && (
              <InfoTip
                light
                text={`${formatMoney(twoMonthsSaving, { cents: false })} · 2 months free. ${formatMoney(bonusValue, { cents: false })} · ${ANNUAL_BONUS.toLocaleString()} bonus credits at $0.15 per credit. ${BONUS_TOOLTIP}`}
              />
            )}
          </span>
        )}
        <p className="mt-2 text-xs leading-[18px] text-[#667085]">
          Upfront payment for 10 months{showBonus ? ` · incl. ${ANNUAL_BONUS.toLocaleString()} bonus credits` : ""}
        </p>
      </button>
    );
  } else {
    // C · Ticket footer holding the bonus (chosen direction).
    annualCard = (
      <button
        type="button"
        onClick={() => setBilling("annual")}
        className={`flex flex-1 flex-col overflow-hidden rounded-lg border text-center transition-colors ${
          annualOn ? "border-[#00729F]" : "border-[#D0D5DD] hover:border-[#98A2B3]"
        }`}
      >
        <span className={`flex w-full flex-1 flex-col items-center justify-center p-4 ${annualOn ? "bg-[#F1F9FD]" : "bg-white"}`}>
          {annualPrices}
          {upfrontChip}
        </span>
        {showBonus && (
          <>
            <span className={`block w-full px-3 ${annualOn ? "bg-[#F1F9FD]" : "bg-white"}`} aria-hidden>
              <span className="block border-t-[1.5px] border-dashed border-[#ABEFC6]" />
            </span>
            <span className="flex w-full items-center gap-2.5 bg-[#F2F9F7] px-3.5 py-2.5 text-left">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[#ABEFC6] bg-white text-[#0D7867]">
                <FontAwesomeIcon icon={faGift} className="text-[13px]" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-5 text-[#0D7867]">{ANNUAL_BONUS.toLocaleString()} bonus credits</span>
                <span className="block text-xs leading-4 text-[#475467]">One-time, with upfront payment</span>
              </span>
              <BonusInfo />
            </span>
          </>
        )}
      </button>
    );
  }

  const billingCards = (
    <>
      <div className={`flex flex-col gap-2 sm:grid sm:grid-cols-2 sm:items-stretch ${paymentOption === "d" ? "pt-2" : ""}`}>
        {monthlyCard}
        {annualCard}
      </div>
      <p className="mt-4 text-sm font-normal leading-5 text-[#475467]">
        Membership renews <span className="font-medium text-[#1D2939]">{renewDate}</span>
      </p>
    </>
  );

  /** Credits slider — fixed packs; the value box is read-only (reflects the slider). */
  const creditsControl = (
    <>
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <h2 className="text-base font-semibold leading-6 text-[#1D2939]">Configure your credits</h2>
        </div>
        <output
          aria-live="polite"
          aria-label={annual ? "Credits per year" : "Credits per month"}
          className="text-right text-base font-semibold leading-6 text-[#1D2939] tabular-nums"
        >
          {creditsLabel} credits{periodSuffix}
        </output>
      </div>

      <div className="mt-2">
        <input
          type="range"
          min={sliderMin * unit}
          max={sliderMax * unit}
          step={CREDIT_STEP * unit}
          value={credits * unit}
          onChange={(e) => setCredits(Number(e.target.value) / unit)}
          className="credit-slider w-full cursor-pointer"
          aria-label={annual ? "Credits per year" : "Credits per month"}
          aria-valuetext={overCap ? `More than ${capLabel} — contact sales` : `${(credits * unit).toLocaleString()} credits${periodSuffix}`}
          style={{
            background: `linear-gradient(to right, #008DC3 ${((credits - sliderMin) / (sliderMax - sliderMin)) * 100}%, #BBDEFB ${((credits - sliderMin) / (sliderMax - sliderMin)) * 100}%)`,
          }}
        />
        <div className="mt-1 flex justify-between text-xs leading-[18px] text-[#98A2B3]">
          <span>{(sliderMin * unit).toLocaleString()}</span>
          <span>{(CREDIT_MAX * unit).toLocaleString()}+</span>
        </div>
      </div>

      {overCap ? (
        <div role="status" className="mt-3 flex items-start gap-3 rounded-lg border border-[#CAE6F9] bg-[#F1F9FD] p-3">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#008DC3] text-xs font-semibold text-white" aria-hidden>
            i
          </span>
          <div className="text-sm leading-5 text-[#344054]">
            <p className="font-semibold text-[#1D2939]">Need more than {capLabel}? Let&apos;s talk.</p>
            <p className="mt-0.5">
              Larger credit packs are priced by our sales team. Contact us at{" "}
              <a href={`tel:${SALES_PHONE.replace(/\./g, "")}`} className="font-medium text-[#008DC3] hover:underline">
                {SALES_PHONE}
              </a>{" "}
              or{" "}
              <a href={`mailto:${SALES_EMAIL}`} className="font-medium text-[#008DC3] hover:underline">
                {SALES_EMAIL}
              </a>
              , or move the slider back to {capLabel} or less to check out now.
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-xs font-normal leading-[18px] text-[#475467]">
          {annual
            ? `${plan.name} includes ${(meta.includedCredits * 12).toLocaleString()} credits per year, available upfront. Need more? Increase your annual credits in increments of ${(CREDIT_STEP * 12).toLocaleString()}.`
            : `${plan.name} includes ${meta.includedCredits.toLocaleString()} credits per month. Need more? Increase your monthly credits in increments of ${CREDIT_STEP.toLocaleString()}.`}
        </p>
      )}
    </>
  );

  return (
    <div className="h-full w-full overflow-y-auto bg-[#F9FAFB]">
      {/* Header — Figma: back + Checkout on page bg, no separate bar */}
      <div className="w-full px-4 pt-6 pb-2 sm:px-8 sm:pt-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex size-5 items-center justify-center text-[#475467] hover:text-[#1D2939] transition-colors"
            aria-label="Back"
          >
            <svg viewBox="0 0 20 20" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M16.5 10h-13M8.5 4.5 3 10l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="text-xl font-medium leading-[30px] tracking-[0.2px] text-[#1D2939]">Checkout</h1>
        </div>
      </div>

      <div className="w-full px-4 pb-10 pt-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1400px] flex-col items-start gap-6 lg:flex-row">
          {/* Left column */}
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {/* Payment plan — billing prices update with the credits chosen below */}
            <div className="rounded-lg border border-[#D0D5DD] bg-white p-4 shadow-[0_1px_2px_rgba(71,84,103,0.04)]">
              <div className="mb-4">
                <h2 className="text-base font-semibold leading-6 text-[#1D2939]">Payment plan</h2>
                {hasCredits && (
                  <p className="mt-2 text-sm leading-5 text-[#667085]">Prices include the credits you choose below.</p>
                )}
              </div>
              {billingCards}
              {hasCredits ? (
                <div className="mt-5 border-t border-[#EAECF0] pt-5">{creditsControl}</div>
              ) : (
                <p className="mt-3 text-xs leading-[18px] text-[#475467]">
                  {plan.name} doesn’t include credits. Buy credits in-app as you need them, at {formatMoney(CREDIT_RATE_MONTHLY)} per credit.
                </p>
              )}
            </div>

            {/* Additional features */}
            <div className="rounded-lg border border-[#D0D5DD] bg-white p-4 shadow-[0_1px_2px_rgba(71,84,103,0.04)]">
              <div className="mb-4 flex items-center gap-2">
                <h2 className="text-base font-semibold leading-6 text-[#1D2939]">Additional features</h2>
                <AddonChip />
              </div>

              <div className="flex flex-col gap-5">
                <label className="flex cursor-pointer items-start gap-3">
                  <div className="pt-0.5">
                    <CheckBox checked={buyerIntent} onChange={setBuyerIntent} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-sm font-semibold leading-5 text-[#1D2939]">Buyer Intent</span>
                      <span className="shrink-0 text-sm font-medium leading-5 text-[#1D2939]">$50/mo</span>
                    </div>
                    <p className="mt-1 text-sm font-normal leading-5 text-[#667085]">
                      Discover businesses that are actively looking for solutions like yours. Enhance your
                      prospecting and marketing strategies with this powerful tool.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3">
                  <div className="pt-0.5">
                    <CheckBox checked={purchaseSignals} onChange={setPurchaseSignals} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-sm font-semibold leading-5 text-[#1D2939]">Purchase Signals</span>
                      <span className="shrink-0 text-sm font-medium leading-5 text-[#1D2939]">$50/mo</span>
                    </div>
                    <p className="mt-1 text-sm font-normal leading-5 text-[#667085]">
                      Discover households showing confirmed or predicted purchase behavior. Use these insights
                      to refine your lists and power smarter prospecting.
                    </p>
                  </div>
                </label>

                <div className="pl-7">
                  <p className="text-sm font-semibold leading-5 text-[#1D2939]">Consumer Cell phone</p>
                  <p className="mt-1 text-sm font-normal leading-5 text-[#667085]">
                    Contact us at 877.708.3844 or genie@data-axle.com for pricing and availability
                  </p>
                </div>
              </div>
            </div>

            {/* Location address */}
            <div className="rounded-lg border border-[#D0D5DD] bg-white p-4 shadow-[0_1px_2px_rgba(71,84,103,0.04)]">
              <h2 className="text-base font-semibold leading-6 text-[#1D2939]">Location address</h2>
              <p className="mt-1 text-sm font-normal leading-5 text-[#667085]">
                Please provide us details of your location address.
              </p>

              <div className="mt-5 flex flex-col gap-5">
                <div className="relative">
                  <label className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-[#667085]">
                    Contact name
                  </label>
                  <input
                    type="text"
                    defaultValue="Frank Smith"
                    className="w-full rounded-lg border border-[#D0D5DD] px-4 py-3 text-sm text-[#1D2939] focus:border-[#008DC3] focus:outline-none"
                  />
                </div>
                <div className="relative">
                  <label className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-[#667085]">
                    Billing Address
                  </label>
                  <input
                    type="text"
                    defaultValue="1800 Owens St"
                    className="w-full rounded-lg border border-[#D0D5DD] px-4 py-3 text-sm text-[#1D2939] focus:border-[#008DC3] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {(
                    [
                      { label: "City", value: "San Francisco" },
                      { label: "State", value: "CA" },
                      { label: "ZIP", value: "94158" },
                    ] as const
                  ).map((field) => (
                    <div key={field.label} className="relative">
                      <label className="absolute -top-2.5 left-3 bg-white px-1 text-xs text-[#667085]">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        defaultValue={field.value}
                        className="w-full rounded-lg border border-[#D0D5DD] px-4 py-3 text-sm text-[#1D2939] focus:border-[#008DC3] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-2">
                  <CheckBox checked={billingMatch} onChange={setBillingMatch} />
                  <span className="text-sm font-normal leading-[18px] tracking-[0.14px] text-[#1D2939]">
                    Billing address same as Location address
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Order summary — Figma ~525px */}
          <div className="w-full shrink-0 lg:w-[525px]">
            <div className="sticky top-6 flex flex-col gap-4 rounded-lg border border-[#D0D5DD] bg-white p-6">
              <h2 className="text-lg font-semibold leading-7 text-[#344054]">Order Summary</h2>

              {loading ? (
                <div className="flex flex-col gap-4" aria-label="Updating order summary">
                  <div className="flex justify-between gap-4"><div className="flex flex-col gap-1"><Sk w={220} /><Sk w={220} h={10} /></div><Sk w={140} /></div>
                  <div className="flex justify-between gap-4"><Sk w={220} /><Sk w={130} /></div>
                  <div className="flex justify-between gap-4"><Sk w={220} /><Sk w={44} /></div>
                </div>
              ) : (
              <div className="flex flex-col gap-3">
                {/* Plan + the credits chosen (one line, prices include the credits) */}
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <p className="text-base font-normal leading-6 text-[#1D2939]">
                      {plan.name} Plan - {hasCredits ? `${creditsLabel} credits${periodSuffix}` : "no credits included"}
                    </p>
                    <p className="text-xs leading-[18px] text-[#667085]">
                      ({meta.seats} license{meta.seats > 1 ? "s" : ""} {annual ? "for 1 year" : "billed monthly"})
                    </p>
                  </div>
                  {overCap ? (
                    <span className="whitespace-nowrap text-base font-medium leading-6 text-[#475467]">Contact sales</span>
                  ) : (
                    <PriceWithList list={annual ? planList + creditList : undefined} pay={planPay + creditPay} />
                  )}
                </div>

                {annual && hasBonus && (
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-base font-normal leading-6 text-[#1D2939]">
                      Bonus credits - {ANNUAL_BONUS.toLocaleString()} credits
                    </p>
                    {overCap ? (
                      <span className="text-base font-medium leading-6 text-[#475467]">—</span>
                    ) : (
                      <span className="text-base font-medium leading-6 text-[#0D7867]">Free</span>
                    )}
                  </div>
                )}

                {buyerIntent && (
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-base font-normal leading-6 text-[#1D2939]">Buyer Intent Add-on</p>
                    <PriceWithList list={annual ? ADDON_MONTHLY * 12 : undefined} pay={annual ? ADDON_MONTHLY * 10 : ADDON_MONTHLY} />
                  </div>
                )}

                {purchaseSignals && (
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-base font-normal leading-6 text-[#1D2939]">Purchase Signals Add-on</p>
                    <PriceWithList list={annual ? ADDON_MONTHLY * 12 : undefined} pay={annual ? ADDON_MONTHLY * 10 : ADDON_MONTHLY} />
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <p className="flex-1 text-base font-normal leading-6 text-[#344054]">Tax</p>
                  {overCap ? <span className="text-base font-medium leading-6 text-[#475467]">—</span> : <MoneyParts amount={0} size="lg" />}
                </div>
              </div>
              )}

              <div className="border-b border-[#D0D5DD]" />

              <div className="flex items-center gap-2">
                <p className="flex-1 text-lg font-semibold leading-7 text-[#344054]">Payable amount</p>
                {loading ? <Sk w={98} h={18} /> : overCap ? <span className="text-base font-medium leading-6 text-[#475467]">—</span> : <MoneyParts amount={payable} size="xl" />}
              </div>

              <label className="flex cursor-pointer items-center gap-2">
                <CheckBox checked={termsAgreed} onChange={setTermsAgreed} />
                <span className="text-sm font-normal leading-5 text-[#667085]">
                  I agree to the <span className="text-[#00A0DC]">Terms &amp; Conditions</span>
                </span>
              </label>

              <button
                type="button"
                onClick={() => onComplete({ billing, monthlyCredits: credits })}
                disabled={!termsAgreed || overCap || loading}
                className="w-full rounded-lg border border-[#008DC3] bg-[#008DC3] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#00729F] disabled:cursor-not-allowed disabled:border-[#D0D5DD] disabled:bg-[#D0D5DD] disabled:hover:bg-[#D0D5DD]"
              >
                Place order
              </button>
              {overCap && (
                <p className="-mt-2 text-center text-xs leading-[18px] text-[#667085]">
                  Orders above {capLabel} are completed with our sales team.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .credit-slider {
          -webkit-appearance: none;
          appearance: none;
          height: 8px;
          border-radius: 80px;
          outline: none;
        }
        .credit-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 80px;
          background: #008DC3;
          border: 3px solid #fff;
          box-shadow: 0 2px 4px rgba(0,0,0,0.25);
          cursor: pointer;
        }
        .credit-slider::-moz-range-thumb {
          width: 24px;
          height: 24px;
          border-radius: 80px;
          background: #008DC3;
          border: 3px solid #fff;
          box-shadow: 0 2px 4px rgba(0,0,0,0.25);
          cursor: pointer;
        }
      `}</style>
    </div>
  );
}
