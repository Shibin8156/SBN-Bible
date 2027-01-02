import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "../types/bible";
import { CANON_ARCHIVE, type ArchiveBookEntry } from "../data/canon-archive";
import { BibleSpineFace, BigBibleCenterFace, IlluminatedBookPlateSvg } from "./BigBibleBookCover";
import {
  BookOpen,
  ChevronLeft, ChevronRight, Play, Pause,
  BookOpenText,
  FileText,
  GraduationCap,
  X,
} from "lucide-react";

interface Props {
  locale: Locale;
  initialBookSlug?: string;
  onOpenBible: (bookSlug: string, chapter: number, verse?: number) => void;
  onOpenStudy: (refOrTopic: string) => void;
  onNavigateTab?: (tab: "songs" | "explore") => void;
  onOpenSbnLive?: () => void;
}

const TOTAL_BOOKS = CANON_ARCHIVE.length; // 66
const MOD = TOTAL_BOOKS * 2; // 132 virtual circular symmetry

// Pre-baked tiny static grain SVG tile (cached once by browser, 0 per-frame filter cost)
const PAPER_GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.45'/%3E%3C/svg%3E\")";

function wrapMod(n: number, m: number) {
  return ((n % m) + m) % m;
}

function relSlot(v: number, slot: number): number {
  let d = wrapMod(slot - v, MOD);
  if (d > MOD / 2) d -= MOD;
  return d;
}

interface CachedShelfLayout {
  H: number;
  ws: number;
  wc: number;
  bigH: number;
  gap: number;
  U: number;
  P: number;
  XS: Float32Array;
  step: number;
  samples: number;
}

