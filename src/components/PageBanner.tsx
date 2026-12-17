import type { ReactNode } from "react";
import bannerLinks from "../assets/banner-links.svg";

interface PageBannerProps {
  title: string;
  subtitle?: ReactNode;
  /** Omit for status-only banners (e.g. "Your subscription is being activated…"). */
  cta?: { label: string; onClick: () => void };
}

/** Dark bottom banner on Search for leads, saved lists and Export configuration (Figma "Footer"). */
export default function PageBanner({ title, subtitle, cta }: PageBannerProps) {
  return (
    <div className="relative z-20 shrink-0 overflow-hidden rounded-t-lg bg-g-gray-700 px-6 py-5 sm:flex sm:min-h-[120px] sm:items-center">
      {/* Figma "Links dark" pattern with the overlay that clears it behind the text */}
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: `url(${bannerLinks})`, backgroundPosition: "-2px -20px", backgroundRepeat: "repeat-x" }} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_16%,#344054_48%,transparent_82%)]" />

      <div className="relative flex w-full flex-col items-center justify-center gap-4 text-center sm:flex-row sm:text-left">
        <div className={`min-w-0 max-w-[760px] ${cta ? "" : "sm:text-center"}`}>
          <p className="text-lg font-semibold leading-7 text-g-white sm:text-2xl sm:leading-8">{title}</p>
          {subtitle ? <p className="mt-1 text-xs leading-[18px] text-g-white">{subtitle}</p> : null}
        </div>
        {cta ? (
          <button
            type="button"
            onClick={cta.onClick}
            className="h-10 shrink-0 rounded-lg bg-g-white px-4 text-sm font-medium leading-5 text-g-gray-600 hover:bg-g-gray-50"
          >
            {cta.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Support line used by the "being activated / processed" banners. */
export function SupportContact() {
  return (
    <>
      For support, contact us at{" "}
      <a href="tel:8668726917" className="text-[#7CD4FD] hover:underline">
        866.872.6917
      </a>{" "}
      or{" "}
      <a href="mailto:jeannie.house@data-axle.com" className="text-[#7CD4FD] hover:underline">
        jeannie.house@data-axle.com
      </a>
    </>
  );
}
