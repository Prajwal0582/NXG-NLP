import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import type { View, UserScenario, ActiveTab, BillingPeriod, SelectedPlanId, ListPurchaseContext } from "./types";
import { buildListPurchaseContext, resolveScenario } from "./data/searchScenarios";

import Sidebar from "./components/Sidebar";
import TopHeader, { MenuButton } from "./components/TopHeader";
import HistoryDrawer from "./components/HistoryDrawer";
import FeedbackModal from "./components/FeedbackModal";
import CreditConfirmModal from "./components/CreditConfirmModal";
import Toast from "./components/Toast";
import SaveListModal from "./components/SaveListModal";
import SaveListEducationTour from "./components/SaveListEducationTour";
import CreditMilestoneModal from "./components/CreditMilestoneModal";
import CreditBalanceEducationTour from "./components/CreditBalanceEducationTour";
import {
  inferSearchDataset,
  hasCompletedSavedListEducation,
  markSavedListEducationComplete,
  clearSavedListEducation,
} from "./data/dataset";
import WelcomeModal from "./components/WelcomeModal";
import OnboardingScreen from "./views/OnboardingScreen";

import ScenarioFab from "./components/ScenarioFab";
import KnowledgeHub from "./components/mit/KnowledgeHub";
import { SAMPLE_PROMPT, SLOW_PROMPT, LOW_COUNT_PROMPT, HIGH_COUNT_PROMPT, type ScenarioJumpId } from "./data/prototypeScenarios";
import LandingView from "./views/LandingView";
import ResultsView from "./views/ResultsView";
import ManualSearchView, { type SearchSnapshot } from "./views/ManualSearchView";
import ExportConfigView from "./views/ExportConfigView";
import PricingSheet from "./components/PricingSheet";
import { INITIAL_SAVED_LISTS, listContext, savedListDate, type SavedList } from "./data/savedLists";
import SavedListsView from "./views/SavedListsView";
import PurchaseView from "./views/PurchaseView";
import PurchaseSuccessView from "./views/PurchaseSuccessView";
import PlansView from "./views/PlansView";
import SubscriptionCheckoutView from "./views/SubscriptionCheckoutView";
import AdminView from "./views/AdminView";
import AdminAccountsView from "./views/AdminAccountsView";
import { ADMIN_ACCOUNTS, type AdminAccount } from "./data/adminAccounts";
import { useMcpAwareness } from "./data/mcpAwareness";
import SettingsSheet from "./components/mcp/SettingsSheet";
import { ExportStartedToast, McpWhatsNewCard } from "./components/mcp/McpSurfaces";
import { WIRELESS_LISTS, type WirelessLicense } from "./data/wireless";
import type { IntentCrossSellVariant } from "./data/intentCrossSell";
import { SERVICES_NOTIFICATION_DISMISSAL } from "./data/additionalServices";
import NewLeadsSettingsModal, { type NewLeadAlertConfig, type NewLeadAlertDraft } from "./components/NewLeadsSettingsModal";
import PostSaveNextActionsModal, { type PostSaveActionId, type PostSaveListContext } from "./components/PostSaveNextActionsModal";
import TalkToSalesModal from "./views/pricing/TalkToSalesModal";

/** MIT enhancements · "What would you like to do next?" journey after a save. */
type PostSaveUiPhase =
  | "idle"
  | "card-loading"
  | "next-actions"
  | "alert-settings"
  | "request-call";
import { DirectMailView, EmailCampaignView, TasksView } from "./views/wireless/WirelessViews";
import MoveUserView, { type MoveUserStart } from "./views/MoveUserView";
import { MOVED_USER, MOVED_USER_LISTS } from "./data/moveUser";
import { SHARE_VIEW } from "./data/shareView";

function getInitialPrompts(scenario: UserScenario): number {
  switch (scenario) {
    case "freemium-20": return 20;
    case "freemium-5": return 5;
    case "freemium-0": return 0;
    case "subscriber-free": return 20;
    case "freemium-activating": return 20;
    case "subscriber-credit": return 0;
    case "subscriber-credit-0": return 0;
  }
}

// Credits shown/spent everywhere are AVAILABLE credits (total owned − reserved).
// subscriber-credit: 48 owned − 18 reserved (Q3 Dentists campaign) = 30 available.
function getInitialCredits(scenario: UserScenario): number {
  if (scenario === "subscriber-credit") return 30;
  if (scenario === "subscriber-credit-0") return 0;
  if (scenario === "subscriber-free") return 30;
  return 0;
}

function getReservedCredits(scenario: UserScenario): number {
  return (scenario === "subscriber-credit" || scenario === "subscriber-credit-0") ? 18 : 0;
}

/** Per-viewer convenience: remembers the design options picked in the floating button. */
function readOption(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeOption(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked */
  }
}

/** Default list name for "Save list" on a Smart Search result: the conversation's auto name. */
function searchScenarioName(prompt: string) {
  return prompt ? resolveScenario(prompt).conversationName : "";
}

function isFreemiumScenario(s: UserScenario) {
  return s.startsWith("freemium-");
}

