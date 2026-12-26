export type PWAInstallGuideMode =
  | "iframe"
  | "ios-safari"
  | "ios-other"
  | "android-chromium"
  | "desktop-chromium"
  | "desktop-safari"
  | "firefox"
  | "generic";

export interface PWAEnvironment {
  userAgent: string;
  isStandalone: boolean;
  isInIframe: boolean;
  maxTouchPoints?: number;
}

export interface PWAInstallGuideContent {
  title: string;
  subtitle: string;
  steps: string[];
  showCopyUrl: boolean;
  note?: string;
}

export function isIOSUserAgent(userAgent: string, maxTouchPoints = 0): boolean {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return true;
  // iPadOS 13+ reports Macintosh in UA with multi-touch points
  return /macintosh/.test(ua) && maxTouchPoints > 1;
}

export function detectPWAInstallGuideMode(env: PWAEnvironment): PWAInstallGuideMode {
  const ua = env.userAgent.toLowerCase();

  if (env.isInIframe) {
    return "iframe";
  }

  if (isIOSUserAgent(ua, env.maxTouchPoints)) {
    const isOtherIOSBrowser = /crios|fxios|edgios|opios|chrome/.test(ua);
    return isOtherIOSBrowser ? "ios-other" : "ios-safari";
  }

  const isAndroid = /android/.test(ua);
  const isFirefox = /firefox|fxios/.test(ua);
  const isChromium = /edg|chrome|chromium|crios|opr|opera|brave|samsungbrowser/.test(ua);
  const isDesktopSafari = /safari/.test(ua) && !isChromium && !isAndroid && !isFirefox;

  if (isFirefox) return "firefox";
  if (isAndroid && isChromium) return "android-chromium";
  if (isChromium) return "desktop-chromium";
  if (isDesktopSafari) return "desktop-safari";

  return "generic";
}

