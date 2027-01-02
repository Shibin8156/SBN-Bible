import { useId } from "react";

function useSvgPrefix(name: string): string {
  const raw = useId();
  return `${name}-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function ReadIcon3D() {
  const p = useSvgPrefix("rt-read");
  return (
    <svg
      className="rt-svg rt-svg-read"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${p}-cover`} x1="4" y1="8" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="55%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id={`${p}-cover-edge`} x1="18" y1="24" x2="18" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id={`${p}-page-l`} x1="6" y1="8" x2="18" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#eef2ff" />
          <stop offset="100%" stopColor="#c7d2fe" />
        </linearGradient>
        <linearGradient id={`${p}-page-r`} x1="30" y1="8" x2="18" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="68%" stopColor="#e0e7ff" />
          <stop offset="100%" stopColor="#a5b4fc" />
        </linearGradient>
        <linearGradient id={`${p}-gold`} x1="15" y1="22" x2="21" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${p}-sheen`} x1="7" y1="9" x2="17" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${p}-sh`} x="0" y="2" width="36" height="34" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2.5" stdDeviation="1.6" floodColor="#1e3a8a" floodOpacity="0.38" />
        </filter>
      </defs>

      <g filter={`url(#${p}-sh)`}>
        {/* Extruded 3D hardcover base */}
        <path
          d="M3.5 14.2c0-1.1.85-2 1.95-2.05L18 11.4l12.55.75c1.1.05 1.95.95 1.95 2.05v12.3c0 1.05-.8 1.9-1.85 1.98L18 29.8 5.35 28.48c-1.05-.08-1.85-.93-1.85-1.98V14.2Z"
          fill={`url(#${p}-cover-edge)`}
        />
        <path
          d="M3.5 12.2c0-1.1.85-2 1.95-2.05L18 9.4l12.55.75c1.1.05 1.95.95 1.95 2.05v12.2c0 1.05-.8 1.9-1.85 1.98L18 27.6 5.35 26.38c-1.05-.08-1.85-.93-1.85-1.98V12.2Z"
          fill={`url(#${p}-cover)`}
        />

        {/* Cream page stack thickness */}
        <path
          d="M5.6 22.8c4.4-1.2 8.9-.6 12.4 2.1 3.5-2.7 8-3.3 12.4-2.1v2.1c-4.4-.9-8.9-.1-12.4 2.3-3.5-2.4-8-3.2-12.4-2.3v-2.1Z"
          fill="#dbeafe"
        />

        {/* Left open page (animated wing) */}
        <g className="rt-part-page-l">
          <path
            d="M18 10.6c-3.7-2.7-8.4-3.3-12.5-2-.65.2-1.1.8-1.1 1.48v12.3c0 .8.76 1.4 1.54 1.2 4-.98 8.4-.3 12.06 2.12V10.6Z"
            fill={`url(#${p}-page-l)`}
          />
          <path d="M7.6 12.3c2.4-.5 4.9-.3 7.2.6" stroke="#60a5fa" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.65" />
          <path d="M7.6 15.6c2.6-.5 5.3-.3 7.6.7" stroke="#60a5fa" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.55" />
          <path d="M7.6 18.9c2.1-.4 4.3-.2 6.2.5" stroke="#60a5fa" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.42" />
          <path
            d="M5.5 9.8c3.6-1 7.6-.6 11 1.5L12 18 5.5 14V9.8Z"
            fill={`url(#${p}-sheen)`}
          />
        </g>

        {/* Right open page (animated wing) */}
        <g className="rt-part-page-r">
          <path
            d="M18 10.6c3.7-2.7 8.4-3.3 12.5-2 .65.2 1.1.8 1.1 1.48v12.3c0 .8-.76 1.4-1.54 1.2-4-.98-8.4-.3-12.06 2.12V10.6Z"
            fill={`url(#${p}-page-r)`}
          />
          <path d="M28.4 12.3c-2.4-.5-4.9-.3-7.2.6" stroke="#6366f1" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.65" />
          <path d="M28.4 15.6c-2.6-.5-5.3-.3-7.6.7" stroke="#6366f1" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.55" />
          <path d="M28.4 18.9c-2.1-.4-4.3-.2-6.2.5" stroke="#6366f1" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.42" />
        </g>

        {/* Center spine highlight */}
        <path d="M18 10.5v15.4" stroke="#93c5fd" strokeWidth="1.15" strokeLinecap="round" strokeOpacity="0.9" />

        {/* Gold bookmark ribbon */}
        <g className="rt-part-ribbon">
          <path
            d="M15.9 23.6h4.2v7.2c0 .4-.46.63-.78.38L18 30.05l-1.32 1.13c-.32.25-.78.02-.78-.38v-7.2Z"
            fill={`url(#${p}-gold)`}
          />
          <path d="M16.65 24.4v4.9" stroke="#fef3c7" strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.7" />
        </g>
      </g>
    </svg>
  );
}

