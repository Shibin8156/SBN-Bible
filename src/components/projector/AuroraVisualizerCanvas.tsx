import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

export type AuroraVisualizerPreset =
  | "visualizer-aurora"
  | "visualizer-liquid"
  | "visualizer-nebula";

interface AuroraVisualizerCanvasProps {
  preset: AuroraVisualizerPreset;
  bpm?: number | null;
  paused?: boolean;
  className?: string;
}

interface PaletteSpec {
  bgTop: string;
  bgBottom: string;
  ribbons: Array<{
    color: string;
    alpha: number;
    freq: number;
    amp: number;
    speed: number;
    yBase: number;
  }>;
}

const PALETTES: Record<AuroraVisualizerPreset, PaletteSpec> = {
  "visualizer-aurora": {
    bgTop: "#050b14",
    bgBottom: "#0a1724",
    ribbons: [
      { color: "#10b981", alpha: 0.36, freq: 1.8, amp: 0.18, speed: 0.42, yBase: 0.36 },
      { color: "#38bdf8", alpha: 0.28, freq: 2.3, amp: 0.15, speed: -0.34, yBase: 0.52 },
      { color: "#e5b567", alpha: 0.26, freq: 1.35, amp: 0.16, speed: 0.25, yBase: 0.64 },
    ],
  },
  "visualizer-liquid": {
    bgTop: "#060916",
    bgBottom: "#0f172a",
    ribbons: [
      { color: "#6366f1", alpha: 0.38, freq: 1.6, amp: 0.2, speed: 0.38, yBase: 0.4 },
      { color: "#0ea5e9", alpha: 0.34, freq: 2.1, amp: 0.17, speed: -0.29, yBase: 0.56 },
      { color: "#f59e0b", alpha: 0.22, freq: 1.1, amp: 0.14, speed: 0.22, yBase: 0.7 },
    ],
  },
  "visualizer-nebula": {
    bgTop: "#0b0714",
    bgBottom: "#170e24",
    ribbons: [
      { color: "#a855f7", alpha: 0.34, freq: 1.5, amp: 0.19, speed: 0.32, yBase: 0.38 },
      { color: "#ec4899", alpha: 0.24, freq: 2.2, amp: 0.15, speed: -0.26, yBase: 0.55 },
      { color: "#e5b567", alpha: 0.25, freq: 1.25, amp: 0.15, speed: 0.21, yBase: 0.68 },
    ],
  },
};

function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: AuroraVisualizerPreset,
  phase: number
) {
  const spec = PALETTES[preset] || PALETTES["visualizer-aurora"];

  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, spec.bgTop);
  bgGrad.addColorStop(1, spec.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < spec.ribbons.length; i++) {
    const r = spec.ribbons[i];
    ctx.save();
    ctx.globalAlpha = r.alpha;
    const grad = ctx.createLinearGradient(0, height * (r.yBase - 0.28), width, height * (r.yBase + 0.28));
    grad.addColorStop(0, "transparent");
    grad.addColorStop(0.5, r.color);
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;

    ctx.beginPath();
    const baseY = height * r.yBase;
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 6) {
      const nx = x / width;
      const wave =
        Math.sin(nx * Math.PI * r.freq + phase * r.speed + i * 1.4) * (height * r.amp) +
        Math.cos(nx * Math.PI * (r.freq * 0.7) - phase * (r.speed * 0.6)) * (height * r.amp * 0.45);
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Soft sanctuary crown vignette
  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.22,
    width * 0.04,
    width * 0.5,
    height * 0.3,
    width * 0.68
  );
  glow.addColorStop(0, "rgba(255, 244, 214, 0.12)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0.38)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

export function AuroraVisualizerCanvas({
  preset,
  bpm,
  paused = false,
  className = "",
}: AuroraVisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 128;
    const height = 72;
    canvas.width = width;
    canvas.height = height;

    // Render immediate static / initial frame so screen is never blank
    drawFrame(ctx, width, height, preset, 1.25);

    if (paused || prefersReducedMotion) {
      return;
    }

    let rafId = 0;
    let isVisible = true;
    let lastDrawMs = 0;
    const startMs = performance.now();
    const speedFactor = bpm && bpm > 0 ? Math.max(0.65, Math.min(2.1, bpm / 86)) : 1;

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting);
            },
            { threshold: 0.02 }
          )
        : null;

    observer?.observe(canvas);

    const renderLoop = (now: number) => {
      rafId = window.requestAnimationFrame(renderLoop);
      if (!isVisible || document.hidden) return;
      if (now - lastDrawMs < 42) return; // ~24fps smooth ambient frame cap
      lastDrawMs = now;
      const elapsedSec = ((now - startMs) / 1000) * speedFactor;
      drawFrame(ctx, width, height, preset, 1.25 + elapsedSec);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [preset, bpm, paused, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="aurora-visualizer-canvas"
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover blur-[18px] scale-110 ${className}`}
    />
  );
}
