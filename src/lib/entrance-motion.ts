export interface SubtleEntrancePreset {
  initial: { opacity: number; y?: number; scale?: number };
  animate: { opacity: number; y?: number; scale?: number };
  transition: {
    duration: number;
    delay: number;
    ease: [number, number, number, number];
  };
}

export interface SubtleEntranceOptions {
  kind: "card" | "badge";
  index?: number;
  baseDelay?: number;
  maxStaggerIndex?: number;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Produces GPU-composited-only (opacity + transform) entrance motion props
 * with capped stagger so linked verse references and key point badges appear
 * smoothly without causing layout reflow or disrupting reading flow.
 */
export function getSubtleEntrancePreset(
  reducedMotion: boolean | null | undefined,
  options: SubtleEntranceOptions
): SubtleEntrancePreset {
  const index = Math.max(0, options.index ?? 0);
  const maxIndex = Math.max(0, options.maxStaggerIndex ?? 5);
  const cappedIndex = Math.min(index, maxIndex);
  const baseDelay = Math.max(0, options.baseDelay ?? 0);

  if (reducedMotion) {
    return {
      initial: { opacity: 1, ...(options.kind === "badge" ? { scale: 1 } : { y: 0 }) },
      animate: { opacity: 1, ...(options.kind === "badge" ? { scale: 1 } : { y: 0 }) },
      transition: {
        duration: 0,
        delay: 0,
        ease: EDITORIAL_EASE,
      },
    };
  }

  if (options.kind === "badge") {
    return {
      initial: { opacity: 0, scale: 0.93 },
      animate: { opacity: 1, scale: 1 },
      transition: {
        duration: 0.22,
        delay: Number((baseDelay + cappedIndex * 0.03).toFixed(3)),
        ease: EDITORIAL_EASE,
      },
    };
  }

  return {
    initial: { opacity: 0, y: 5 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: 0.26,
      delay: Number((baseDelay + cappedIndex * 0.035).toFixed(3)),
      ease: EDITORIAL_EASE,
    },
  };
}