export function getPWAInstallGuideContent(
  mode: PWAInstallGuideMode,
  locale: "en" | "ml"
): PWAInstallGuideContent {
  if (locale === "ml") {
    switch (mode) {
      case "iframe":
        return {
          title: "ബ്രൗസറിൽ തുറന്ന് ഇൻസ്റ്റാൾ ചെയ്യുക",
          subtitle: "പ്രിവ്യൂ ഫ്രെയിമിനുള്ളിൽ നിന്ന് ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യാൻ ബ്രൗസറുകൾ അനുവദിക്കുന്നില്ല.",
          steps: [
            "താഴെയുള്ള ആപ്പ് ലിങ്ക് കോപ്പി ചെയ്യുക.",
            "Chrome, Edge അല്ലെങ്കിൽ Safari-യിൽ ഒരു പുതിയ ടാബ് തുറന്ന് ലിങ്ക് പേസ്റ്റ് ചെയ്യുക.",
            "തുറന്ന പേജിൽ വീണ്ടും 'Install' അമർത്തുകയോ ബ്രൗസർ മെനുവിൽ 'Add to Home screen' തിരഞ്ഞെടുക്കുകയോ ചെയ്യുക.",
          ],
          showCopyUrl: true,
        };
      case "ios-safari":
        return {
          title: "iPhone / iPad-ൽ ഇൻസ്റ്റാൾ ചെയ്യുക",
          subtitle: "Safari വഴി ഹോം സ്ക്രീനിൽ ചേർത്താൽ ഇന്റർനെറ്റ് ഇല്ലാതെ വായിക്കാം.",
          steps: [
            "Safari ടൂൾബാറിലെ Share (പങ്കിടുക) ബട്ടൺ അമർത്തുക.",
            "താഴേക്ക് സ്ക്രോൾ ചെയ്ത് 'Add to Home Screen' തിരഞ്ഞെടുക്കുക.",
            "മുകളിലുള്ള 'Add' അമർത്തുക.",
          ],
          showCopyUrl: false,
        };
      case "ios-other":
        return {
          title: "iOS-ൽ ഇൻസ്റ്റാൾ ചെയ്യാൻ Safari ഉപയോഗിക്കുക",
          subtitle: "iPhone / iPad-ൽ വെബ് ആപ്പുകൾ ഹോം സ്ക്രീനിൽ ചേർക്കാൻ Safari-യാണ് ഏറ്റവും എളുപ്പമുള്ള വഴി.",
          steps: [
            "താഴെയുള്ള ആപ്പ് ലിങ്ക് കോപ്പി ചെയ്യുക.",
            "Safari തുറന്ന് ആ ലിങ്ക് പേസ്റ്റ് ചെയ്യുക.",
            "Share ബട്ടൺ → 'Add to Home Screen' → 'Add' അമർത്തുക.",
          ],
          showCopyUrl: true,
        };
      case "android-chromium":
        return {
          title: "Android-ൽ ഇൻസ്റ്റാൾ ചെയ്യുക",
          subtitle: "ഓഫ്‌ലൈൻ വായനയ്ക്കായി SBN BIBLE ഫോണിൽ ആപ്പായി ചേർക്കുക.",
          steps: [
            "ബ്രൗസറിന്റെ മുകളിലെ വലതുവശത്തുള്ള മെനു (⋮) അമർത്തുക.",
            "'Install app' അല്ലെങ്കിൽ 'Add to Home screen' തിരഞ്ഞെടുക്കുക.",
            "കൺഫേം ചെയ്യാൻ 'Install' അമർത്തുക.",
          ],
          showCopyUrl: false,
          note: "ഈ ഓപ്ഷൻ കാണുന്നില്ലെങ്കിൽ 'Desktop site' ഓഫാക്കി പേജ് റീലോഡ് ചെയ്യുക.",
        };
      case "desktop-chromium":
        return {
          title: "കമ്പ്യൂട്ടറിൽ ഇൻസ്റ്റാൾ ചെയ്യുക",
          subtitle: "SBN BIBLE ഒരു പ്രത്യേക വിൻഡോയിൽ ഓഫ്‌ലൈൻ സൗകര്യത്തോടെ ഉപയോഗിക്കാം.",
          steps: [
            "അഡ്രസ് ബാറിന്റെ വലതുവശത്തുള്ള Install ഐക്കൺ ക്ലിക്ക് ചെയ്യുക.",
            "അല്ലെങ്കിൽ ബ്രൗസർ മെനു (⋮) → 'Save and share' / 'Apps' → 'Install SBN BIBLE' തിരഞ്ഞെടുക്കുക.",
            "'Install' അമർത്തുക.",
          ],
          showCopyUrl: false,
        };
      case "desktop-safari":
        return {
          title: "Mac-ൽ ഇൻസ്റ്റാൾ ചെയ്യുക",
          subtitle: "Safari-യിലൂടെ Dock-ൽ ആപ്പായി ചേർക്കാം.",
          steps: [
            "Safari മെനുവിൽ 'File' → 'Add to Dock...' തിരഞ്ഞെടുക്കുക.",
            "പേര് പരിശോധിച്ച് 'Add' ക്ലിക്ക് ചെയ്യുക.",
          ],
          showCopyUrl: false,
        };
      case "firefox":
        return {
          title: "Firefox-ൽ ആപ്പായി ചേർക്കുക",
          subtitle: "Desktop Firefox നേരിട്ടുള്ള PWA ഇൻസ്റ്റാൾ പിന്തുണയ്ക്കുന്നില്ല.",
          steps: [
            "മികച്ച ഇൻസ്റ്റാൾ അനുഭവത്തിനായി Chrome അല്ലെങ്കിൽ Edge ഉപയോഗിക്കുക.",
            "താഴെയുള്ള ലിങ്ക് കോപ്പി ചെയ്ത് Chrome/Edge-ൽ തുറന്ന് 'Install' അമർത്തുക.",
          ],
          showCopyUrl: true,
        };
      default:
        return {
          title: "SBN BIBLE ഇൻസ്റ്റാൾ ചെയ്യുക",
          subtitle: "ഓഫ്‌ലൈൻ വായനയ്ക്കായി നിങ്ങളുടെ ഉപകരണത്തിൽ ആപ്പായി ചേർക്കുക.",
          steps: [
            "ബ്രൗസർ മെനു തുറക്കുക.",
            "'Install app' അല്ലെങ്കിൽ 'Add to Home Screen' തിരഞ്ഞെടുക്കുക.",
          ],
          showCopyUrl: true,
        };
    }
  }

  switch (mode) {
    case "iframe":
      return {
        title: "Open in Browser to Install",
        subtitle: "Browsers block app installation when opened inside a preview frame.",
        steps: [
          "Copy the app link below.",
          "Open a new tab in Chrome, Edge, or Safari and paste the link.",
          "Tap Install again (or use your browser menu → Add to Home screen).",
        ],
        showCopyUrl: true,
      };
    case "ios-safari":
      return {
        title: "Install SBN BIBLE on iOS",
        subtitle: "Add SBN BIBLE to your Home Screen for full-screen offline reading.",
        steps: [
          "Tap the Share button in the Safari toolbar.",
          "Scroll down and tap 'Add to Home Screen'.",
          "Tap 'Add' in the top right corner.",
        ],
        showCopyUrl: false,
      };
    case "ios-other":
      return {
        title: "Install Using Safari on iOS",
        subtitle: "On iPhone and iPad, Safari gives the most reliable Home Screen install.",
        steps: [
          "Copy the app link below.",
          "Open Safari and paste the link.",
          "Tap Share → 'Add to Home Screen' → 'Add'.",
        ],
        showCopyUrl: true,
      };
    case "android-chromium":
      return {
        title: "Install on Android",
        subtitle: "Add SBN BIBLE to your phone for quick offline Bible and songs access.",
        steps: [
          "Tap the browser menu button (⋮) in the top right corner.",
          "Tap 'Install app' or 'Add to Home screen'.",
          "Confirm by tapping 'Install'.",
        ],
        showCopyUrl: false,
        note: "If you don't see it, make sure you are not in Incognito/private mode and reload once.",
      };
    case "desktop-chromium":
      return {
        title: "Install on Desktop",
        subtitle: "Run SBN BIBLE as a standalone app with offline Bible and songs.",
        steps: [
          "Click the Install icon on the right side of the browser address bar.",
          "Or open the browser menu (⋮) → 'Cast, save, and share' / 'Apps' → 'Install SBN BIBLE'.",
          "Click 'Install' to confirm.",
        ],
        showCopyUrl: false,
      };
    case "desktop-safari":
      return {
        title: "Install on Mac",
        subtitle: "Add SBN BIBLE to your Dock from Safari.",
        steps: [
          "Open the Safari menu bar and click File → 'Add to Dock...'.",
          "Confirm the name and click 'Add'.",
        ],
        showCopyUrl: false,
      };
    case "firefox":
      return {
        title: "Install with Chrome or Edge",
        subtitle: "Desktop Firefox does not currently show an automatic app install prompt.",
        steps: [
          "Copy the app link below.",
          "Open it in Chrome, Edge, or Safari and select Install / Add to Dock.",
        ],
        showCopyUrl: true,
      };
    default:
      return {
        title: "Install SBN BIBLE",
        subtitle: "Add SBN BIBLE to your device for offline Bible and songs access.",
        steps: [
          "Open your browser's menu.",
          "Choose 'Install app' or 'Add to Home Screen'.",
        ],
        showCopyUrl: true,
      };
  }
}