export function ListenIcon3D({ speaking, loading }: { speaking?: boolean; loading?: boolean }) {
  const p = useSvgPrefix("rt-listen");

  if (loading) {
    return (
      <svg className="rt-svg rt-svg-listen-loading" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${p}-spin`} x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#c4b5fd" />
            <stop offset="50%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
          <radialGradient id={`${p}-orb`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#f5d0fe" />
            <stop offset="55%" stopColor="#9333ea" />
            <stop offset="100%" stopColor="#4c1d95" />
          </radialGradient>
        </defs>
        <circle cx="18" cy="18" r="13" stroke="currentColor" strokeOpacity="0.18" strokeWidth="3.2" />
        <g className="rt-part-orbit">
          <path
            d="M18 5a13 13 0 0 1 12.2 8.55"
            stroke={`url(#${p}-spin)`}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
        <circle cx="18" cy="18" r="6.5" fill={`url(#${p}-orb)`} />
        <ellipse cx="15.8" cy="15.6" rx="2.4" ry="1.4" transform="rotate(-25 15.8 15.6)" fill="#ffffff" fillOpacity="0.7" />
      </svg>
    );
  }

  if (speaking) {
    return (
      <svg className="rt-svg rt-svg-listen-stop" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={`${p}-stop-top`} x1="9" y1="8" x2="27" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffe4e6" />
            <stop offset="28%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
          <linearGradient id={`${p}-stop-edge`} x1="18" y1="22" x2="18" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#be123c" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
        </defs>
        <circle className="rt-part-ripple" cx="18" cy="18" r="11" stroke="#fecdd3" strokeWidth="2" strokeOpacity="0.75" />
        <circle className="rt-part-ripple rt-part-ripple-2" cx="18" cy="18" r="11" stroke="#fda4af" strokeWidth="1.6" strokeOpacity="0.5" />
        <rect x="10.5" y="12.5" width="15" height="15" rx="4.2" fill={`url(#${p}-stop-edge)`} />
        <rect x="10.5" y="9.5" width="15" height="15" rx="4.2" fill={`url(#${p}-stop-top)`} />
        <rect x="12.6" y="11.2" width="10.8" height="3.2" rx="1.6" fill="#ffffff" fillOpacity="0.55" />
      </svg>
    );
  }

  return (
    <svg className="rt-svg rt-svg-listen" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}-band`} x1="6" y1="6" x2="30" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="40%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#5b21b6" />
        </linearGradient>
        <linearGradient id={`${p}-cup`} x1="8" y1="16" x2="16" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="48%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
        <linearGradient id={`${p}-cup-r`} x1="20" y1="16" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f0abfc" />
          <stop offset="48%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#3b0764" />
        </linearGradient>
        <filter id={`${p}-sh`} x="1" y="2" width="34" height="33" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2.5" stdDeviation="1.5" floodColor="#4c1d95" floodOpacity="0.35" />
        </filter>
      </defs>

      <g filter={`url(#${p}-sh)`}>
        {/* Outer stereo soundwave bars */}
        <g className="rt-part-wave-l">
          <rect x="2.7" y="18.2" width="2.1" height="7" rx="1.05" fill="#c084fc" />
        </g>
        <g className="rt-part-wave-r">
          <rect x="31.2" y="18.2" width="2.1" height="7" rx="1.05" fill="#e879f9" />
        </g>

        {/* Padded 3D headband */}
        <path
          d="M8.8 20.5v-3.2C8.8 11.4 12.92 6.8 18 6.8s9.2 4.6 9.2 10.5v3.2"
          stroke={`url(#${p}-band)`}
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        {/* Specular highlight on headband */}
        <path
          d="M11.6 11.4c1.7-2 3.95-3.15 6.4-3.15 2.05 0 3.95.8 5.45 2.2"
          stroke="#f5f3ff"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeOpacity="0.78"
        />

        {/* Left 3D earcup */}
        <rect x="6.5" y="16.5" width="7.2" height="12" rx="3.4" fill={`url(#${p}-cup)`} />
        <rect x="11.2" y="18" width="2.6" height="9" rx="1.3" fill="#2e1065" fillOpacity="0.55" />
        <ellipse cx="9.2" cy="19.6" rx="1.4" ry="2.2" fill="#fdf4ff" fillOpacity="0.58" />

        {/* Right 3D earcup */}
        <rect x="22.3" y="16.5" width="7.2" height="12" rx="3.4" fill={`url(#${p}-cup-r)`} />
        <rect x="22.2" y="18" width="2.6" height="9" rx="1.3" fill="#2e1065" fillOpacity="0.55" />
        <ellipse cx="26.8" cy="19.6" rx="1.4" ry="2.2" fill="#fdf4ff" fillOpacity="0.58" />
      </g>
    </svg>
  );
}

export function SearchIcon3D({ open }: { open?: boolean }) {
  const p = useSvgPrefix("rt-search");

  if (open) {
    return (
      <svg className="rt-svg rt-svg-search-close" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={`${p}-orb`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#fff1f2" />
            <stop offset="35%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#be123c" />
          </radialGradient>
        </defs>
        <circle cx="18" cy="19.8" r="11.2" fill="#881337" fillOpacity="0.55" />
        <circle cx="18" cy="17.2" r="11.2" fill={`url(#${p}-orb)`} />
        <ellipse cx="14.2" cy="12.4" rx="4.2" ry="2.1" transform="rotate(-24 14.2 12.4)" fill="#ffffff" fillOpacity="0.45" />
        <path
          d="M13.6 12.8l8.8 8.8M22.4 12.8l-8.8 8.8"
          stroke="#ffffff"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg className="rt-svg rt-svg-search" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}-rim`} x1="6" y1="5" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a5f3fc" />
          <stop offset="48%" stopColor="#0891b2" />
          <stop offset="100%" stopColor="#164e63" />
        </linearGradient>
        <radialGradient id={`${p}-lens`} cx="32%" cy="28%" r="74%">
          <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.96" />
          <stop offset="45%" stopColor="#67e8f9" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#0e7490" stopOpacity="0.88" />
        </radialGradient>
        <linearGradient id={`${p}-handle`} x1="21" y1="21" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="50%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#115e59" />
        </linearGradient>
        <clipPath id={`${p}-clip`}>
          <circle cx="15.8" cy="15.5" r="7.4" />
        </clipPath>
        <filter id={`${p}-sh`} x="1" y="1" width="34" height="34" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2.5" stdDeviation="1.5" floodColor="#0e7490" floodOpacity="0.34" />
        </filter>
      </defs>

      <g filter={`url(#${p}-sh)`}>
        {/* 3D extruded cylindrical handle */}
        <path
          d="M22.2 22.8l7.2 7.2"
          stroke="#134e4a"
          strokeWidth="6.1"
          strokeLinecap="round"
        />
        <path
          d="M21.9 21.5l7.2 7.2"
          stroke={`url(#${p}-handle)`}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <path
          d="M22.6 21.2l5.4 5.4"
          stroke="#ccfbf1"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeOpacity="0.75"
        />

        {/* Metallic collar */}
        <circle cx="22.1" cy="21.7" r="2.2" fill="#e2e8f0" stroke="#0f766e" strokeWidth="0.8" />

        {/* Extruded outer lens rim */}
        <circle cx="15.8" cy="17.1" r="10.2" fill="#155e75" />
        <circle cx="15.8" cy="15.5" r="10.2" fill={`url(#${p}-rim)`} />

        {/* Translucent cyan glass dome */}
        <circle cx="15.8" cy="15.5" r="7.4" fill={`url(#${p}-lens)`} />

        {/* Scanning glint sweep inside lens */}
        <g clipPath={`url(#${p}-clip)`}>
          <rect
            className="rt-part-glint"
            x="6"
            y="6"
            width="4.8"
            height="20"
            transform="rotate(28 15.8 15.5)"
            fill="#ffffff"
            fillOpacity="0.58"
          />
          <ellipse cx="12.7" cy="12.1" rx="2.9" ry="1.45" transform="rotate(-32 12.7 12.1)" fill="#ffffff" fillOpacity="0.88" />
        </g>

        {/* Rim inner specular edge */}
        <circle cx="15.8" cy="15.5" r="7.4" stroke="#cffafe" strokeWidth="0.85" strokeOpacity="0.8" />
      </g>
    </svg>
  );
}

export function CompareIcon3D() {
  const p = useSvgPrefix("rt-compare");
  return (
    <svg className="rt-svg rt-svg-compare" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}-left`} x1="4" y1="6" x2="17" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="32%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id={`${p}-right`} x1="19" y1="6" x2="32" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#99f6e4" />
          <stop offset="32%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#115e59" />
        </linearGradient>
        <linearGradient id={`${p}-beam`} x1="18" y1="5" x2="18" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0.1" />
        </linearGradient>
        <filter id={`${p}-sh`} x="0" y="2" width="36" height="33" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2.3" stdDeviation="1.4" floodColor="#065f46" floodOpacity="0.34" />
        </filter>
      </defs>

      <g filter={`url(#${p}-sh)`}>
        {/* Left 3D scripture tablet */}
        <g className="rt-part-panel-l">
          <rect x="4" y="10.2" width="12.2" height="20.2" rx="3.4" fill="#064e3b" />
          <rect x="4" y="7.8" width="12.2" height="20.2" rx="3.4" fill={`url(#${p}-left)`} />
          <rect x="5.4" y="9.1" width="9.4" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.32" />
          <path d="M6.8 14.5h6.6M6.8 17.9h5.2M6.8 21.3h6.1M6.8 24.4h3.9" stroke="#ecfdf5" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.92" />
        </g>

        {/* Right 3D scripture tablet */}
        <g className="rt-part-panel-r">
          <rect x="19.8" y="10.2" width="12.2" height="20.2" rx="3.4" fill="#134e4a" />
          <rect x="19.8" y="7.8" width="12.2" height="20.2" rx="3.4" fill={`url(#${p}-right)`} />
          <rect x="21.2" y="9.1" width="9.4" height="3" rx="1.5" fill="#ffffff" fillOpacity="0.34" />
          <path d="M22.6 14.5h6.6M22.6 17.9h4.6M22.6 21.3h6.3M22.6 24.4h5.1" stroke="#f0fdfa" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.92" />
        </g>

        {/* Glowing center sync divider */}
        <g className="rt-part-beam">
          <rect x="17.15" y="5.2" width="1.7" height="25.6" rx="0.85" fill={`url(#${p}-beam)`} />
          <circle cx="18" cy="18" r="2.2" fill="#fef9c3" stroke="#047857" strokeWidth="0.9" />
        </g>
      </g>
    </svg>
  );
}

export function NotesIcon3D() {
  const p = useSvgPrefix("rt-notes");
  return (
    <svg className="rt-svg rt-svg-notes" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}-pad`} x1="6" y1="6" x2="26" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="35%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${p}-paper`} x1="9" y1="9" x2="24" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffdf5" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id={`${p}-pen`} x1="17" y1="22" x2="32" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="52%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
        <filter id={`${p}-sh`} x="0" y="2" width="36" height="33" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2.3" stdDeviation="1.4" floodColor="#78350f" floodOpacity="0.34" />
        </filter>
      </defs>

      <g filter={`url(#${p}-sh)`}>
        {/* Extruded 3D amber notebook */}
        <rect x="6" y="8.8" width="20" height="22.8" rx="4" fill="#92400e" />
        <rect x="6" y="6.2" width="20" height="22.8" rx="4" fill={`url(#${p}-pad)`} />

        {/* Cream inner sheet */}
        <rect x="9.1" y="9" width="13.8" height="17.2" rx="2.1" fill={`url(#${p}-paper)`} />

        {/* Binding rings */}
        <rect x="4.5" y="10.4" width="3.7" height="2.2" rx="1.1" fill="#fef3c7" stroke="#92400e" strokeWidth="0.65" />
        <rect x="4.5" y="16.5" width="3.7" height="2.2" rx="1.1" fill="#fef3c7" stroke="#92400e" strokeWidth="0.65" />
        <rect x="4.5" y="22.6" width="3.7" height="2.2" rx="1.1" fill="#fef3c7" stroke="#92400e" strokeWidth="0.65" />

        {/* Written lines */}
        <path d="M11.6 13h8.8M11.6 16.5h7.2M11.6 20h6" stroke="#d97706" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.55" />
        <path className="rt-part-ink" d="M11.6 23.4h4.4" stroke="#6366f1" strokeWidth="1.65" strokeLinecap="round" />

        {/* Floating 3D stylus pen */}
        <g className="rt-part-pen">
          <path
            d="M19.8 22.8l10.2-10.2a2.2 2.2 0 1 1 3.1 3.1L22.9 25.9l-4.2 1.1 1.1-4.2Z"
            fill={`url(#${p}-pen)`}
          />
          <path
            d="M20.3 22.4l9.6-9.6"
            stroke="#e0e7ff"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeOpacity="0.72"
          />
          {/* Gold band & nib */}
          <path d="M27.9 14.7l3.1 3.1" stroke="#fde047" strokeWidth="1.8" />
          <path d="M18.7 27l1.1-4.2 3.1 3.1L18.7 27Z" fill="#fde68a" />
          <circle cx="19.1" cy="26.6" r="0.75" fill="#1e1b4b" />
        </g>
      </g>
    </svg>
  );
}

const GEAR_TEETH_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function SettingsIcon3D() {
  const p = useSvgPrefix("rt-settings");
  return (
    <svg className="rt-svg rt-svg-settings" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${p}-gear`} x1="6" y1="5" x2="30" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c7d2fe" />
          <stop offset="38%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#0e7490" />
        </linearGradient>
        <linearGradient id={`${p}-gear-edge`} x1="18" y1="16" x2="18" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312e81" />
          <stop offset="100%" stopColor="#164e63" />
        </linearGradient>
        <radialGradient id={`${p}-core`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ecfeff" />
          <stop offset="44%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0f766e" />
        </radialGradient>
        <filter id={`${p}-sh`} x="0" y="1" width="36" height="35" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="2.5" stdDeviation="1.5" floodColor="#1e1b4b" floodOpacity="0.38" />
        </filter>
      </defs>

      <g filter={`url(#${p}-sh)`}>
        {/* Extruded gear shadow base */}
        <g transform="translate(0, 2.2)" fill={`url(#${p}-gear-edge)`}>
          {GEAR_TEETH_ANGLES.map((deg) => (
            <rect
              key={`b-${deg}`}
              x="15"
              y="3.6"
              width="6"
              height="6.4"
              rx="1.9"
              transform={`rotate(${deg} 18 17)`}
            />
          ))}
          <circle cx="18" cy="17" r="10.2" />
        </g>

        {/* Rotating glossy 3D top gear */}
        <g className="rt-part-gear">
          {GEAR_TEETH_ANGLES.map((deg) => (
            <rect
              key={`t-${deg}`}
              x="15"
              y="3.6"
              width="6"
              height="6.4"
              rx="1.9"
              fill={`url(#${p}-gear)`}
              transform={`rotate(${deg} 18 17)`}
            />
          ))}
          <circle cx="18" cy="17" r="10.2" fill={`url(#${p}-gear)`} />
          <circle cx="18" cy="17" r="8.2" fill="none" stroke="#e0e7ff" strokeWidth="0.9" strokeOpacity="0.52" />
          <circle cx="18" cy="17" r="6.3" fill="#1e1b4b" fillOpacity="0.3" />
          {/* Center teal 3D jewel */}
          <circle cx="18" cy="17" r="4.6" fill={`url(#${p}-core)`} />
          <ellipse cx="16.4" cy="15.1" rx="1.8" ry="1.05" transform="rotate(-24 16.4 15.1)" fill="#ffffff" fillOpacity="0.85" />
        </g>
      </g>
    </svg>
  );
}