export function CurvedBibleArchiveHero({
  locale,
  initialBookSlug,
  onOpenBible,
  onOpenStudy,
  onNavigateTab,
  onOpenSbnLive,
}: Props) {
  const initialIndex = useMemo(() => {
    if (!initialBookSlug) return 0;
    const found = CANON_ARCHIVE.findIndex((b) => b.slug === initialBookSlug);
    return found >= 0 ? found : 0;
  }, [initialBookSlug]);

  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [sheetBook, setSheetBook] = useState<ArchiveBookEntry | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<number>(1);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isHoveringCenter, setIsHoveringCenter] = useState<boolean>(false);
  const [interactionNonce, setInteractionNonce] = useState<number>(0);

  // Refs for compositor-only rAF animation
  const stageRef = useRef<HTMLDivElement | null>(null);
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLElement | null)[]>([]);
  const centerWrapRef = useRef<HTMLDivElement | null>(null);
  const centerGlowBackRef = useRef<HTMLDivElement | null>(null);
  const centerRimGlowRef = useRef<HTMLDivElement | null>(null);
  const centerShadowRef = useRef<HTMLDivElement | null>(null);
  const captionMaskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheetRef = useRef<HTMLDialogElement | null>(null);


  // Cached layout geometry (updated ONLY on resize, never during 60fps animation)
  const layoutRef = useRef<CachedShelfLayout | null>(null);

  // Physics mutable state (runs in dt-normalized rAF loop)
  const physRef = useRef({
    v: initialIndex,
    vel: 0,
    target: initialIndex,
    curIdx: initialIndex,
    dir: 1,
    dragging: false,
    dragStartX: 0,
    dragStartV: initialIndex,
    lastDragX: 0,
    lastDragT: 0,
    dragVel: 0,
    dragMoved: false,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    hoverSlot: -1,
    bloom: 1,
    lifts: new Float32Array(TOTAL_BOOKS),
  });

  const sheetOpenRef = useRef(Boolean(sheetBook));
  sheetOpenRef.current = Boolean(sheetBook);
  const userScrolledRef = useRef<boolean>(false);

  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    []
  );

  // Measure shelf once and on resize, applying static box sizes only when geometry changes
  const measureAndApplySizes = useCallback(() => {
    const shelf = shelfRef.current;
    if (!shelf) return;
    const rect = shelf.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const isNarrow = rect.width < 640;
    const isTablet = rect.width >= 640 && rect.width < 1050;
    const maxSafeH = Math.max(150, (rect.height - 14) / 1.16);
    const H = isNarrow
      ? Math.min(220, maxSafeH, Math.max(166, rect.height * 0.8))
      : isTablet
      ? Math.min(255, maxSafeH, Math.max(190, rect.height * 0.82))
      : Math.min(312, maxSafeH, Math.max(216, rect.height * 0.82));
    const ws = isNarrow ? H * 0.155 : H * 0.168;
    const wc = isNarrow ? H * 0.8 : H * 0.9; // Constant Big Bible width (zero snap on open!)
    const bigH = H * 1.15;
    const d = Math.max(2, ws * 0.25);
    const gap = isNarrow
      ? Math.max(16, wc * 0.54 + ws * 0.56)
      : Math.max(22, wc * 0.57 + ws * 0.65);
    const U = isNarrow ? 4.4 : isTablet ? 5.3 : 6.2;
    const P = 1400;

    const step = 0.1;
    const samples = 150;
    const XS = new Float32Array(samples + 1);
    for (let i = 1; i <= samples; i++) {
      const uMid = (i - 0.5) * step;
      const k = 1 / (1 + Math.pow(uMid / U, 1.6));
      XS[i] = XS[i - 1] + (ws + d) * k * step;
    }

    layoutRef.current = { H, ws, wc, bigH, gap, U, P, XS, step, samples };

    // Apply static width/height/margins once on resize
    for (let i = 0; i < TOTAL_BOOKS; i++) {
      const card = cardRefs.current[i];
      if (!card) continue;
      card.style.width = `${ws}px`;
      card.style.height = `${H}px`;
      card.style.marginLeft = `${-ws / 2}px`;
      card.style.marginTop = `${-H / 2}px`;
      shadeRefs.current[i] = card.querySelector(".spine-shade");
    }

    if (centerWrapRef.current) {
      centerWrapRef.current.style.width = `${wc}px`;
      centerWrapRef.current.style.height = `${bigH}px`;
      centerWrapRef.current.style.marginLeft = `${-wc / 2}px`;
      centerWrapRef.current.style.marginTop = `${-bigH / 2}px`;
    }

    if (centerGlowBackRef.current) {
      const gw = wc * 2.15;
      const gh = bigH * 1.75;
      centerGlowBackRef.current.style.width = `${gw}px`;
      centerGlowBackRef.current.style.height = `${gh}px`;
      centerGlowBackRef.current.style.marginLeft = `${-gw / 2}px`;
      centerGlowBackRef.current.style.marginTop = `${-gh / 2}px`;
    }

    if (centerShadowRef.current) {
      centerShadowRef.current.style.width = `${wc * 1.25}px`;
    }
  }, []);

  useEffect(() => {
    measureAndApplySizes();
    const ro = new ResizeObserver(() => measureAndApplySizes());
    if (shelfRef.current) ro.observe(shelfRef.current);
    return () => ro.disconnect();
  }, [measureAndApplySizes]);

  // Subtle, reduced-motion caption glide when activeIndex changes
  const runCaptionSlide = useCallback(
    (direction: number) => {
      if (reducedMotion) return;
      const fromY = direction >= 0 ? "14%" : "-14%";
      captionMaskRefs.current.forEach((node, i) => {
        if (!node) return;
        node.animate(
          [
            { opacity: 0.65, transform: `translateY(${fromY})` },
            { opacity: 1, transform: "translateY(0%)" },
          ],
          {
            duration: 180,
            delay: i * 14,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
      });
    },
    [reducedMotion]
  );

  const jumpToIndex = useCallback((nextRaw: number) => {
    const p = physRef.current;
    const prevIdx = Math.round(p.target);
    const nextMod = wrapMod(nextRaw, TOTAL_BOOKS);
    let diff = wrapMod(nextMod - wrapMod(prevIdx, TOTAL_BOOKS), TOTAL_BOOKS);
    if (diff > TOTAL_BOOKS / 2) diff -= TOTAL_BOOKS;
    if (diff === 0 && nextRaw !== prevIdx) {
      diff = nextRaw > prevIdx ? 1 : -1;
    }
    p.dir = diff >= 0 ? 1 : -1;
    p.target = Math.round(p.target) + diff;
    userScrolledRef.current = true;
    setInteractionNonce((n) => n + 1);
  }, []);

  const stepBook = useCallback((delta: number) => {
    const p = physRef.current;
    p.dir = delta >= 0 ? 1 : -1;
    p.target = Math.round(p.target) + delta;
    setInteractionNonce((n) => n + 1);
  }, []);

  // Calm 66-Book Showcase Cycle — gives time to inspect each book and its emblem
  useEffect(() => {
    if (paused || sheetBook || isDragging || isHoveringCenter || reducedMotion) return;
    const delay = userScrolledRef.current ? 5500 : 6500;
    const tAdvance = window.setTimeout(() => {
      const p = physRef.current;
      const stepDir = p.dir >= 0 ? 1 : -1;
      p.dir = stepDir;
      p.target = Math.round(p.target) + stepDir;
    }, delay);

    return () => {
      window.clearTimeout(tAdvance);
    };
  }, [paused, activeIndex, sheetBook, isDragging, isHoveringCenter, interactionNonce, reducedMotion]);

  // Smooth compositor-only Detail Sheet open/close via pure CSS animation
  const openDetailSheet = useCallback((book: ArchiveBookEntry) => {
    setSelectedChapter(1);
    setSheetBook(book);
  }, []);

  const closeDetailSheet = useCallback(() => {
    setSheetBook(null);
  }, []);

  const showingOverview = Boolean(sheetBook);
  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog || !showingOverview) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = oldOverflow;
    };
  }, [showingOverview]);

  function changeOverview(direction: number) {
    if (!sheetBook) return;
    const index = wrapMod(sheetBook.bookNumber - 1 + direction, TOTAL_BOOKS);
    jumpToIndex(index);
    openDetailSheet(CANON_ARCHIVE[index]);
    sheetRef.current?.scrollTo(0, 0);
  }

  const ml = locale === "ml";
  const overviewTitle = ml ? sheetBook?.nameMl : sheetBook?.nameEn;

  // Keyboard navigation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (document.querySelector("dialog[open]") || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepBook(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepBook(-1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepBook]);

  // Horizontal trackpad / Shift+wheel scrubbing across the hero stage (triggers auto-scroll in scrolled direction)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let wheelAccum = 0;
    function onWheel(e: WheelEvent) {
      if (sheetOpenRef.current) return;
      const isHorizontalWheel =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.05 && Math.abs(e.deltaX) > 3;
      const isShiftWheel = e.shiftKey && Math.abs(e.deltaY) > 3;
      if (!isHorizontalWheel && !isShiftWheel) return;

      e.preventDefault();
      const delta = isHorizontalWheel ? e.deltaX : e.deltaY;
      wheelAccum += delta;
      if (Math.abs(wheelAccum) >= 22) {
        const steps = wheelAccum > 0 ? 1 : -1;
        wheelAccum = 0;
        userScrolledRef.current = true;
        physRef.current.dir = steps;
        physRef.current.vel = steps * 2.8;
        physRef.current.target = Math.round(physRef.current.target) + steps;
        setInteractionNonce((n) => n + 1);
      }
    }
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, []);

  // SINGLE dt-normalized compositor-only requestAnimationFrame loop (zero layout thrash)
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();
    const visFlag = new Uint8Array(TOTAL_BOOKS); // track display state to avoid redundant style writes

    function tick(now: number) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const p = physRef.current;
      const layout = layoutRef.current;

      if (layout) {
        const { H, gap, U, P, XS, step, samples } = layout;

        // 1. Critically-damped 2nd-order spring — fast, restrained settle
        if (!p.dragging) {
          if (reducedMotion) {
            p.v = p.target;
            p.vel = 0;
          } else {
            const omega = 11.5;
            const x = p.v - p.target;
            const exp = Math.exp(-omega * dt);
            const nextX = (x + (p.vel + omega * x) * dt) * exp;
            p.vel = (p.vel - omega * (p.vel + omega * x) * dt) * exp;
            p.v = p.target + nextX;
            if (Math.abs(nextX) < 0.0005 && Math.abs(p.vel) < 0.001) {
              p.v = p.target;
              p.vel = 0;
            }
          }
        }

        // 2. Sync active book index on midpoint crossing
        const nearestMod = wrapMod(Math.round(p.v), TOTAL_BOOKS);
        if (nearestMod !== p.curIdx) {
          p.curIdx = nearestMod;
          setActiveIndex(nearestMod);
          runCaptionSlide(p.dir);
        }

        const liftLerp = 1 - Math.exp(-14 * dt);
        const tiltLerp = 1 - Math.exp(-11 * dt);
        const zArcBase = -H * 0.36; // Push receding shelf arc cleanly behind foreground hero plane

        // 3. Update GPU transforms & opacity ONLY for visible flanking spines
        for (let i = 0; i < TOTAL_BOOKS; i++) {
          const card = cardRefs.current[i];
          if (!card) continue;

          let r = wrapMod(i - wrapMod(p.v, TOTAL_BOOKS), TOTAL_BOOKS);
          if (r > TOTAL_BOOKS / 2) r -= TOTAL_BOOKS;

          const rAbs = Math.abs(r);

          if (rAbs > 13.5) {
            if (visFlag[i] !== 2) {
              card.style.display = "none";
              visFlag[i] = 2;
            }
            continue;
          }

          if (visFlag[i] !== 1) {
            card.style.display = "block";
            visFlag[i] = 1;
          }

          const sgn = r === 0 ? 0 : r > 0 ? 1 : -1;
          const F = Math.max(0, rAbs - 0.62);
          const idxF = Math.min(samples - 0.001, F / step);
          const lo = Math.floor(idxF);
          const arcX = XS[lo] + (XS[lo + 1] - XS[lo]) * (idxF - lo);
          const shoulderSmooth = Math.min(1, Math.max(0, (rAbs - 0.45) / 0.55));
          const shoulderEase = shoulderSmooth * shoulderSmooth * (3 - 2 * shoulderSmooth);
          const arcDist = gap * 1.06 * shoulderEase + arcX;
          const x = sgn * arcDist;

          const k = 1 / (1 + Math.pow(F / U, 1.55));
          const spineScale = k * (0.78 + 0.06 * shoulderEase);
          const yDip = 0.16 * H * (1 - k * k);
          const z = zArcBase - P * (1 - k) * 0.52;

          const targetLift = p.hoverSlot === i && rAbs >= 0.65 ? -14 : 0;
          p.lifts[i] += (targetLift - p.lifts[i]) * liftLerp;

          const ry = sgn * Math.min(64, 10 + Math.pow(rAbs, 0.9) * 5.8);
          const spineOpacity = rAbs < 0.5 ? 0 : Math.min(1, shoulderEase * (1 - Math.max(0, (rAbs - 11.5) / 2)));

          card.style.opacity = `${spineOpacity.toFixed(3)}`;
          card.style.pointerEvents = rAbs >= 0.65 ? "auto" : "none";
          card.style.zIndex = `${Math.round(96 - rAbs * 4)}`;
          card.style.transform = `translate3d(${x.toFixed(2)}px, ${(
            yDip + p.lifts[i]
          ).toFixed(2)}px, ${z.toFixed(2)}px) scale(${spineScale.toFixed(4)}) rotateY(${ry.toFixed(
            2
          )}deg)`;

          const shadeEl = shadeRefs.current[i];
          if (shadeEl) {
            shadeEl.style.opacity = `${Math.min(0.68, 0.08 + rAbs * 0.045).toFixed(3)}`;
          }
        }

        // 4. Centered BIG BIBLE — restrained, minimal motion transition
        let rel = wrapMod(p.curIdx - wrapMod(p.v, TOTAL_BOOKS), TOTAL_BOOKS);
        if (rel > TOTAL_BOOKS / 2) rel -= TOTAL_BOOKS;

        const fracDist = Math.abs(rel);
        const rawCenter = Math.max(0, Math.min(1, 1 - fracDist * 1.5));
        const targetBloom = rawCenter * rawCenter * (3 - 2 * rawCenter);

        if (reducedMotion) {
          p.bloom = targetBloom;
        } else {
          const bloomLerp = 1 - Math.exp(-13.0 * dt);
          p.bloom += (targetBloom - p.bloom) * bloomLerp;
        }

        const breathWave = reducedMotion ? 0 : Math.sin(now * 0.0018);
        const bookBreath = 1 + breathWave * 0.006 * p.bloom;
        const glowBreath = 1 + breathWave * 0.02 * p.bloom;

        const prominence = p.bloom;
        const zForward = H * (0.14 + 0.07 * prominence) * (1 - fracDist * 0.35);
        const centerX = rel * Math.min(34, gap * 0.3) * (1 - prominence * 0.35);
        const centerY = -2 - prominence * 3 + fracDist * 4;

        const cWrap = centerWrapRef.current;
        if (cWrap) {
          p.tiltX += (p.targetTiltX - p.tiltX) * tiltLerp;
          p.tiltY += (p.targetTiltY - p.tiltY) * tiltLerp;

          const crossScale = (0.94 + 0.07 * prominence) * bookBreath;
          const turnSwingY = Math.sin(Math.max(-1, Math.min(1, rel * 1.4)) * (Math.PI * 0.5)) * 10;

          cWrap.style.transform = `translate3d(${centerX.toFixed(2)}px, ${centerY.toFixed(
            2
          )}px, ${zForward.toFixed(2)}px) scale(${crossScale.toFixed(4)}) rotateX(${p.tiltX.toFixed(
            2
          )}deg) rotateY(${(p.tiltY + turnSwingY).toFixed(2)}deg)`;
        }

        if (centerGlowBackRef.current) {
          const auraOpacity = Math.min(0.84, 0.14 + prominence * 0.62 * glowBreath);
          const auraScale = 0.86 + prominence * 0.16 * glowBreath;
          centerGlowBackRef.current.style.opacity = auraOpacity.toFixed(3);
          centerGlowBackRef.current.style.transform = `translate3d(${(centerX * 0.65).toFixed(
            2
          )}px, ${centerY.toFixed(2)}px, ${(zForward - 120).toFixed(
            2
          )}px) scale(${auraScale.toFixed(4)})`;
        }

        if (centerRimGlowRef.current) {
          const rimOpacity = Math.min(0.7, prominence * 0.52 * glowBreath);
          const rimScale = (0.96 + prominence * 0.04) * bookBreath;
          centerRimGlowRef.current.style.opacity = rimOpacity.toFixed(3);
          centerRimGlowRef.current.style.transform = `translateZ(-8px) scale(${rimScale.toFixed(
            4
          )})`;
        }

        if (centerShadowRef.current) {
          const shadowScale = 0.92 + prominence * 0.1;
          centerShadowRef.current.style.opacity = (0.36 + prominence * 0.22).toFixed(3);
          centerShadowRef.current.style.transform = `translate3d(${(centerX * 0.7).toFixed(
            2
          )}px, ${(H * 0.62).toFixed(1)}px, ${(zForward * 0.25).toFixed(
            1
          )}px) translate(-50%, 0) scale(${shadowScale.toFixed(3)})`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, runCaptionSlide]);

  // Pointer drag handlers with smooth momentum release
  function handleStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, a, [data-no-drag='true']")) return;
    const p = physRef.current;
    p.dragging = true;
    p.vel = 0;
    p.dragStartX = e.clientX;
    p.dragStartV = p.v;
    p.lastDragX = e.clientX;
    p.lastDragT = performance.now();
    p.dragVel = 0;
    p.dragMoved = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleStagePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const p = physRef.current;
    const stage = stageRef.current;
    if (stage) {
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / (r.width * 0.5);
      const ny = (e.clientY - (r.top + r.height * 0.45)) / (r.height * 0.5);
      p.targetTiltY = Math.max(-2.5, Math.min(2.5, nx * 2.2));
      p.targetTiltX = Math.max(-2.0, Math.min(2.0, -ny * 1.8));
    }

    if (p.dragging) {
      const now = performance.now();
      const dtDrag = Math.max(0.004, (now - p.lastDragT) / 1000);
      const stepDx = e.clientX - p.lastDragX;
      const instVel = -(stepDx / 44) / dtDrag;
      p.dragVel = p.dragVel * 0.6 + instVel * 0.4;
      p.lastDragX = e.clientX;
      p.lastDragT = now;

      const dx = e.clientX - p.dragStartX;
      if (Math.abs(dx) > 4) p.dragMoved = true;
      p.v = p.dragStartV - dx / 44;
      p.target = p.v;
    }
  }

  function handleStagePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const p = physRef.current;
    if (!p.dragging) return;
    p.dragging = false;
    setIsDragging(false);
    const clampedVel = Math.max(-14, Math.min(14, p.dragVel));
    p.vel = clampedVel;
    p.target = Math.round(p.v + clampedVel * 0.14);
    const dxTotal = e.clientX - p.dragStartX;
    if (Math.abs(clampedVel) > 0.25) {
      p.dir = clampedVel >= 0 ? 1 : -1;
    } else if (Math.abs(dxTotal) > 6) {
      p.dir = dxTotal < 0 ? 1 : -1;
    }
    if (p.dragMoved) {
      userScrolledRef.current = true;
    }
    setInteractionNonce((n) => n + 1);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // safe no-op
    }
  }

  function handleStagePointerLeave() {
    const p = physRef.current;
    p.targetTiltX = 0;
    p.targetTiltY = 0;
    p.hoverSlot = -1;
    if (p.dragging) {
      p.dragging = false;
      setIsDragging(false);
      p.target = Math.round(p.v);
      setInteractionNonce((n) => n + 1);
    }
  }

  const activeBook = CANON_ARCHIVE[activeIndex] ?? CANON_ARCHIVE[0];

  return (
    <section
      ref={stageRef}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerLeave={handleStagePointerLeave}
      aria-label={locale === "ml" ? "66 ബൈബിൾ പുസ്തകങ്ങളുടെ ശേഖരം" : "66-Book Bible Archive"}
      className={`bible-archive-stage relative flex w-full flex-col justify-center gap-2 sm:gap-3 overflow-hidden border-b border-[#1b1815]/10 dark:border-white/10 py-4 sm:py-5 select-none ${
        isDragging ? "cursor-grabbing" : ""
      }`}
      style={{
        touchAction: "pan-y",
        ["--book-accent" as string]: activeBook.plateAccent,
      }}
    >
      <div className="ark-orbit" data-paused={paused} aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-[12%] h-72 w-72 rounded-full opacity-[0.12] dark:opacity-[0.14] blur-3xl transition-colors duration-700"
        style={{ backgroundColor: activeBook.plateAccent }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-[12%] h-72 w-72 rounded-full bg-[#c7a46b]/14 dark:bg-[#9a743b]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#f3efe8]/75 dark:from-[#12100e]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05] dark:opacity-[0.03] mix-blend-multiply dark:mix-blend-soft-light"
        style={{ backgroundImage: PAPER_GRAIN_DATA_URI }}
      />

      {/* 3. 3D Curved Shelf + Centered 4K Big Bible Hardcover Stage */}
      <div
        ref={shelfRef}
        className="ark-shelf-viewport pointer-events-none relative z-10 mx-auto w-full flex items-center justify-center"
        style={{
          perspective: "1450px",
          perspectiveOrigin: "50% 50%",
        }}
      >
        <div
          className="pointer-events-none relative h-full w-full"
          style={{
            transformStyle: "preserve-3d",
          }}
        >
          <div
            className="absolute left-1/2 top-1/2"
            style={{
              transformStyle: "preserve-3d",
            }}
          >
            {/* Soft radial floor shadow beneath centered Big Bible */}
            <div
              ref={centerShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-8 rounded-full opacity-55"
              style={{
                background:
                  "radial-gradient(ellipse at center, rgba(16,14,12,0.44) 0%, rgba(16,14,12,0) 72%)",
                willChange: "transform",
              }}
            />

            {/* All 66 Canonical Book Spines along the curved bowl */}
            {CANON_ARCHIVE.map((book, idx) => (
              <div
                key={book.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                data-no-drag="true"
                role="button"
                tabIndex={-1}
                aria-label={`${book.bookNumber}. ${locale === "ml" ? book.nameMl : book.nameEn}`}
                onPointerEnter={() => {
                  physRef.current.hoverSlot = idx;
                }}
                onPointerLeave={() => {
                  if (physRef.current.hoverSlot === idx) physRef.current.hoverSlot = -1;
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (physRef.current.dragMoved) return;
                  jumpToIndex(idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    jumpToIndex(idx);
                  }
                }}
                className="bible-spine-card absolute top-0 left-0 cursor-pointer overflow-hidden rounded-[2px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <BibleSpineFace book={book} locale={locale} />
              </div>
            ))}

            {/* Smooth Center-Arrival Radial Bloom Aura (Compositor-only opacity & transform) */}
            <div
              ref={centerGlowBackRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 z-[138] rounded-full mix-blend-normal dark:mix-blend-screen transition-colors duration-500"
              style={{
                background: `radial-gradient(ellipse at center, color-mix(in srgb, ${activeBook.plateAccent} 54%, #F2D078 46%) 0%, color-mix(in srgb, ${activeBook.plateAccent} 22%, #CFA349 20%) 36%, rgba(207,163,73,0) 70%)`,
                willChange: "transform, opacity",
                opacity: 0.72,
              }}
            />

            {/* CENTERED MAIN BOOK: 4K Luxury Big Bible Volume */}
            <div
              ref={centerWrapRef}
              onPointerEnter={(e) => {
                if (e.pointerType !== "touch") setIsHoveringCenter(true);
              }}
              onPointerLeave={() => setIsHoveringCenter(false)}
              className="pointer-events-auto absolute top-0 left-0 z-[150]"
              style={{
                transformStyle: "preserve-3d",
                willChange: "transform",
              }}
            >
              {/* Luminous Center-Prominence Rim Halo */}
              <div
                ref={centerRimGlowRef}
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[10px] rounded-[10px]"
                style={{
                  transform: "translateZ(-8px)",
                  background: `radial-gradient(ellipse at center, transparent 54%, color-mix(in srgb, ${activeBook.plateAccent} 60%, #FFE28A 40%) 82%, transparent 100%)`,
                  boxShadow: `0 0 28px 4px color-mix(in srgb, ${activeBook.plateAccent} 45%, #F2D078 35%)`,
                  willChange: "transform, opacity",
                  opacity: 0.58,
                }}
              />
              <BigBibleCenterFace
                book={activeBook}
                locale={locale}
                tapMode="read"
                onPrimaryAction={() => onOpenBible(activeBook.slug, 1)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="ark-summary">
        <div className="mx-auto flex flex-col items-center text-center space-y-2">
          {/* Book Title */}
          <div className="w-full">
            <div
              ref={(el) => {
                captionMaskRefs.current[0] = el;
              }}
              className="flex items-center justify-center gap-2"
            >
              <span className="font-mono-tabular text-xs font-semibold text-[var(--muted)]">
                {String(activeBook.bookNumber).padStart(2, "0")}/66
              </span>
              <h1
                className={`book-accent-text font-archive-sans font-bold tracking-[-0.025em] leading-[1.15] truncate ${
                  locale === "ml"
                    ? "scripture-serif-ml text-2xl sm:text-3xl"
                    : "text-2xl sm:text-[2.15rem]"
                }`}
              >
                {locale === "ml" ? activeBook.nameMl : activeBook.nameEn}
              </h1>
            </div>
          </div>

          {/* Simple Bilingual + Chapter Count Line */}
          <div>
            <div
              ref={(el) => {
                captionMaskRefs.current[1] = el;
              }}
              className="flex flex-wrap items-center justify-center gap-x-2 text-xs font-medium text-[var(--muted)]"
            >
              <span className={locale === "ml" ? "font-archive-sans" : "scripture-ml text-xs"}>
                {locale === "ml" ? activeBook.nameEn : activeBook.nameMl}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeBook.chapterCount}{" "}
                {locale === "ml" ? "അദ്ധ്യായങ്ങൾ" : activeBook.chapterCount === 1 ? "Chapter" : "Chapters"}
              </span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline">
                {locale === "ml" ? activeBook.authorMl : activeBook.authorEn}
              </span>
            </div>
          </div>

          {/* Concise One-Line Synopsis */}
          <div className="max-w-xl">
            <p
              ref={(el) => {
                captionMaskRefs.current[2] = el;
              }}
              className={`text-xs leading-relaxed text-[var(--ink)]/78 line-clamp-2 ${
                locale === "ml" ? "scripture-ml" : ""
              }`}
            >
              {locale === "ml" ? activeBook.synopsisMl : activeBook.synopsisEn}
            </p>
          </div>

          <div className="ark-archive-actions" aria-label={locale === "ml" ? "പ്രധാന പ്രവർത്തനങ്ങൾ" : "Main actions"}>
            {[
              { label: locale === "ml" ? "തുടർന്ന് വായിക്കുക" : "Continue reading", detail: locale === "ml" ? "ബൈബിൾ വായന" : "Bible reading", iconClass: "ark-object-bible", action: () => onOpenBible(activeBook.slug, 1) },
              { label: locale === "ml" ? "സ്റ്റഡി മെന്റർ" : "Study Mentor", detail: locale === "ml" ? "വാക്യങ്ങളും വിഷയങ്ങളും" : "Verses and topics", iconClass: "", action: () => onOpenStudy(activeBook.keyVerseRef) },
              { label: locale === "ml" ? "എസ്‌ബിഎൻ ഗാനങ്ങൾ" : "SBN Songs", detail: locale === "ml" ? "ആരാധനാ ഗാനങ്ങൾ" : "Worship songs", iconClass: "", action: () => onNavigateTab?.("songs") },
              { label: "SBN Live", detail: locale === "ml" ? "പ്രൊജക്ടർ സ്റ്റുഡിയോ" : "Projector studio", iconClass: "", action: () => onOpenSbnLive?.() },
              { label: locale === "ml" ? "പര്യവേക്ഷണം" : "Explore", detail: locale === "ml" ? "ബൈബിൾ പര്യവേക്ഷണം" : "Explore Bible", iconClass: "ark-object-explore", action: () => onNavigateTab?.("explore") },
            ].map(({label, detail, iconClass, action}) => <button key={label} type="button" onClick={action} className="ark-launch ark-landing-card">
              <span className={iconClass ? `ark-object ${iconClass}` : "ark-object"} aria-hidden="true"/><span className="min-w-0 flex-1"><strong>{label}</strong><small>{detail}</small></span><ChevronRight size={17}/>
            </button>)}
          </div>

        </div>
      </div>

      {sheetBook && createPortal(
        <dialog ref={sheetRef} className="ark-panel ark-overview" aria-label={overviewTitle}
          lang={locale} onCancel={closeDetailSheet}
          onClick={event => { if (event.target === sheetRef.current) closeDetailSheet(); }}>
          <div>
            <div className="ark-heading">
              <strong>{ml ? sheetBook.divisionMl : sheetBook.divisionEn}</strong>
              <button aria-label={ml ? "മുൻപത്തെ പുസ്തകം" : "Previous book"} onClick={() => changeOverview(-1)}><ChevronLeft/></button>
              <button aria-label={ml ? "അടുത്ത പുസ്തകം" : "Next book"} onClick={() => changeOverview(1)}><ChevronRight/></button>
              <button aria-label={ml ? "അടയ്ക്കുക" : "Close"} onClick={closeDetailSheet}><X/></button>
            </div>
            <div className="ark-overview-grid" key={sheetBook.slug}>
              <div>
                <small>
                  {sheetBook.testament === "OT" ? ml ? "പഴയനിയമം" : "Old Testament" : ml ? "പുതിയനിയമം" : "New Testament"}
                  {" · "}{sheetBook.eraLabel}
                </small>
                <h2>{overviewTitle}</h2>
                <p>{sheetBook.originalTitle} · {ml ? sheetBook.nameEn : sheetBook.nameMl} · {ml ? sheetBook.authorMl : sheetBook.authorEn}</p>
                <p>{ml ? sheetBook.synopsisMl : sheetBook.synopsisEn}</p>
                <blockquote>
                  “{ml ? sheetBook.keyVerseMl : sheetBook.keyVerseEn}”
                  <footer>{sheetBook.keyVerseRef}</footer>
                </blockquote>
                <strong>{ml ? "അധ്യായം" : "Chapter"} {selectedChapter} / {sheetBook.chapterCount}</strong>
                <div className="ark-chapters" role="group" aria-label={ml ? "അധ്യായം തിരഞ്ഞെടുക്കുക" : "Choose chapter"}>
                  {Array.from({length:sheetBook.chapterCount}, (_, index) => {
                    const ch = index + 1;
                    return <button key={ch} aria-pressed={ch === selectedChapter} onClick={() => setSelectedChapter(ch)}
                      onDoubleClick={() => {closeDetailSheet(); onOpenBible(sheetBook.slug, ch);}}>{ch}</button>;
                  })}
                </div>
                <div className="ark-open-chapter">
                  <button onClick={() => {closeDetailSheet(); onOpenBible(sheetBook.slug, selectedChapter);}}>
                    <BookOpenText size={18}/>{ml ? overviewTitle + " " + selectedChapter + " വായിക്കുക" : "Read " + overviewTitle + " " + selectedChapter}
                  </button>
                  <button onClick={() => {closeDetailSheet(); onOpenStudy(sheetBook.nameEn + " " + selectedChapter);}}>
                    <GraduationCap size={19}/>{ml ? "പഠിക്കുക" : "Study Mentor"}
                  </button>
                </div>
              </div>
              <svg viewBox="0 0 360 520" aria-hidden="true">
                <IlluminatedBookPlateSvg book={sheetBook} locale={locale} />
              </svg>
            </div>
          </div>
        </dialog>, document.body
      )}
    </section>
  );
}
