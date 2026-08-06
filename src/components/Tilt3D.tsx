import { useRef, useState, type ReactNode } from "react";

type Tilt3DProps = {
  children: ReactNode;
  className?: string;
  /** max rotation in degrees */
  intensity?: number;
  /** how far the content pops toward the viewer on hover, in px */
  lift?: number;
};

/**
 * Wraps content in a mouse-tracked 3D tilt. Pure CSS transforms, no deps.
 */
export function Tilt3D({
  children,
  className = "",
  intensity = 9,
  lift = 24,
}: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setStyle({
      transform: `rotateX(${(-py * intensity).toFixed(2)}deg) rotateY(${(px * intensity).toFixed(
        2,
      )}deg) translateZ(${lift}px)`,
      transition: "transform 120ms ease-out",
    });
  };

  const reset = () => {
    setStyle({
      transform: "rotateX(0deg) rotateY(0deg) translateZ(0px)",
      transition: "transform 600ms cubic-bezier(0.22, 1, 0.36, 1)",
    });
  };

  return (
    <div style={{ perspective: "1100px" }} className={className}>
      <div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={reset}
        style={{ transformStyle: "preserve-3d", willChange: "transform", ...style }}
        className="h-full"
      >
        {children}
      </div>
    </div>
  );
}
