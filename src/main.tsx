import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary.tsx";
import { initScriptureServiceWorker } from "./lib/pwa-scripture-cache.ts";
import { initPWAInstallListener } from "./hooks/usePWAInstall.ts";
import { tryAutoReloadOnceForStaleChunk } from "./lib/lazy-import.ts";
import { isGoogleMapsJsQuotaErrorMessage } from "./lib/maps-grounding.ts";
import "./index.css";

// Automatically recover once if the browser holds stale Vite dep hashes or outdated chunks
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  tryAutoReloadOnceForStaleChunk();
});

// Global Maps Platform quota & auth listeners at module root before render
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
};
const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  const msg = args.map((a) => String(a)).join(" ");
  if (isGoogleMapsJsQuotaErrorMessage(msg)) {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  }
};

initPWAInstallListener();

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

const scheduleSwInit = () => {
  if ("requestIdleCallback" in window && typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => initScriptureServiceWorker(), { timeout: 4000 });
  } else {
    window.setTimeout(() => initScriptureServiceWorker(), 2500);
  }
};
if (document.readyState === "complete") {
  scheduleSwInit();
} else {
  window.addEventListener("load", scheduleSwInit, { once: true });
}