export default function App() {
  const [scenario, setScenario] = useState<UserScenario>("freemium-20");
  // ?view=pricing opens Pricing directly (shareable link for reviews).
  // The prototype opens like production: a new freemium user sees the welcome, then Smart Search home.
  const [view, setView] = useState<View>("landing");
  const [activeTab, setActiveTab] = useState<ActiveTab>("business");
  const [promptsRemaining, setPromptsRemaining] = useState(getInitialPrompts("freemium-20"));
  const [creditsRemaining, setCreditsRemaining] = useState(getInitialCredits("freemium-20"));
  const [submittedPrompt, setSubmittedPrompt] = useState("");
  const [skipAnimation, setSkipAnimation] = useState(false);
  const [listSaved, setListSaved] = useState(false);
  /** True when the most recent freemium submit consumed the final free prompt. */
  const [freePromptsJustExhausted, setFreePromptsJustExhausted] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [creditConfirmOpen, setCreditConfirmOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [toast, setToast] = useState<{ message: string; type?: "success" | "info" } | null>(null);
  // Credit-cost coach tip is shown once per session for subscriber-credit.
  const [creditCoachSeen, setCreditCoachSeen] = useState(false);
  const [saveListModalOpen, setSaveListModalOpen] = useState(false);
  const [saveCoachOpen, setSaveCoachOpen] = useState(false);
  const [searchDataset, setSearchDataset] = useState<ActiveTab>("business");
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [creditEducationOpen, setCreditEducationOpen] = useState(false);
  // ?view=pricing (shareable review link) skips the welcome and opens Pricing.
  const pricingLink = new URLSearchParams(window.location.search).get("view") === "pricing";
  const [welcomeModalOpen, setWelcomeModalOpen] = useState(!pricingLink);
  // Open design options from the Figma read-me, switchable from the floating button.
  const [loadingOption, setLoadingOption] = useState<"a" | "b">(() => readOption("sg-opt-loading", "a") as "a" | "b");
  const [saveDialogOption, setSaveDialogOption] = useState<"1" | "2">(() => readOption("sg-opt-save", "1") as "1" | "2");
  /** Checkout › Payment plan box: upfront-benefit treatment (Figma 14). C chosen; A and D kept for review. */
  const [paymentOption, setPaymentOption] = useState<"a" | "c" | "d">(() => readOption("sg-opt-payment-v2", "a") as "a" | "c" | "d");
  /** 02 Onboarding: "2" = welcome pop-up over Smart Search (default), "1" = full onboarding screen. */
  const [onboardingOption, setOnboardingOption] = useState<"1" | "2">(() => readOption("sg-opt-onboarding", "2") as "1" | "2");
  /** Tablet / mobile navigation drawer. */
  const [navOpen, setNavOpen] = useState(false);
  /** Last scenario opened from the floating Scenarios button. */
  const [fabCurrent, setFabCurrent] = useState<ScenarioJumpId | null>(null);

  const [freeTotal, setFreeTotal] = useState(20);
  const reservedCredits = getReservedCredits(scenario);
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlanId>("pro");
  const [selectedBilling, setSelectedBilling] = useState<BillingPeriod>("monthly");
  /** The list Pricing / list checkout is about (search, saved list or NLP results). Null for plain "See options". */
  const [listPurchaseContext, setListPurchaseContext] = useState<ListPurchaseContext | null>(null);
  /** Pricing sheet open over the current view. */
  const [pricingOpen, setPricingOpen] = useState(pricingLink);
  /** Where checkout's back arrow goes, and whether it reopens the pricing sheet. */
  const [checkoutOrigin, setCheckoutOrigin] = useState<{ view: View; fromPricing: boolean; fromSettings?: boolean }>({ view: "landing", fromPricing: false });
  /** "Build my list" on Buy list → Search for leads; See options then recommends Buy list. */
  const [buildListIntent, setBuildListIntent] = useState(false);
  const [manualSearchKey, setManualSearchKey] = useState(0);
  const [lastSearch, setLastSearch] = useState<SearchSnapshot | null>(null);
  const [savedLists, setSavedLists] = useState<SavedList[]>(INITIAL_SAVED_LISTS);
  const [openListId, setOpenListId] = useState<string | null>(null);
  const [exportTarget, setExportTarget] = useState<{ listName: string; records: number; returnTo: View }>({
    listName: "untitled list",
    records: 0,
    returnTo: "manual-search",
  });

  const activating = scenario === "freemium-activating";

  // ── Wireless license expiry (prototype). Null outside the "Wireless license" scenarios. ──
  const [wireless, setWireless] = useState<WirelessLicense | null>(null);
  const [savedTab, setSavedTab] = useState<"saved" | "assigned">("saved");
  /** Kebab › Create Email campaign opens the campaign with this list added (Figma 5.2). */
  const [campaignList, setCampaignList] = useState<SavedList | null>(null);

  /** Consumer subscriber with Cell Phone lists; every restriction derives from `license`. */
  /** The account opened from Admin › Accounts. */
  const [adminAccount, setAdminAccount] = useState<AdminAccount>(ADMIN_ACCOUNTS[0]);
  // ── Admin › Move User (Super Admin). PRD: NXG/documents/Move user PRD.pdf ──
  const [moveStart, setMoveStart] = useState<MoveUserStart>("start");
  const [moveKey, setMoveKey] = useState(0);
  /** U10: signed in as the moved user (header shows the destination account name). */
  const [movedUser, setMovedUser] = useState(false);

  const inAdmin = view === "admin" || view === "admin-accounts" || view === "move-user";

  function openMoveUser(start: MoveUserStart) {
    setupAccount("subscriber-free", 20);
    setMoveStart(start);
    setMoveKey((k) => k + 1);
    setView("move-user");
  }

  function setupWireless(license: WirelessLicense, v: View, tab: "saved" | "assigned" = "saved") {
    setupAccount("subscriber-free", 20);
    setWireless(license);
    setSavedLists(WIRELESS_LISTS);
    setActiveTab("consumer");
    setSavedTab(tab);
    setCampaignList(null);
    setView(v);
  }

  // ── MCP connector awareness (prototype) ──
  const mcp = useMcpAwareness();

  // ── MIT enhancements (Pratik's flows). Off everywhere except the "MIT enhancements" scenarios. ──
  const [mitOn, setMitOn] = useState(false);
  /** Checkout add-ons preselected from the Buyer Intent / Purchase Signals card. */
  const [checkoutInitialAddons, setCheckoutInitialAddons] = useState<{ buyerIntent?: boolean; purchaseSignals?: boolean }>({});
  useEffect(() => {
    if (view !== "subscription-checkout") setCheckoutInitialAddons({});
  }, [view]);
  const [pendingPostSave, setPendingPostSave] = useState<PostSaveListContext | null>(null);
  const [postSavePhase, setPostSavePhase] = useState<PostSaveUiPhase>("idle");
  const [postSaveSelectedAction, setPostSaveSelectedAction] = useState<PostSaveActionId>("export");
  const [alertSettingsDraft, setAlertSettingsDraft] = useState<NewLeadAlertDraft | null>(null);
  /** Prototype store for new-lead alert settings keyed by saved-list id. */
  const [, setListAlertSettings] = useState<Record<string, NewLeadAlertConfig>>({});
  const finishPostSaveJourney = useCallback(() => {
    setPostSavePhase("idle");
    setPendingPostSave(null);
    setPostSaveSelectedAction("export");
    setAlertSettingsDraft(null);
  }, []);
  function startPostSave(context: PostSaveListContext) {
    setPendingPostSave(context);
    setPostSaveSelectedAction("export");
    setAlertSettingsDraft(null);
    setPostSavePhase("card-loading");
  }

  const [exportToast, setExportToast] = useState<{ listName: string; records: number } | null>(null);
  const anyOverlayOpen =
    pricingOpen || mcp.settingsOpen || historyOpen || feedbackModalOpen || creditConfirmOpen || saveListModalOpen || milestoneModalOpen ||
    postSavePhase !== "idle";
  /** Interruptive surfaces (B spotlight, E slide-in) only on calm pages, never over flows or modals. */
  const awarenessCalm = !anyOverlayOpen && (view === "landing" || view === "saved-lists");

  /** Opens the B3 pricing sheet over the current view. */
  function openPricing(ctx: ListPurchaseContext | null = null) {
    setListPurchaseContext(ctx);
    setPricingOpen(true);
  }

  /** Subscription being verified: Buy List skips Pricing and goes straight to the list checkout. */
  function openListCheckout(ctx: ListPurchaseContext, from: View) {
    setListPurchaseContext(ctx);
    setCheckoutOrigin({ view: from, fromPricing: false });
    setView("purchase");
  }

  /**
   * S5 · 4a: ← Back returns to where Pricing was opened and the drawer stays closed.
   * S6 · 4: a checkout started from Settings › Upgrade account reopens that drawer on Pricing.
   */
  function backFromCheckout() {
    setView(checkoutOrigin.view);
    if (checkoutOrigin.fromSettings) mcp.openSettings("upgrade");
    else if (checkoutOrigin.fromPricing && checkoutOrigin.view === "purchase") setPricingOpen(true);
  }

  /** S5 · 5: switching plan from the pricing drawer over checkout reloads the checkout (skeletons). */
  const [checkoutReloading, setCheckoutReloading] = useState(false);
  useEffect(() => {
    if (!checkoutReloading) return;
    const t = setTimeout(() => setCheckoutReloading(false), 1200);
    return () => clearTimeout(t);
  }, [checkoutReloading]);

  function openExport(listName: string, records: number, returnTo: View) {
    setExportTarget({ listName, records, returnTo });
    setView("export-config");
  }

  useEffect(() => {
    document.title =
      view === "plans" || view === "subscription-checkout"
        ? "Salesgenie — Pricing"
        : "Salesgenie";
  }, [view]);

  function applyScenario(s: UserScenario, promptsOverride?: number) {
    setScenario(s);
    const prompts = promptsOverride !== undefined ? promptsOverride : getInitialPrompts(s);
    setPromptsRemaining(prompts);
    setFreeTotal(20);
    setCreditsRemaining(getInitialCredits(s));
    setListSaved(false);
    setListPurchaseContext(null);
    setFreePromptsJustExhausted(false);
    const isNewUser = (s === "freemium-20" || s === "subscriber-free") && promptsOverride === 20;
    setWelcomeModalOpen(isNewUser);
    setPricingOpen(false);
    setBuildListIntent(false);
    setLastSearch(null);
    setOpenListId(null);
    setView("landing");
  }

  function handleScenarioChange(s: UserScenario) {
    applyScenario(s);
  }

  // Active Smart Search conversation = at least one submitted (non-draft) user prompt.
  // Set on submit — does not wait for processing/results to finish.
  const hasActiveSmartSearchConversation = submittedPrompt.trim().length > 0;

  function handleNavigate(v: View) {
    if (v === "landing" && hasActiveSmartSearchConversation) {
      setView("results");
      return;
    }
    setBuildListIntent(false);
    if (v === "saved-lists") setOpenListId(null);
    setView(v);
  }

  /** Mark conversation active immediately so the Search nav indicator paints before ResultsView work. */
  function beginSmartSearchConversation(prompt: string) {
    flushSync(() => {
      setSubmittedPrompt(prompt);
    });
  }

  function endSmartSearchConversation() {
    flushSync(() => {
      setSubmittedPrompt("");
    });
  }

  function handleNewChat() {
    setSkipAnimation(false);
    endSmartSearchConversation();
    setListPurchaseContext(null);
    setFreePromptsJustExhausted(false);
    setView("landing");
  }

  /** Puts the account in a scenario's state, with every overlay closed and no conversation. */
  function setupAccount(s: UserScenario, prompts = getInitialPrompts(s)) {
    endSmartSearchConversation();
    setScenario(s);
    setPromptsRemaining(prompts);
    setFreeTotal(20);
    setCreditsRemaining(getInitialCredits(s));
    setListSaved(false);
    setJustSavedListName(null);
    setFreePromptsJustExhausted(false);
    setSkipAnimation(false);
    setListPurchaseContext(null);
    setPricingOpen(false);
    setBuildListIntent(false);
    setLastSearch(null);
    setManualSearchKey((k) => k + 1);
    setSavedLists(INITIAL_SAVED_LISTS);
    setOpenListId(null);
    setHistoryOpen(false);
    setFeedbackModalOpen(false);
    setCreditConfirmOpen(false);
    setSaveListModalOpen(false);
    setSaveCoachOpen(false);
    setMilestoneModalOpen(false);
    setCreditEducationOpen(false);
    setWelcomeModalOpen(false);
    mcp.closeSettings();
    setActiveTab("business");
    setSearchDataset("business");
    setWireless(null);
    setMovedUser(false);
    setSavedTab("saved");
    setCampaignList(null);
    setMitOn(false);
    finishPostSaveJourney();
  }

  /** MIT scenarios: same account setup, with the MIT surfaces switched on. */
  function setupMit(s: UserScenario, prompts = getInitialPrompts(s)) {
    setupAccount(s, prompts);
    setMitOn(true);
  }

  /** Opens a Smart Search conversation on `prompt` (prompt already counted). */
  function openResult(prompt: string, instant: boolean) {
    setSkipAnimation(instant);
    beginSmartSearchConversation(prompt);
    setSearchDataset(inferSearchDataset(prompt));
    setView("results");
  }

  const SAMPLE_SEARCH: SearchSnapshot = { term: "Restaurants", kind: "industry" };
  const SAMPLE_SEARCH_RECORDS = 37_610;

  /** Bumped on every scenario pick so Saved lists starts fresh (e.g. the MIT banner shows again after it was closed). */
  const [scenarioRun, setScenarioRun] = useState(0);
  // MIT share link (?view=mit): open on the first MIT scenario.
  useEffect(() => {
    // After mount: jumpTo uses flushSync, which React refuses inside an effect.
    if (SHARE_VIEW === "mit") queueMicrotask(() => jumpTo("mit-1.1"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function jumpTo(requested: ScenarioJumpId) {
    // MIT share link: "Start over" goes back to the first MIT scenario.
    const id: ScenarioJumpId = SHARE_VIEW === "mit" && requested === "reset" ? "mit-1.1" : requested;
    setScenarioRun((n) => n + 1);
    setFabCurrent(id === "reset" ? null : id);
    const list = INITIAL_SAVED_LISTS[0];
    switch (id) {
      case "reset":
      case "nlp-3.1":
        clearSavedListEducation();
        setupAccount("freemium-20", 20);
        setWelcomeModalOpen(true);
        setView("landing");
        return;
      case "nlp-3.2":
      case "nlp-3.3":
      case "nlp-3.5":
        setupAccount("freemium-20", 19);
        if (id === "nlp-3.3") clearSavedListEducation();
        openResult(SAMPLE_PROMPT, true);
        return;
      case "nlp-3.4":
        setupAccount("freemium-20", 19);
        setView("saved-lists");
        return;
      case "nlp-3.6":
        setupAccount("freemium-5");
        setView("landing");
        return;
      case "nlp-3.7":
        setupAccount("freemium-0");
        setView("landing");
        return;
      case "nlp-3.8":
        setupAccount("freemium-5", 0);
        setFreePromptsJustExhausted(true);
        openResult(SAMPLE_PROMPT, false);
        return;
      case "nlp-4.1":
        setupAccount("subscriber-free", 20);
        setWelcomeModalOpen(true);
        setView("landing");
        return;
      case "nlp-4.2":
        setupAccount("subscriber-free", 5);
        setView("landing");
        return;
      case "nlp-4.3":
        setupAccount("subscriber-credit");
        setView("landing");
        return;
      case "nlp-4.4":
        setupAccount("subscriber-credit-0");
        setView("landing");
        return;
      case "nlp-07":
        setupAccount("freemium-20", 19);
        openResult(SLOW_PROMPT, false);
        return;
      case "nlp-05":
      case "nlp-06":
        setupAccount("freemium-20", 19);
        openResult(SAMPLE_PROMPT, false);
        return;
      case "nlp-08":
      case "nlp-08b":
        setupAccount("freemium-20", 19);
        openResult(id === "nlp-08" ? LOW_COUNT_PROMPT : HIGH_COUNT_PROMPT, false);
        return;
      case "nlp-09":
        setupAccount("freemium-20", 19);
        setView("manual-search");
        return;
      case "nlp-10":
        setupAccount("freemium-20", 19);
        setView("admin-accounts");
        return;
      case "pricing-s1":
      case "pricing-s1b":
        setupAccount("freemium-20", 19);
        setView("landing");
        setPricingOpen(true);
        return;
      case "pricing-s2":
      case "pricing-s5":
        setupAccount("freemium-20", 19);
        setOpenListId(list.id);
        setView("saved-lists");
        if (id === "pricing-s5") {
          setSelectedPlan("pro");
          setSelectedBilling("annual");
          setListPurchaseContext(listContext("saved-list", list.name, list.records, false));
          setCheckoutOrigin({ view: "saved-lists", fromPricing: true });
          setView("subscription-checkout");
        }
        return;
      case "pricing-s3a":
      case "pricing-s4a":
      case "pricing-s4c":
        setupAccount(id === "pricing-s3a" ? "freemium-20" : "freemium-activating", 19);
        setLastSearch(SAMPLE_SEARCH);
        if (id === "pricing-s4a") setView("manual-search");
        else openExport(SAMPLE_SEARCH.term, SAMPLE_SEARCH_RECORDS, "manual-search");
        return;
      case "pricing-s7":
        // Search uses the Buyer Intent filter → See options: one-time Buy list can't be sold (Figma 15 · S7).
        setupAccount("freemium-20", 19);
        setLastSearch(SAMPLE_SEARCH);
        setView("manual-search");
        openPricing({ ...listContext("manual-search", SAMPLE_SEARCH.term, SAMPLE_SEARCH_RECORDS, false), buyerIntent: true });
        return;
      case "pricing-s6":
        setupAccount("freemium-20", 19);
        setView("saved-lists");
        mcp.openSettings("subscription");
        return;
      case "pricing-s3b":
      case "pricing-s4b":
        setupAccount(id === "pricing-s3b" ? "freemium-20" : "freemium-activating", 19);
        setOpenListId(list.id);
        if (id === "pricing-s3b") openExport(list.name, list.records, "saved-lists");
        else setView("saved-lists");
        return;
      case "wl-1.1":
        setupWireless("expired", "saved-lists");
        return;
      case "wl-2.1":
        setupWireless("expired", "saved-lists", "assigned");
        return;
      case "wl-3.1":
        setupWireless("expired", "tasks");
        return;
      case "wl-4.1":
      case "wl-6.4":
        setupWireless(id === "wl-4.1" ? "expired" : "active", "manual-search");
        setLastSearch({ term: "", kind: "name", location: "Texas", dataset: "consumer" });
        return;
      case "wl-5.1":
        setupWireless("expired", "email-campaign");
        return;
      case "wl-5.3":
        setupWireless("expired", "direct-mail");
        return;
      case "wl-6.1":
        setupWireless("active", "saved-lists");
        return;
      case "wl-6.3":
        setupWireless("active", "tasks");
        return;
      // ── MIT enhancements ──
      case "mit-1.1":
        setupMit("freemium-20", 19);
        setView("landing");
        return;
      case "mit-1.2":
        try {
          sessionStorage.removeItem(SERVICES_NOTIFICATION_DISMISSAL.storageKey);
        } catch {
          /* storage unavailable */
        }
        setupMit("freemium-20", 19);
        setView("saved-lists");
        return;
      case "mit-2.1":
      case "mit-3.1":
        setupMit("freemium-20", 19);
        setLastSearch(SAMPLE_SEARCH);
        setView("manual-search");
        return;
      case "mit-3.2":
        setupMit("freemium-20", 19);
        openResult(SAMPLE_PROMPT, true);
        return;
      case "mu-1": openMoveUser("start"); return;
      case "mu-2": openMoveUser("review"); return;
      case "mu-2b": openMoveUser("review-share-all"); return;
      case "mu-3": openMoveUser("blocked-user"); return;
      case "mu-3b": openMoveUser("blocked-destination"); return;
      case "mu-4": openMoveUser("running"); return;
      case "mu-5": openMoveUser("completed"); return;
      case "mu-6": openMoveUser("failed"); return;
      case "mu-7": openMoveUser("manual"); return;
      case "mu-8": openMoveUser("cancelled"); return;
      case "mu-5b": openMoveUser("email-completed"); return;
      case "mu-6b": openMoveUser("email-failed"); return;
      case "mu-7b": openMoveUser("email-manual"); return;
      case "mu-9": openMoveUser("history"); return;
      case "mu-10":
        setupAccount("subscriber-free", 20);
        setMovedUser(true);
        setSavedLists(MOVED_USER_LISTS);
        setView("saved-lists");
        return;
      default:
        return;
    }
  }

  function handleLogout() {
    clearSavedListEducation();
    setSaveCoachOpen(false);
    setSaveListModalOpen(false);
    setListSaved(false);
    setJustSavedListName(null);
    endSmartSearchConversation();
    setSearchDataset("business");
    setActiveTab("business");
    setListPurchaseContext(null);
    setFreePromptsJustExhausted(false);
    jumpTo("reset");
  }

  // Landing-page submits. subscriber-credit spends silently (ambient model);
  // subscriber-free still confirms via modal once its free prompts run out.
  function submitPrompt(prompt: string) {
    const freeExhausted = promptsRemaining <= 0;
    if (scenario === "subscriber-free" && freeExhausted) {
      setPendingPrompt(prompt);
      setCreditConfirmOpen(true);
      return;
    }
    doSubmitPrompt(prompt);
  }

  function doSubmitPrompt(prompt: string) {
    setSkipAnimation(false);
    // Indicator ON at submit — before ResultsView mounts / processing completes.
    beginSmartSearchConversation(prompt);
    setSearchDataset(inferSearchDataset(prompt));
    setListPurchaseContext(null);
    setView("results"); // conversation view — no separate processing screen

    if (prompt.trim() === "123") {
      setFreePromptsJustExhausted(false);
      return;
    }

    if (scenario === "subscriber-credit") {
      setFreePromptsJustExhausted(false);
      const after = Math.max(0, creditsRemaining - 2);
      setCreditsRemaining(after);
      return;
    }

    const isSub = !isFreemiumScenario(scenario);
    const freeExhausted = promptsRemaining <= 0;
    if (!freeExhausted) {
      const after = promptsRemaining - 1;
      setPromptsRemaining(Math.max(0, after));
      setFreePromptsJustExhausted(isFreemiumScenario(scenario) && after === 0);
      if (after <= 0 && scenario === "subscriber-free") {
        setMilestoneModalOpen(true);
      }
    } else if (isSub) {
      setFreePromptsJustExhausted(false);
      const after = Math.max(0, creditsRemaining - 2);
      setCreditsRemaining(after);
    } else {
      setFreePromptsJustExhausted(false);
    }
  }

  function handleSaveList() {
    setSaveListModalOpen(true);
  }

  const [justSavedListName, setJustSavedListName] = useState<string | null>(null);

  /** Saving card finished on Saved lists. MIT: the "What next?" pop-up opens now. */
  const handleSavedListCardComplete = useCallback(() => {
    setJustSavedListName(null);
    setPostSavePhase((p) => (p === "card-loading" ? "next-actions" : p));
  }, []);

  function confirmSaveList(name: string) {
    // MIT scenarios skip the first-save tour: the "What next?" pop-up follows the save directly (user, 18 Dec).
    const showEducation = !mitOn && !hasCompletedSavedListEducation();
    setSaveListModalOpen(false);
    setListSaved(true);
    setJustSavedListName(name);
    // The list joins Saved lists (it shows as "Saving list" first, then as a normal card).
    const sc = resolveScenario(submittedPrompt);
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    // MIT: "What next?" opens once the saving card completes.
    if (mitOn) startPostSave({ id, name, records: sc.totalMatches, dataset: searchDataset === "consumer" ? "consumer" : "business" });
    setSavedLists((lists) => [
      {
        id,
        name,
        date: savedListDate(),
        source: "smart",
        sourceLabel: "US Businesses: Smart Search",
        records: sc.totalMatches,
        prompt: submittedPrompt,
      },
      ...lists.filter((l) => l.name !== name),
    ]);
    setOpenListId(null);
    // Navigate to the search dataset's Saved lists. Do not reassign the list itself.
    setActiveTab(searchDataset);
    setView("saved-lists");
    if (showEducation) {
      setSaveCoachOpen(true);
    }
  }

  function completeSavedListEducation() {
    markSavedListEducationComplete();
    setSaveCoachOpen(false);
  }

  function handleFeedback(_positive: boolean) {
    // Feedback is now handled inline in ResultsView — no modal needed
  }

  // ResultsView manages its own turns — this only deducts credits/prompts
  function handleFollowUp(prompt: string) {
    const freeExhausted = promptsRemaining <= 0;
    const isSub = !isFreemiumScenario(scenario);
    if (scenario === "subscriber-credit" || scenario === "subscriber-credit-0") {
      setFreePromptsJustExhausted(false);
      const after = Math.max(0, creditsRemaining - 2);
      setCreditsRemaining(after);
      return;
    }
    if (!freeExhausted) {
      const after = promptsRemaining - 1;
      setPromptsRemaining(Math.max(0, after));
      setFreePromptsJustExhausted(isFreemiumScenario(scenario) && after === 0);
      if (after <= 0 && scenario === "subscriber-free") {
        setMilestoneModalOpen(true);
      }
    } else if (isSub) {
      setFreePromptsJustExhausted(false);
      const after = Math.max(0, creditsRemaining - 2);
      setCreditsRemaining(after);
    } else {
      setFreePromptsJustExhausted(false);
    }
  }

  const isFree = isFreemiumScenario(scenario);

  function renderContent() {
    switch (view) {
      case "landing":
        return (
          <LandingView
            scenario={scenario}
            promptsRemaining={promptsRemaining}
            freePromptsTotal={freeTotal}
            creditsRemaining={creditsRemaining}
            onSubmit={submitPrompt}
            onManualSearch={() => setView("manual-search")}
            onHistory={() => setHistoryOpen(true)}
            mit={mitOn}
            databaseMode={activeTab === "consumer" ? "consumer" : "business"}
          />
        );


      case "results":
        return null;

      case "manual-search":
        return (
          <ManualSearchView
            key={manualSearchKey}
            onBack={() => setView("landing")}
            onPlans={() => openPricing()}
            onSmartSearch={() => handleNavigate("landing")}
            isFreemium={isFree}
            subscriptionActivating={activating}
            initialSearch={lastSearch}
            initialDataset={activeTab}
            onSearch={setLastSearch}
            onSeeOptions={(term, records) => openPricing(listContext("manual-search", term, records, buildListIntent))}
            onBuyList={(term, records) => openListCheckout(listContext("manual-search", term, records, false), "manual-search")}
            onExport={(term, records) => openExport(term, records, "manual-search")}
            contactMethod={wireless ? { cellPhone: wireless === "active" } : undefined}
            mit={mitOn}
            onAddIntentFeature={(feature: IntentCrossSellVariant) => {
              setCheckoutOrigin({ view: "manual-search", fromPricing: false });
              setSelectedPlan("pro");
              setPricingOpen(false);
              setView("subscription-checkout");
              setCheckoutInitialAddons({
                buyerIntent: feature === "buyer-intent",
                purchaseSignals: feature === "purchase-signals",
              });
            }}
            onSaveList={(name, records, dataset) => {
              const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
              if (mitOn) {
                // MIT: Saved lists with the saving card, then the "What next?" pop-up.
                setSavedLists((lists) => [
                  {
                    id,
                    name,
                    date: savedListDate(),
                    source: "database",
                    sourceLabel: dataset === "consumer" ? "US Consumers" : "US Businesses",
                    records,
                  },
                  ...lists,
                ]);
                setOpenListId(null);
                setActiveTab(dataset === "consumer" ? "consumer" : "business");
                setJustSavedListName(name);
                startPostSave({ id, name, records, dataset });
                setView("saved-lists");
                return;
              }
              setSavedLists((lists) => [
                { id, name, date: savedListDate(), source: "database", sourceLabel: dataset === "consumer" ? "US Consumers" : "US Businesses", records },
                ...lists,
              ]);
              setActiveTab(dataset);
              setToast({ message: `List saved to ${dataset === "consumer" ? "Consumer" : "Business"} Saved Lists.`, type: "success" });
              // "Save & Go to List" → the saved list (S2 / S3B start here).
              setOpenListId(id);
              setView("saved-lists");
            }}
          />
        );

      case "saved-lists":
        return (
          <SavedListsView
            key={scenarioRun}
            scenario={scenario}
            onStartAISearch={() => setView("landing")}
            justSavedListName={justSavedListName}
            onSaveComplete={handleSavedListCardComplete}
            mit={mitOn}
            lastSmartPrompt={submittedPrompt}
            lists={savedLists}
            openListId={openListId}
            onOpenList={setOpenListId}
            onSearchLeads={() => {
              setLastSearch(null);
              setView("manual-search");
            }}
            onSeeOptions={(list) => openPricing(listContext("saved-list", list.name, list.records, false))}
            onBuyList={(list) => openListCheckout(listContext("saved-list", list.name, list.records, false), "saved-lists")}
            onExport={(list) => openExport(list.name, list.records, "saved-lists")}
            initialTab={savedTab}
            wireless={
              wireless
                ? {
                    license: wireless,
                    onCreateEmailCampaign: (list) => {
                      setCampaignList(list);
                      setView("email-campaign");
                    },
                  }
                : undefined
            }
          />
        );

      case "tasks":
        return <TasksView license={wireless ?? "active"} />;

      case "email-campaign":
        return (
          <EmailCampaignView
            key={campaignList?.id ?? "new"}
            lists={savedLists}
            initialList={campaignList}
            onBack={() => { setCampaignList(null); setView("saved-lists"); }}
          />
        );

      case "direct-mail":
        return (
          <DirectMailView
            key={campaignList?.id ?? "new"}
            lists={savedLists}
            initialList={campaignList}
            onBack={() => { setCampaignList(null); setView("saved-lists"); }}
          />
        );

      case "export-config":
        return (
          <ExportConfigView
            listName={exportTarget.listName}
            records={exportTarget.records}
            isFreemium={isFree}
            subscriptionActivating={activating}
            onBack={() => setView(exportTarget.returnTo)}
            onExportStarted={() => {
              setExportToast({ listName: exportTarget.listName, records: exportTarget.records });
              setView(exportTarget.returnTo);
            }}
            onUpgrade={() =>
              openPricing(
                listContext(
                  exportTarget.returnTo === "saved-lists" ? "saved-list" : "manual-search",
                  exportTarget.listName,
                  exportTarget.records,
                  false,
                ),
              )
            }
          />
        );

      case "purchase":
        return (
          <PurchaseView
            listName={listPurchaseContext?.listName ?? submittedPrompt.slice(0, 30)}
            isFreemium={isFree}
            purchaseContext={listPurchaseContext}
            onBack={backFromCheckout}
            onComplete={() => setView("purchase-success")}
            onSubscribe={() => openPricing(listPurchaseContext)}
          />
        );

      case "purchase-success":
        return (
          <PurchaseSuccessView
            listName={listPurchaseContext?.listName}
            recordCount={listPurchaseContext?.resultCount}
            amountPaid={listPurchaseContext?.estimatedPrice}
            onViewList={() => {
              const ctx = listPurchaseContext;
              if (!ctx || ctx.source === "signalfuse-results") {
                setView("results");
                return;
              }
              const existing = savedLists.find((l) => l.name === ctx.listName);
              if (existing) {
                setSavedLists((lists) => lists.map((l) => (l.id === existing.id ? { ...l, purchased: true } : l)));
                setOpenListId(existing.id);
              } else {
                const id = `purchased-${Date.now()}`;
                setSavedLists((lists) => [
                  {
                    id,
                    name: ctx.listName,
                    date: savedListDate(),
                    source: "database",
                    sourceLabel: "US Businesses",
                    records: ctx.resultCount,
                    purchased: true,
                  },
                  ...lists,
                ]);
                setOpenListId(id);
              }
              setView("saved-lists");
            }}
            onNewSearch={() => {
              setLastSearch(null);
              setManualSearchKey((k) => k + 1);
              setView("manual-search");
            }}
          />
        );

      case "subscription-checkout":
        return (
          <SubscriptionCheckoutView
            planId={selectedPlan}
            billing={selectedBilling}
            loading={checkoutReloading}
            paymentOption={paymentOption}
            initialAddons={checkoutInitialAddons}
            onBack={backFromCheckout}
            onComplete={({ billing, monthlyCredits }) => {
              setView(checkoutOrigin.view);
              setListPurchaseContext(null);
              if (isFree) {
                // Freemium → subscription order is verified before access (Figma "Pending order notifications").
                setScenario("freemium-activating");
                setToast({
                  message: "Thank you for your subscription! We're processing your order and activating your subscription.",
                  type: "success",
                });
                return;
              }
              // Annual credits are provided upfront for 12 months plus the 1,000-credit annual bonus (Pro/Team).
              const bonus = billing === "annual" && selectedPlan !== "basic" ? 1000 : 0;
              const credits = billing === "annual" ? monthlyCredits * 12 + bonus : monthlyCredits;
              setCreditsRemaining((c) => c + credits);
              setToast({ message: `${selectedPlan.charAt(0).toUpperCase()}${selectedPlan.slice(1)} ${billing} subscription started.`, type: "success" });
            }}
          />
        );

      case "move-user":
        return (
          <MoveUserView key={moveKey} start={moveStart} />
        );

      case "admin-accounts":
        return (
          <AdminAccountsView
            onOpenAccount={(account) => {
              setAdminAccount(account);
              setView("admin");
            }}
          />
        );

      case "admin":
        return (
          <AdminView
            key={adminAccount.thinkId}
            account={adminAccount.name}
            accountEmail={adminAccount.email}
            onBack={() => setView("admin-accounts")}
            onToast={(message) => setToast({ message, type: "success" })}
          />
        );

      default:
        return null;
    }
  }

  function renderSidebar(inDrawer: boolean) {
    const close = () => inDrawer && setNavOpen(false);
    return (
      <Sidebar
        activeTab={activeTab}
        onTabChange={(t) => { setActiveTab(t); close(); }}
        currentView={view}
        onNavigate={(v) => { handleNavigate(v); close(); }}
        isSubscriber={!isFree}
        subscriptionActivating={activating}
        onPlans={() => { openPricing(); close(); }}
        hasActiveChat={hasActiveSmartSearchConversation}
        adminMode={inAdmin}
        onOpenSettings={() => { mcp.openSettings(mcp.isLive("F") ? "mcp" : "subscription"); close(); }}
        settingsNew={mcp.preset === "F" && mcp.isLive("F")}
        campaignViews={wireless !== null}
      />
    );
  }

  const fabElement = (
    <ScenarioFab
        current={fabCurrent}
        onJump={jumpTo}
        designOptions={[
          {
            id: "onboarding",
            label: "Onboarding (02)",
            value: onboardingOption,
            choices: [{ value: "2", label: "Pop-up" }, { value: "1", label: "Screen" }],
            onChange: (v) => { setOnboardingOption(v as "1" | "2"); writeOption("sg-opt-onboarding", v); },
          },
          {
            id: "loading",
            label: "First-prompt loading (06)",
            value: loadingOption,
            choices: [{ value: "a", label: "A" }, { value: "b", label: "B" }],
            onChange: (v) => { setLoadingOption(v as "a" | "b"); writeOption("sg-opt-loading", v); },
          },
          {
            id: "save",
            label: "Save dialog (3.3)",
            value: saveDialogOption,
            choices: [{ value: "1", label: "Option 1" }, { value: "2", label: "Option 2" }],
            onChange: (v) => { setSaveDialogOption(v as "1" | "2"); writeOption("sg-opt-save", v); },
          },
          {
            id: "payment",
            label: "Checkout payment plan box",
            value: paymentOption,
            choices: [{ value: "a", label: "A" }, { value: "c", label: "C" }, { value: "d", label: "D" }],
            onChange: (v) => { setPaymentOption(v as "a" | "c" | "d"); writeOption("sg-opt-payment-v2", v); },
          },
        ]}
      />
  );

  // 02 · Option 1: the onboarding screen replaces the app until the user picks a database.
  if (welcomeModalOpen && onboardingOption === "1") {
    return (
      <>
        <OnboardingScreen
          onStart={(dataset) => {
            setActiveTab(dataset);
            setWelcomeModalOpen(false);
            setView("landing");
          }}
        />
        {fabElement}
      </>
    );
  }

  // Scenarios button sits second here and above, so its panel stays open when moving between the two.
  return (
    <>
    <div className="flex h-screen w-full overflow-hidden bg-white">
      {/* Desktop: fixed sidebar. Tablet / mobile: slide-in drawer from the hamburger (read-me, responsive rules). */}
      <div className="hidden h-full lg:flex">{renderSidebar(false)}</div>
      {navOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-[rgba(29,41,57,0.6)]" onClick={() => setNavOpen(false)} />
          <div className="absolute inset-y-0 left-0 animate-slide-in-left">{renderSidebar(true)}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Figma S1 checkout: left navigation, no top header (tablet / mobile still get the menu bar) */}
        {view === "subscription-checkout" && (
          <div className="flex h-16 shrink-0 items-center border-b border-g-gray-200 bg-white px-4 lg:hidden">
            <MenuButton onClick={() => setNavOpen(true)} />
          </div>
        )}
        {view !== "subscription-checkout" && <TopHeader
          admin={inAdmin}
          key={movedUser ? "moved-user" : "default"}
          identity={movedUser ? MOVED_USER : undefined}
          onMenu={() => setNavOpen(true)}
          scenario={scenario}
          onScenarioChange={handleScenarioChange}
          promptsRemaining={promptsRemaining}
          freePromptsTotal={freeTotal}
          isFreemium={isFree}
          creditsRemaining={creditsRemaining}
          reservedCredits={reservedCredits}
          onLogout={handleLogout}
          onPlans={() => openPricing()}
          suppressSpotlight={!awarenessCalm}
          creditEducationOpen={creditEducationOpen}
          onCreditEducationDone={() => setCreditEducationOpen(false)}
        />}
        <div className="flex-1 overflow-hidden bg-white relative">
          {/* ResultsView stays mounted to preserve chat state across tab switches */}
          {hasActiveSmartSearchConversation && (
            <div className={`absolute inset-0 ${view === "results" ? "" : "hidden"}`}>
              <ResultsView
                scenario={scenario}
                prompt={submittedPrompt}
                promptsRemaining={promptsRemaining}
                freePromptsTotal={freeTotal}
                creditsRemaining={creditsRemaining}
                reservedCredits={reservedCredits}
                showCreditCoach={false}
                onDismissCreditCoach={() => setCreditCoachSeen(true)}
                onBack={() => setView("landing")}
                onManualSearch={() => setView("manual-search")}
                onNewChat={handleNewChat}
                onHistory={() => setHistoryOpen(true)}
                onPurchaseList={(resultCount) => {
                  const ctx = buildListPurchaseContext(submittedPrompt, resultCount);
                  if (activating) openListCheckout(ctx, "results");
                  else openPricing({ ...ctx, recommendBuyList: true });
                }}
                onBuyCredits={() => {
                  setListPurchaseContext(null);
                  setCheckoutOrigin({ view: "results", fromPricing: false });
                  setView("purchase");
                }}
                onPlans={() => openPricing()}
                onSave={handleSaveList}
                onFeedback={handleFeedback}
                onFollowUp={handleFollowUp}
                skipAnimation={skipAnimation}
                freePromptsJustExhausted={freePromptsJustExhausted}
                loadingOption={loadingOption}
                active={view === "results"}
              />
            </div>
          )}
          {view !== "results" && renderContent()}
        </div>
      </div>

      {historyOpen && (
        <HistoryDrawer
          isFreemium={isFree}
          onClose={() => setHistoryOpen(false)}
          onUpgrade={() => { setHistoryOpen(false); openPricing(); }}
          onSelectHistory={(prompt) => {
            setHistoryOpen(false);
            setSkipAnimation(true);
            // Opening history is an active conversation — indicator ON immediately.
            beginSmartSearchConversation(prompt);
            setSearchDataset(inferSearchDataset(prompt));
            setFreePromptsJustExhausted(false);
            setView("results");
          }}
        />
      )}

      {feedbackModalOpen && (
        <FeedbackModal
          onClose={() => setFeedbackModalOpen(false)}
          onSubmit={() => setFeedbackModalOpen(false)}
        />
      )}

      {creditConfirmOpen && (
        <CreditConfirmModal
          credits={creditsRemaining}
          onConfirm={() => {
            setCreditConfirmOpen(false);
            doSubmitPrompt(pendingPrompt);
          }}
          onCancel={() => {
            setCreditConfirmOpen(false);
            setPendingPrompt("");
          }}
        />
      )}

      {saveListModalOpen && (
        <SaveListModal
          searchDataset={searchDataset}
          navDataset={activeTab}
          isFirstSave={!hasCompletedSavedListEducation()}
          defaultName={searchScenarioName(submittedPrompt)}
          option={saveDialogOption}
          onConfirm={confirmSaveList}
          onCancel={() => setSaveListModalOpen(false)}
        />
      )}

      {saveCoachOpen && (
        <SaveListEducationTour onComplete={completeSavedListEducation} />
      )}

      {/* MIT · "What next?" waits for the first-save tour, so the two never overlap. */}
      {postSavePhase === "next-actions" && pendingPostSave && !saveCoachOpen ? (
        <PostSaveNextActionsModal
          list={pendingPostSave}
          initialSelected={postSaveSelectedAction}
          onSkip={() => finishPostSaveJourney()}
          onProceed={async (action) => {
            setPostSaveSelectedAction(action);
            // Brief prepare state so Proceed can show loading without duplicate launches.
            await new Promise((res) => window.setTimeout(res, 280));
            const list = pendingPostSave;
            switch (action) {
              case "export":
                finishPostSaveJourney();
                openExport(list.name, list.records, "saved-lists");
                return;
              case "email":
              case "direct-mail":
                finishPostSaveJourney();
                setCampaignList(savedLists.find((l) => l.id === list.id) ?? null);
                setView(action === "email" ? "email-campaign" : "direct-mail");
                return;
              case "request-call":
                setPostSavePhase("request-call");
                return;
              case "alerts":
                setPostSavePhase("alert-settings");
                return;
            }
          }}
        />
      ) : null}

      {postSavePhase === "alert-settings" && pendingPostSave ? (
        <NewLeadsSettingsModal
          listName={pendingPostSave.name}
          initialMode={alertSettingsDraft?.mode ?? "automatic"}
          initialEmails={alertSettingsDraft?.emails ?? []}
          initialDraftEmail={alertSettingsDraft?.draftEmail ?? ""}
          onBack={(draft) => {
            setAlertSettingsDraft(draft);
            setPostSaveSelectedAction("alerts");
            setPostSavePhase("next-actions");
          }}
          onCancel={() => finishPostSaveJourney()}
          onSave={async (config) => {
            await new Promise((res) => window.setTimeout(res, 700));
            const list = pendingPostSave;
            if (config.mode === "off") {
              finishPostSaveJourney();
              return;
            }
            setListAlertSettings((prev) => ({ ...prev, [list.id]: config }));
            setToast({ message: `New-lead alerts are on for “${list.name}”.`, type: "success" });
            finishPostSaveJourney();
          }}
        />
      ) : null}

      {postSavePhase === "request-call" && pendingPostSave ? (
        <TalkToSalesModal topic="general" onClose={() => finishPostSaveJourney()} />
      ) : null}

      {creditEducationOpen && (
        <CreditBalanceEducationTour onComplete={() => setCreditEducationOpen(false)} />
      )}

      {milestoneModalOpen && (
        <CreditMilestoneModal
          freePromptsTotal={freeTotal}
          credits={creditsRemaining}
          onContinue={() => { setMilestoneModalOpen(false); setCreditEducationOpen(true); }}
          onViewBalance={() => { setMilestoneModalOpen(false); setCreditEducationOpen(true); }}
        />
      )}

      {welcomeModalOpen && (
        <WelcomeModal
          isSubscriber={!isFree}
          onGetStarted={() => setWelcomeModalOpen(false)}
        />
      )}

      {pricingOpen && (
        <PricingSheet onClosed={() => setPricingOpen(false)}>
          {(close) => (
            <PlansView
              purchaseContext={listPurchaseContext}
              onBack={close}
              inCheckoutPlan={view === "subscription-checkout" ? selectedPlan : null}
              onContinueCheckout={close}
              onSelectPlan={(planId, billing) => {
                setSelectedPlan(planId);
                setSelectedBilling(billing);
                if (view === "subscription-checkout") {
                  // Already in checkout: keep where it started, reload for the new plan.
                  setCheckoutReloading(true);
                } else {
                  setCheckoutOrigin({ view, fromPricing: true });
                }
                setPricingOpen(false);
                setView("subscription-checkout");
              }}
              onSearchLeads={() => {
                // Build my list → Search for leads; See options there recommends Buy list.
                close();
                setListPurchaseContext(null);
                setLastSearch(null);
                setBuildListIntent(true);
                setManualSearchKey((k) => k + 1);
                setView("manual-search");
              }}
              onBuyListCheckout={() => {
                setCheckoutOrigin({ view, fromPricing: true });
                setPricingOpen(false);
                setView("purchase");
              }}
              hideOptionSwitcher
              salesConfirmInline
              scrollHint
              fixedOption="b3"
              fixedGroupStyle="sections"
            />
          )}
        </PricingSheet>
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* ── MCP connector awareness ── */}
      {mcp.settingsOpen && (
        <SettingsSheet
          renderUpgrade={(closeDrawer) => (
            /* S6 / 02 — Pricing inside the same Settings drawer */
            <PlansView
              purchaseContext={null}
              onBack={closeDrawer}
              onSelectPlan={(planId, billing) => {
                setSelectedPlan(planId);
                setSelectedBilling(billing);
                setCheckoutOrigin({ view, fromPricing: true, fromSettings: true });
                mcp.closeSettings();
                setView("subscription-checkout");
              }}
              onSearchLeads={() => {
                mcp.closeSettings();
                setListPurchaseContext(null);
                setLastSearch(null);
                setBuildListIntent(true);
                setManualSearchKey((k) => k + 1);
                setView("manual-search");
              }}
              hideOptionSwitcher
              salesConfirmInline
              scrollHint
              fixedOption="b3"
              fixedGroupStyle="sections"
            />
          )}
        />
      )}
      {exportToast && <ExportStartedToast {...exportToast} onClose={() => setExportToast(null)} />}
      <McpWhatsNewCard suppressed={!awarenessCalm} />
    </div>
    {/* MIT only: help widget mock and the services confirmation. */}
    {mitOn && <KnowledgeHub />}
    {fabElement}
    </>
  );
}
