export type SanctuaryFocus = "overview" | "bible" | "songs" | "live";

export interface SanctuaryCameraPreset {
  id: SanctuaryFocus;
  labelEn: string;
  labelMl: string;
  captionEn: string;
  captionMl: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  ringSpeeds: {
    inner: number; // Gimbal 1: Bible · 66 Spines
    middle: number; // Gimbal 2: Songs · Resonance
    outer: number; // Gimbal 3: Live · 4 Apertures
  };
  highlightHex: string;
  accentHex: string;
}

export const SANCTUARY_CAMERA_PRESETS: Record<
  SanctuaryFocus,
  SanctuaryCameraPreset
> = {
  overview: {
    id: "overview",
    labelEn: "Sanctuary",
    labelMl: "ആർക്ക്",
    captionEn: "66 Books · 4,936 Songs · 4 Live Feeds",
    captionMl: "66 പുസ്തകങ്ങൾ · 4,936 ഗാനങ്ങൾ · 4 ലൈവ് ഫീഡുകൾ",
    cameraPos: [0.6, 1.55, 10.65],
    lookAt: [-1.42, -0.22, 0],
    fov: 38,
    ringSpeeds: { inner: 0.11, middle: -0.17, outer: 0.09 },
    highlightHex: "#E5B567",
    accentHex: "#5B94FF",
  },
  bible: {
    id: "bible",
    labelEn: "Bible",
    labelMl: "ബൈബിൾ",
    captionEn: "Open Codex · 66 Books & 13 Versions",
    captionMl: "തുറന്ന വേദഗ്രന്ഥം · 66 പുസ്തകങ്ങൾ & 13 വിവർത്തനങ്ങൾ",
    cameraPos: [0.35, 1.38, 6.85],
    lookAt: [-0.56, 0.06, 0],
    fov: 35,
    ringSpeeds: { inner: 0.2, middle: -0.09, outer: 0.05 },
    highlightHex: "#F0C982",
    accentHex: "#6BA1FF",
  },
  songs: {
    id: "songs",
    labelEn: "Songs",
    labelMl: "ഗാനങ്ങൾ",
    captionEn: "Harmonic Ring · 4,936 Bilingual Lyrics",
    captionMl: "ആരാധന വലയം · 4,936 ഗാനങ്ങൾ",
    cameraPos: [3.25, 1.15, 8.75],
    lookAt: [-0.95, -0.08, 0],
    fov: 37,
    ringSpeeds: { inner: 0.08, middle: -0.34, outer: 0.12 },
    highlightHex: "#F5C469",
    accentHex: "#E5B567",
  },
  live: {
    id: "live",
    labelEn: "Live",
    labelMl: "ലൈവ്",
    captionEn: "4 Synced Feeds · Audience, Stage, OBS, Remote",
    captionMl: "4 ലൈവ് ഫീഡുകൾ · സഭ, സ്റ്റേജ്, OBS, റിമോട്ട്",
    cameraPos: [-1.15, 1.4, 9.75],
    lookAt: [-1.02, -0.1, 0],
    fov: 40,
    ringSpeeds: { inner: 0.09, middle: -0.14, outer: 0.26 },
    highlightHex: "#8DB9FF",
    accentHex: "#5B94FF",
  },
};

export const SANCTUARY_FOCUS_ORDER: SanctuaryFocus[] = [
  "overview",
  "bible",
  "songs",
  "live",
];

export interface RibbonPlateTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  rotZ: number;
  scaleY: number;
}

/**
 * Computes deterministic positions for the 66 miniature scripture spine plates
 * arranged along Gimbal 1 (tilted inner ring). Kept for compatibility and tests.
 */
export function computeCodexRibbonTransform(
  index: number,
  total: number = 66,
  radius: number = 1.54,
  timeSec: number = 0
): RibbonPlateTransform {
  const safeTotal = Math.max(1, total);
  const frac = index / safeTotal;
  const angle = frac * Math.PI * 2 + timeSec * 0.04;
  const wave = Math.sin(frac * Math.PI * 4 + timeSec * 0.35) * 0.012;

  return {
    x: Math.cos(angle) * radius,
    y: wave,
    z: Math.sin(angle) * radius,
    rotY: -angle + Math.PI * 0.5,
    rotZ: 0,
    scaleY: index >= 39 ? 0.92 : 1.06,
  };
}

/**
 * Computes gentle harmonic sine-wave radial displacement for Gimbal 2 (Songs · Resonance).
 */
export function computeHarmonicWaveOffset(
  angleRad: number,
  timeSec: number,
  amplitude: number
): number {
  const primary = Math.sin(angleRad * 4.0 + timeSec * 1.45);
  const harmonic = Math.sin(angleRad * 8.0 - timeSec * 0.95) * 0.32;
  return (primary + harmonic) * amplitude;
}

/**
 * Computes subtle rhythmic breathing angle (radians) for the open Bible codex wings.
 */
export function computeCodexBreathAngle(
  timeSec: number,
  reducedMotion: boolean = false
): number {
  if (reducedMotion) return 0;
  return Math.sin(timeSec * 0.85) * 0.045;
}

export interface ScrollChoreography {
  camOffsetX: number;
  camOffsetY: number;
  camOffsetZ: number;
  sculptureYaw: number;
  sculpturePitch: number;
  sculptureOffsetY: number;
  ringTwist: number;
  veilOpacity: number;
}

/**
 * Maps normalized landing-page scroll progress (0..1) to subtle 3D camera drift,
 * parallax tilt, ring phase offset, and dark backdrop veil opacity.
 */
export function computeScrollChoreography(
  rawProgress: number,
  reducedMotion: boolean = false
): ScrollChoreography {
  const p = Math.max(0, Math.min(1, Number.isFinite(rawProgress) ? rawProgress : 0));
  if (reducedMotion) {
    return {
      camOffsetX: 0,
      camOffsetY: 0,
      camOffsetZ: 0,
      sculptureYaw: 0,
      sculpturePitch: 0,
      sculptureOffsetY: 0,
      ringTwist: 0,
      veilOpacity: Math.min(0.84, 0.25 + p * 0.58),
    };
  }

  return {
    camOffsetX: Math.sin(p * Math.PI) * 1.1 - p * 0.58,
    camOffsetY: p * 0.65,
    camOffsetZ: p * 1.65,
    sculptureYaw: p * 0.95,
    sculpturePitch: p * 0.14,
    sculptureOffsetY: -p * 0.22,
    ringTwist: p * 1.45,
    veilOpacity: Math.min(0.86, 0.08 + p * 0.76),
  };
}

export function dampScalar(
  current: number,
  target: number,
  lambda: number,
  deltaSec: number
): number {
  const safeDt = Math.max(0, Math.min(deltaSec, 0.1));
  return current + (target - current) * (1 - Math.exp(-lambda * safeDt));
}
