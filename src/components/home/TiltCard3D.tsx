import { useRef, useState, type ReactNode } from "react";

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glareColor?: string;
  onClick?: () => void;
  ariaLabel?: string;
  as?: "div" | "button";
  type?: "button" | "submit" | "reset";
  style?: React.CSSProperties;
}

export function TiltCard3D({
  children,
  className = "",
  maxTilt = 6,
  glareColor = "rgba(96, 165, 250, 0.22)",
  onClick,
  ariaLabel,
  as = "div",
  type = "button",
  style,
}: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement | HTMLButtonElement | null>(null);
  const [transform, setTransform] = useState("perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px)");
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (reducedMotion || e.pointerType === "touch") return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 2 * maxTilt;
    const ry = (px - 0.5) * 2 * maxTilt;

    setTransform(
      `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(8px)`
    );
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  }

  function handlePointerEnter(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    setIsHovered(true);
  }

  function handlePointerLeave() {
    setIsHovered(false);
    setTransform("perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px)");
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  }

  const sharedClassName = `relative will-change-transform ${
    isHovered
      ? "transition-[transform,box-shadow] duration-150 ease-out"
      : "transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
  } ${className}`;

  const glareOverlay = !reducedMotion ? (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
      style={{
        opacity: glare.opacity,
        background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, ${glareColor} 0%, transparent 62%)`,
      }}
    />
  ) : null;

  if (as === "button") {
    return (
      <button
        ref={ref as React.RefObject<HTMLButtonElement>}
        type={type}
        onClick={onClick}
        aria-label={ariaLabel}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          transformStyle: "preserve-3d",
          transform,
          ...style,
        }}
        className={sharedClassName}
      >
        {children}
        {glareOverlay}
      </button>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      onClick={onClick}
      aria-label={ariaLabel}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transformStyle: "preserve-3d",
        transform,
        ...style,
      }}
      className={sharedClassName}
    >
      {children}
      {glareOverlay}
    </div>
  );
}
