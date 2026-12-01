import { useState } from "react";
import type { ActiveTab } from "../types";
import dataAxleLogo from "../assets/data-axle-logo.svg";
import salesgenieWordmark from "../assets/salesgenie-wordmark.svg";
import constellation from "../assets/onboarding/constellation.svg";
import laptopBody from "../assets/onboarding/laptop-body.png";
import laptopScreen from "../assets/onboarding/laptop-screen.png";
import laptopBase from "../assets/onboarding/laptop-base.svg";
import laptopShadow from "../assets/onboarding/laptop-shadow.svg";

function BoltIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width={16} height={16} aria-hidden>
      <path d="M9.2 1.5 3.5 9h4.1l-.8 5.5L12.5 7H8.4l.8-5.5Z" stroke="#008DC3" strokeWidth="1.25" strokeLinejoin="round" />
    </svg>
  );
}

function Feature({ title, desc, isNew = false }: { title: string; desc: string; isNew?: boolean }) {
  return (
    <div className="flex w-full items-center gap-3">
      <span className="flex h-10 shrink-0 items-center justify-center rounded-lg bg-g-blue-100 px-3 py-2">
        <BoltIcon />
      </span>
      <div className="flex flex-1 flex-col gap-0.5 pt-0.5">
        <div className="flex items-center gap-2">
          <p className="text-[14px] font-medium leading-5 text-g-gray-800">{title}</p>
          {isNew && <span className="rounded-2xl bg-g-blue-100 px-2 py-0.5 text-[12px] font-semibold leading-[18px] text-g-blue-700">New</span>}
        </div>
        <p className="text-[12px] leading-[18px] text-g-gray-500">{desc}</p>
      </div>
    </div>
  );
}

function DatabaseOption({
  title,
  desc,
  selected,
  onSelect,
}: {
  title: string;
  desc: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex flex-1 items-start gap-2 self-stretch rounded-lg border p-4 text-left transition-colors ${
        selected ? "border-g-blue-600 bg-g-blue-50" : "border-g-gray-300 hover:bg-g-gray-50"
      }`}
    >
      <span
        className={`mt-1.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${
          selected ? "border-g-blue-600 bg-g-blue-600" : "border-g-gray-300 bg-white"
        }`}
      >
        {selected && <span className="size-1.5 rounded-full bg-white" />}
      </span>
      <span className="flex flex-1 flex-col gap-1">
        <span className="text-[18px] font-medium leading-7 text-g-gray-800">{title}</span>
        <span className="text-[14px] leading-5 text-g-gray-500">{desc}</span>
      </span>
    </button>
  );
}

/**
 * Onboarding Option 1 · Onboarding screen (Figma 02 Onboarding, 1417:14168):
 * welcome + features on the database selection screen, no pop-up.
 */
export default function OnboardingScreen({ onStart }: { onStart: (dataset: ActiveTab) => void }) {
  const [dataset, setDataset] = useState<ActiveTab | null>(null);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-white lg:flex-row">
      {/* Tablet / mobile: the brand panel collapses to a dark top bar (Figma 02 · Tablet, Mobile) */}
      <div className="flex h-16 shrink-0 items-center justify-center bg-g-gray-800 lg:hidden">
        <div className="flex h-10 items-center gap-2">
          <img src={dataAxleLogo} alt="Data Axle" width={40} height={40} className="size-10" />
          <img src={salesgenieWordmark} alt="salesgenie" width={129} height={24} className="h-6 w-auto" />
        </div>
      </div>

      {/* Desktop: brand panel */}
      <div className="relative hidden h-full w-[640px] shrink-0 overflow-hidden bg-g-gray-800 lg:block">
        <img
          src={constellation}
          alt=""
          aria-hidden
          className="pointer-events-none absolute right-[-96px] top-[5px] h-[773px] w-[763px] max-w-none -rotate-90"
        />
        <div
          className="absolute inset-0"
          style={{ backgroundImage: "linear-gradient(166deg, rgba(29,41,57,0) 7%, rgb(29,41,57) 62%)" }}
        />
        <div className="relative flex h-full flex-col items-center justify-center gap-10 px-[100px] py-[89px]">
          <div className="flex h-10 items-center gap-2">
            <img src={dataAxleLogo} alt="Data Axle" width={40} height={40} className="size-10" />
            <img src={salesgenieWordmark} alt="salesgenie" width={129} height={24} className="h-6 w-auto" />
          </div>
          {/* Device - Macbook Air */}
          <div className="relative h-[290px] w-[504px]">
            <img src={laptopShadow} alt="" aria-hidden className="absolute left-[26px] top-[284px] h-[5px] w-[452px]" />
            <img src={laptopBody} alt="" aria-hidden width={408} height={277} className="absolute left-[49px] top-0 h-[277px] w-[408px]" />
            <img src={laptopBase} alt="" aria-hidden className="absolute left-0 top-[275px] h-[9px] w-[504px]" />
            <div className="absolute left-[62px] top-[16px] h-[250px] w-[381px] overflow-hidden">
              <img
                src={laptopScreen}
                alt="Salesgenie saved list"
                className="absolute left-[-14%] top-[-14.9%] h-[157.69%] w-[138%] max-w-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Right: welcome + database choice */}
      <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto sm:justify-center">
        <div className="flex w-full flex-col items-center gap-8 px-5 py-10 sm:px-12">
          <div className="flex w-full max-w-[661px] flex-col gap-2 text-center">
            <h1 className="text-[24px] font-semibold leading-8 text-[#0a111a]">Welcome to Salesgenie</h1>
            <p className="text-[16px] leading-6 text-g-gray-500">
              Find leads faster with the new Smart Search. Whether you sell to businesses or consumers, just describe who you want to
              reach, and we’ll build your list.
            </p>
          </div>

          <div className="flex w-full max-w-[661px] flex-col gap-4 rounded-xl border border-g-gray-200 bg-g-gray-50 px-6 py-5">
            <Feature title="Just ask" desc="Describe who you want to reach. Skip the filters." isNew />
            <Feature title="Instant insights" desc="See how many leads match, what they look like, and where to go next." />
            <Feature title="20 free prompts" desc="Plenty to build, test, and refine your first lists." />
          </div>

          <div className="flex w-full flex-col items-center gap-8">
            <div className="flex w-full max-w-[661px] flex-col gap-4">
              <div className="flex flex-col gap-1">
                <p className="text-[16px] font-semibold leading-6 text-[#101828]">Choose your database</p>
                <p className="text-[14px] leading-5 text-g-gray-600">
                  Pick where you want to start. You can switch anytime, and you’ll have full access to both.
                </p>
              </div>
              <div role="radiogroup" className="flex flex-col gap-4 sm:flex-row">
                <DatabaseOption
                  title="Businesses"
                  desc="Companies, decision makers, and firmographics."
                  selected={dataset === "business"}
                  onSelect={() => setDataset("business")}
                />
                <DatabaseOption
                  title="Consumers"
                  desc="Households, homeowners, and demographics."
                  selected={dataset === "consumer"}
                  onSelect={() => setDataset("consumer")}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={!dataset}
              onClick={() => dataset && onStart(dataset)}
              className={`w-[224px] rounded-lg border px-5 py-3.5 text-[18px] font-medium leading-7 text-white transition-colors ${
                dataset ? "border-g-blue-600 bg-g-blue-600 hover:bg-g-blue-700" : "cursor-not-allowed border-g-gray-300 bg-g-gray-300"
              }`}
            >
              Build your first list
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
