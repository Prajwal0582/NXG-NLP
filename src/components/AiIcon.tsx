import aiIcon14 from "../assets/icon-ai-14.svg";
import aiIcon16 from "../assets/icon-ai-16.svg";

/** Figma "Icon / AI" (1417:14707): the AI sparkle used for anything Smart Search. */
export default function AiIcon({ size = 16, className = "" }: { size?: 14 | 16; className?: string }) {
  return (
    <img
      src={size === 14 ? aiIcon14 : aiIcon16}
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
    />
  );
}
