/**
 * Share links that show one part of the prototype. `?view=mit` (for Smiti, 18 Dec): the Scenarios panel lists only the
 * MIT scenarios and the prototype opens on the first one. It only filters the panel; it is not access control.
 */
export type ShareView = "mit";

export const SHARE_VIEW: ShareView | null = (() => {
  try {
    return new URLSearchParams(window.location.search).get("view") === "mit" ? "mit" : null;
  } catch {
    return null;
  }
})();

/** Scenario group shown for each share view (title in SCENARIO_GROUPS). */
export const SHARE_GROUP: Record<ShareView, string> = { mit: "MIT enhancements" };
