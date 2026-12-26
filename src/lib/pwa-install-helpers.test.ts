import test from "node:test";
import assert from "node:assert/strict";
import {
  detectPWAInstallGuideMode,
  getPWAInstallGuideContent,
  isIOSUserAgent,
} from "./pwa-install-helpers";

test("isIOSUserAgent detects iPhone, iPad, iPod, and touch-enabled iPadOS Macintosh UA", () => {
  assert.equal(isIOSUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), true);
  assert.equal(isIOSUserAgent("Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)"), true);
  assert.equal(isIOSUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5), true);
  assert.equal(isIOSUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0), false);
  assert.equal(isIOSUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8)"), false);
});

test("detectPWAInstallGuideMode prioritizes iframe over platform", () => {
  const mode = detectPWAInstallGuideMode({
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0.0.0 Mobile Safari/537.36",
    isStandalone: false,
    isInIframe: true,
  });
  assert.equal(mode, "iframe");
});

test("detectPWAInstallGuideMode classifies iOS Safari vs iOS Chrome", () => {
  assert.equal(
    detectPWAInstallGuideMode({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1",
      isStandalone: false,
      isInIframe: false,
    }),
    "ios-safari"
  );
  assert.equal(
    detectPWAInstallGuideMode({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1",
      isStandalone: false,
      isInIframe: false,
    }),
    "ios-other"
  );
});

test("detectPWAInstallGuideMode classifies Android Chrome, Desktop Chrome, Desktop Safari, and Firefox", () => {
  assert.equal(
    detectPWAInstallGuideMode({
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36",
      isStandalone: false,
      isInIframe: false,
    }),
    "android-chromium"
  );
  assert.equal(
    detectPWAInstallGuideMode({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
      isStandalone: false,
      isInIframe: false,
    }),
    "desktop-chromium"
  );
  assert.equal(
    detectPWAInstallGuideMode({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15",
      isStandalone: false,
      isInIframe: false,
    }),
    "desktop-safari"
  );
  assert.equal(
    detectPWAInstallGuideMode({
      userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0",
      isStandalone: false,
      isInIframe: false,
    }),
    "firefox"
  );
});

test("getPWAInstallGuideContent returns EN and ML instructions with copy URL where needed", () => {
  const iframeEn = getPWAInstallGuideContent("iframe", "en");
  assert.equal(iframeEn.showCopyUrl, true);
  assert.ok(iframeEn.steps.length >= 2);

  const iosMl = getPWAInstallGuideContent("ios-safari", "ml");
  assert.equal(iosMl.showCopyUrl, false);
  assert.ok(iosMl.title.includes("iPhone"));

  const androidEn = getPWAInstallGuideContent("android-chromium", "en");
  assert.ok(androidEn.steps.some((s) => s.includes("Install app")));
});
