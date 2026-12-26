import { useEffect, useState } from "react";
import {
  detectPWAInstallGuideMode,
  isIOSUserAgent,
  type PWAInstallGuideMode,
} from "../lib/pwa-install-helpers";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PWAInstallSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isInIframe: boolean;
  isIOS: boolean;
  guideMode: PWAInstallGuideMode;
  lastError: string | null;
}

const listeners = new Set<() => void>();
let initialized = false;

function detectIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectIsInIframe(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function getInitialSnapshot(): PWAInstallSnapshot {
  if (typeof window === "undefined") {
    return {
      deferredPrompt: null,
      isInstalled: false,
      isInIframe: false,
      isIOS: false,
      guideMode: "generic",
      lastError: null,
    };
  }
  const userAgent = window.navigator.userAgent || "";
  const maxTouchPoints = window.navigator.maxTouchPoints || 0;
  const isStandalone = detectIsStandalone();
  const isInIframe = detectIsInIframe();
  return {
    deferredPrompt: null,
    isInstalled: isStandalone,
    isInIframe,
    isIOS: isIOSUserAgent(userAgent, maxTouchPoints),
    guideMode: detectPWAInstallGuideMode({
      userAgent,
      isStandalone,
      isInIframe,
      maxTouchPoints,
    }),
    lastError: null,
  };
}

let state: PWAInstallSnapshot = getInitialSnapshot();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function setState(patch: Partial<PWAInstallSnapshot>) {
  state = { ...state, ...patch };
  emit();
}

/**
 * Registers global beforeinstallprompt, appinstalled, and display-mode listeners once
 * at module startup so early Chromium install events are never missed before React mounts.
 */
export function initPWAInstallListener(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  state = getInitialSnapshot();

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    event.preventDefault();
    setState({
      deferredPrompt: event as BeforeInstallPromptEvent,
      lastError: null,
    });
  });

  window.addEventListener("appinstalled", () => {
    setState({
      isInstalled: true,
      deferredPrompt: null,
      lastError: null,
    });
  });

  const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
  if (mediaQuery?.addEventListener) {
    mediaQuery.addEventListener("change", (ev) => {
      if (ev.matches) {
        setState({ isInstalled: true, deferredPrompt: null });
      }
    });
  }
}

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState<PWAInstallSnapshot>(() => {
    initPWAInstallListener();
    return state;
  });

  useEffect(() => {
    initPWAInstallListener();
    const handleChange = () => setSnapshot(state);
    listeners.add(handleChange);
    // Sync immediately in case an event fired between render and effect commit
    setSnapshot(state);
    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  const install = async (): Promise<"accepted" | "dismissed" | "unavailable" | "error"> => {
    const promptEvent = state.deferredPrompt;
    if (!promptEvent) {
      return "unavailable";
    }
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      // Chromium allows calling prompt() only once per event instance
      if (outcome === "accepted") {
        setState({ isInstalled: true, deferredPrompt: null, lastError: null });
        return "accepted";
      }
      setState({ deferredPrompt: null, lastError: null });
      return "dismissed";
    } catch (err) {
      setState({
        deferredPrompt: null,
        lastError: err instanceof Error ? err.message : "Install prompt failed.",
      });
      return "error";
    }
  };

  return {
    isInstallable: !!snapshot.deferredPrompt,
    isInstalled: snapshot.isInstalled,
    isInIframe: snapshot.isInIframe,
    isIOS: snapshot.isIOS,
    guideMode: snapshot.guideMode,
    lastError: snapshot.lastError,
    install,
  };
}
