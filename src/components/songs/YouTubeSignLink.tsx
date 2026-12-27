import type { Locale } from "../../types/bible";
import { sanitizeSafeExternalUrl } from "../../lib/songs-details";

interface YouTubeSignLinkProps {
  url: string | null | undefined;
  locale: Locale;
  testId?: string;
}

export function YouTubeSignLink({ url, locale, testId }: YouTubeSignLinkProps) {
  const safeUrl = sanitizeSafeExternalUrl(url);
  if (!safeUrl) return null;
  const isMl = locale === "ml";
  const label = isMl ? "YouTube-ൽ കേൾക്കുക" : "Listen on YouTube";

  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title="YouTube"
      data-testid={testId}
      className="inline-flex h-9 items-center justify-center rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-[#13233B] px-2.5 shadow-2xs hover:border-[#FF0000]/50 hover:bg-[#FFF5F5] dark:hover:bg-[#FF0000]/12 hover:scale-[1.03] active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF0000]"
    >
      <svg
        viewBox="0 0 28 20"
        className="h-5 w-7 shrink-0"
        aria-hidden="true"
      >
        <rect x="0.5" y="0.5" width="27" height="19" rx="5.5" fill="#FF0000" />
        <path d="M11.5 6.2L18.4 10L11.5 13.8V6.2Z" fill="#FFFFFF" />
      </svg>
    </a>
  );
}
