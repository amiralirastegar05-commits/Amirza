import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ShuffleIcon } from "./Ornaments";
import type { TrayThemeId } from "./storage";
import { cn } from "./cn";

export interface TrayTile {
  id: number;
  letter: string;
}

export type TrayFeedback = "idle" | "success" | "already" | "error";

interface Point {
  x: number;
  y: number;
}

interface WheelGeometry {
  orbitR: number;
  tileR: number;
  hitR: number;
  fontClass: string;
  centerPct: number;
}

function getWheelGeometry(count: number): WheelGeometry {
  if (count >= 9) {
    return {
      orbitR: 36.8,
      tileR: 7.6,
      hitR: 10.2,
      fontClass: "text-[clamp(1.05rem,4.1vw,1.45rem)]",
      centerPct: 20,
    };
  }
  if (count >= 7) {
    return {
      orbitR: 36.2,
      tileR: 8.6,
      hitR: 11.4,
      fontClass: "text-[clamp(1.18rem,4.6vw,1.65rem)]",
      centerPct: 21,
    };
  }
  return {
    orbitR: 34.4,
    tileR: 9.7,
    hitR: 13.0,
    fontClass: "text-[clamp(1.32rem,5.4vw,1.9rem)]",
    centerPct: 22.5,
  };
}

function clampToWheel(point: Point, maxR = 46.5): Point {
  const dx = point.x - 50;
  const dy = point.y - 50;
  const dist = Math.hypot(dx, dy);
  if (dist <= maxR || dist === 0) return point;
  const scale = maxR / dist;
  return { x: 50 + dx * scale, y: 50 + dy * scale };
}

/** Distance + normalized parameter t (0..1) from point P onto segment A->B. */
function projectOntoSegment(p: Point, a: Point, b: Point): { dist: number; t: number } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(p.x - a.x, p.y - a.y), t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
  const cx = a.x + t * abx;
  const cy = a.y + t * aby;
  return { dist: Math.hypot(p.x - cx, p.y - cy), t };
}

function buildPathString(pts: Point[]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
  }
  return d;
}

interface CircularLetterTrayProps {
  tiles: TrayTile[];
  selectedSlots: number[];
  feedback: TrayFeedback;
  shuffleSpinKey: number;
  theme?: TrayThemeId;
  disabled?: boolean;
  onChangePath: (slots: number[]) => void;
  onStartGesture: () => void;
  onSubmitPath: (slots: number[]) => void;
  onSlotAdded?: (slot: number) => void;
  onBacktrack?: () => void;
  onShuffle: () => void;
}

export function CircularLetterTray({
  tiles,
  selectedSlots,
  feedback,
  shuffleSpinKey,
  theme = "copper",
  disabled = false,
  onChangePath,
  onStartGesture,
  onSubmitPath,
  onSlotAdded,
  onBacktrack,
  onShuffle,
}: CircularLetterTrayProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const wheelRectRef = useRef<DOMRect | null>(null);
  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const pathRef = useRef<number[]>(selectedSlots);
  const lastPointRef = useRef<Point | null>(null);
  const gestureDraggedRef = useRef(false);
  const popLastOnReleaseRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const pendingTipRef = useRef<Point | null>(null);

  // Direct DOM refs for zero-re-render 60/120fps connector ribbon dragging!
  const glowPathRef = useRef<SVGPathElement | null>(null);
  const shadowPathRef = useRef<SVGPathElement | null>(null);
  const mainPathRef = useRef<SVGPathElement | null>(null);
  const corePathRef = useRef<SVGPathElement | null>(null);
  const tipGlowRef = useRef<SVGCircleElement | null>(null);
  const tipDotRef = useRef<SVGCircleElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);

  // Keep ref aligned with controlled prop when keyboard / parent modifies selection.
  if (!draggingRef.current) {
    pathRef.current = selectedSlots;
  }

  const geometry = useMemo(() => getWheelGeometry(tiles.length), [tiles.length]);

  const positions = useMemo<Point[]>(() => {
    const count = Math.max(1, tiles.length);
    return tiles.map((_, index) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
      return {
        x: 50 + Math.cos(angle) * geometry.orbitR,
        y: 50 + Math.sin(angle) * geometry.orbitR,
      };
    });
  }, [tiles, geometry.orbitR]);

  const rimRivets = useMemo(() => {
    const total = 16;
    return Array.from({ length: total }, (_, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / total;
      return {
        x: 50 + Math.cos(angle) * 47.6,
        y: 50 + Math.sin(angle) * 47.6,
      };
    });
  }, []);

  const writeRibbonDom = (slots: number[], tip: Point | null) => {
    const pts: Point[] = [];
    for (let i = 0; i < slots.length; i += 1) {
      const pt = positions[slots[i]];
      if (pt) pts.push(pt);
    }
    if (tip && pts.length > 0 && feedback === "idle") {
      pts.push(tip);
    }
    const d = buildPathString(pts);
    glowPathRef.current?.setAttribute("d", d);
    shadowPathRef.current?.setAttribute("d", d);
    mainPathRef.current?.setAttribute("d", d);
    corePathRef.current?.setAttribute("d", d);

    if (tip && slots.length > 0 && feedback === "idle") {
      const cx = tip.x.toFixed(1);
      const cy = tip.y.toFixed(1);
      tipGlowRef.current?.setAttribute("cx", cx);
      tipGlowRef.current?.setAttribute("cy", cy);
      tipGlowRef.current?.setAttribute("opacity", "1");
      tipDotRef.current?.setAttribute("cx", cx);
      tipDotRef.current?.setAttribute("cy", cy);
      tipDotRef.current?.setAttribute("opacity", "1");
    } else {
      tipGlowRef.current?.setAttribute("opacity", "0");
      tipDotRef.current?.setAttribute("opacity", "0");
    }
  };

  const scheduleRibbonFrame = (tip: Point | null) => {
    pendingTipRef.current = tip;
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      writeRibbonDom(pathRef.current, draggingRef.current ? pendingTipRef.current : null);
    });
  };

  useEffect(() => {
    writeRibbonDom(selectedSlots, draggingRef.current ? pendingTipRef.current : null);
  });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const toLocalPoint = (clientX: number, clientY: number, useCachedRect = false): Point | null => {
    let rect = useCachedRect ? wheelRectRef.current : null;
    if (!rect) {
      const el = wheelRef.current;
      if (!el) return null;
      rect = el.getBoundingClientRect();
      wheelRectRef.current = rect;
    }
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    };
  };

  const findHitSlot = (point: Point): number => {
    let bestIndex = -1;
    let bestDist = Infinity;
    for (let i = 0; i < positions.length; i += 1) {
      const dist = Math.hypot(point.x - positions[i].x, point.y - positions[i].y);
      if (dist <= geometry.hitR && dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }
    return bestIndex;
  };

  const updatePath = (next: number[]) => {
    pathRef.current = next;
    writeRibbonDom(next, draggingRef.current ? pendingTipRef.current : null);
    onChangePath(next);
  };

  const applyHit = (hit: number) => {
    const current = pathRef.current;
    const last = current[current.length - 1];
    const prev = current.length >= 2 ? current[current.length - 2] : -1;
    if (hit === last) return;

    if (hit === prev) {
      gestureDraggedRef.current = true;
      popLastOnReleaseRef.current = false;
      updatePath(current.slice(0, -1));
      onBacktrack?.();
      return;
    }

    if (!current.includes(hit)) {
      gestureDraggedRef.current = true;
      popLastOnReleaseRef.current = false;
      updatePath([...current, hit]);
      onSlotAdded?.(hit);
    }
  };

  /** Process one pointer segment, catching fast swipes that jump between tiles. */
  const processSegment = (from: Point | null, to: Point) => {
    if (!from) {
      const hit = findHitSlot(to);
      if (hit !== -1) applyHit(hit);
      return;
    }
    const candidates: Array<{ slot: number; t: number; dist: number }> = [];
    for (let i = 0; i < positions.length; i += 1) {
      const { dist, t } = projectOntoSegment(positions[i], from, to);
      if (dist <= geometry.hitR) {
        candidates.push({ slot: i, t, dist });
      }
    }
    if (candidates.length === 0) return;
    candidates.sort((a, b) => a.t - b.t || a.dist - b.dist);
    for (let i = 0; i < candidates.length; i += 1) {
      applyHit(candidates[i].slot);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const target = event.target as Element | null;
    if (target?.closest("[data-shuffle-btn]")) return;

    const point = toLocalPoint(event.clientX, event.clientY, false);
    if (!point) return;

    const hit = findHitSlot(point);
    if (hit === -1) {
      if (pathRef.current.length > 0 && feedback === "idle") {
        updatePath([]);
      }
      return;
    }

    event.preventDefault();
    onStartGesture();

    // If a feedback flash from the previous word was active, begin fresh.
    const current = feedback === "idle" ? pathRef.current : [];

    draggingRef.current = true;
    pointerIdRef.current = event.pointerId;
    gestureDraggedRef.current = false;
    popLastOnReleaseRef.current = false;
    lastPointRef.current = point;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events where pointer capture is unavailable.
    }

    const clamped = clampToWheel(point);
    pendingTipRef.current = clamped;
    setIsDragging(true);

    if (current.length === 0) {
      updatePath([hit]);
      onSlotAdded?.(hit);
    } else if (hit === current[current.length - 1]) {
      popLastOnReleaseRef.current = true;
      updatePath(current);
    } else if (!current.includes(hit)) {
      const next = [...current, hit];
      updatePath(next);
      onSlotAdded?.(hit);
    } else {
      updatePath(current);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    event.preventDefault();

    const native = event.nativeEvent as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };
    const samples =
      typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    const list = samples.length > 0 ? samples : [native];

    let lastClamped: Point | null = null;
    for (let i = 0; i < list.length; i += 1) {
      const sample = list[i];
      const point = toLocalPoint(sample.clientX, sample.clientY, true);
      if (!point) continue;
      processSegment(lastPointRef.current, point);
      lastPointRef.current = point;
      lastClamped = clampToWheel(point);
    }

    if (lastClamped) {
      scheduleRibbonFrame(lastClamped);
    }
  };

  const finishGesture = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
    lastPointRef.current = null;
    pendingTipRef.current = null;
    wheelRectRef.current = null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsDragging(false);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic events.
    }

    if (cancelled) {
      updatePath([]);
      return;
    }

    const current = pathRef.current;
    if (gestureDraggedRef.current) {
      if (current.length >= 2) {
        writeRibbonDom(current, null);
        onSubmitPath(current);
      } else {
        updatePath([]);
      }
      return;
    }

    if (popLastOnReleaseRef.current) {
      updatePath(current.slice(0, -1));
      onBacktrack?.();
    } else {
      writeRibbonDom(current, null);
    }
  };

  const palette = useMemo(() => {
    switch (feedback) {
      case "success":
        return {
          glow: "rgba(95, 227, 194, 0.55)",
          main: "#5ce0be",
          core: "#ebfff8",
          tip: "#8ff5d9",
        };
      case "already":
        return {
          glow: "rgba(244, 217, 150, 0.55)",
          main: "#ecc064",
          core: "#fff7dc",
          tip: "#ffe29a",
        };
      case "error":
        return {
          glow: "rgba(224, 106, 86, 0.55)",
          main: "#d8604d",
          core: "#ffe2dc",
          tip: "#f08c7a",
        };
      default:
        if (theme === "turquoise") {
          return {
            glow: "rgba(116, 240, 232, 0.5)",
            main: "#57d6cf",
            core: "#ecfffe",
            tip: "#a9fbf5",
          };
        }
        if (theme === "jade") {
          return {
            glow: "rgba(198, 240, 170, 0.48)",
            main: "#b6e08f",
            core: "#f7fff0",
            tip: "#dcf5c4",
          };
        }
        if (theme === "lapis") {
          return {
            glow: "rgba(255, 223, 140, 0.55)",
            main: "#f2c65e",
            core: "#fff9e5",
            tip: "#ffe296",
          };
        }
        return {
          glow: "rgba(244, 217, 150, 0.48)",
          main: "#e8bb62",
          core: "#fff6da",
          tip: "#f7dfa7",
        };
    }
  }, [feedback, theme]);

  const themeClass =
    theme === "turquoise"
      ? "copper-wheel-turquoise"
      : theme === "jade"
        ? "copper-wheel-jade"
        : theme === "lapis"
          ? "copper-wheel-lapis"
          : "copper-wheel";

  const staticPathData = useMemo(() => {
    const pts = selectedSlots
      .map((slot) => positions[slot])
      .filter((pt): pt is Point => Boolean(pt));
    return buildPathString(pts);
  }, [selectedSlots, positions]);

  return (
    <div className={cn("relative mx-auto aspect-square w-full max-w-[316px]", feedback === "error" && "animate-shake")}>
      {/* Soft warm pedestal shadow underneath the tray (zero live blur cost) */}
      <div
        className="pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(closest-side,rgba(244,217,150,0.22),transparent_72%)]"
        aria-hidden="true"
      />

      {/* Outer liquid-glass tray & silky-smooth touch drag surface */}
      <div
        ref={wheelRef}
        data-testid="circular-letter-tray"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => finishGesture(event, false)}
        onPointerCancel={(event) => finishGesture(event, true)}
        onLostPointerCapture={(event) => finishGesture(event, false)}
        onDragStart={(event) => event.preventDefault()}
        style={{ touchAction: "none" }}
        className={cn(themeClass, "relative h-full w-full touch-none select-none overflow-hidden rounded-full")}
        role="group"
        aria-label="سینی دایره‌ای حروف"
      >
        {/* Decorative brass rim ring & engraved Persian rosette inside the tray */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="traySheen" cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffe8c4" stopOpacity="0.34" />
              <stop offset="48%" stopColor="#d99a62" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#3c1b09" stopOpacity="0.46" />
            </radialGradient>
            <radialGradient id="trayBowl" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#d2955e" stopOpacity="0.45" />
              <stop offset="68%" stopColor="#94582f" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#46220e" stopOpacity="0.48" />
            </radialGradient>
          </defs>

          {/* Outer inner bevel & inner bowl */}
          <circle cx="50" cy="50" r="49" fill="url(#traySheen)" />
          <circle cx="50" cy="50" r="45.2" fill="url(#trayBowl)" stroke="#f4d996" strokeOpacity="0.34" strokeWidth="0.45" />
          <circle cx="50" cy="50" r="46.2" fill="none" stroke="#3c1e0c" strokeOpacity="0.45" strokeWidth="0.55" />

          {/* Tiny embossed rim beads / rivets */}
          {rimRivets.map((rivet, index) => (
            <circle
              key={index}
              cx={rivet.x}
              cy={rivet.y}
              r={index % 2 === 0 ? 0.8 : 0.55}
              fill={index % 2 === 0 ? "#f7dfb0" : "#e2b870"}
              fillOpacity={index % 2 === 0 ? 0.62 : 0.42}
            />
          ))}

          {/* Faint hammered engraving guide ring passing behind the letters */}
          <circle
            cx="50"
            cy="50"
            r={geometry.orbitR}
            fill="none"
            stroke="#ffe4b5"
            strokeOpacity="0.18"
            strokeWidth="0.45"
            strokeDasharray="1.8 2.4"
          />

          {/* Subtle engraved 8-point Persian Shamsa rosette at tray center */}
          <g stroke="#f4d996" strokeOpacity="0.16" fill="none" strokeWidth="0.45">
            <path d="M50 24 L56 40 L72 44 L59 54 L63 70 L50 61 L37 70 L41 54 L28 44 L44 40 Z" />
            <circle cx="50" cy="50" r="22" strokeDasharray="1.2 1.8" />
            <circle cx="50" cy="50" r="15.5" strokeOpacity="0.24" />
          </g>
        </svg>

        {/* Subtle brass-and-teal shuffle button nestled in the center */}
        <button
          type="button"
          data-shuffle-btn="true"
          data-testid="wheel-shuffle-btn"
          onClick={onShuffle}
          disabled={disabled}
          aria-label="بچرخون — جابه‌جایی حروف"
          title="بچرخون"
          className={cn(
            "wheel-center-btn absolute left-1/2 top-1/2 z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition duration-200",
            isDragging && "pointer-events-none opacity-45 scale-95",
            !isDragging && "hover:brightness-110 active:scale-95"
          )}
          style={{
            width: `${geometry.centerPct}%`,
            height: `${geometry.centerPct}%`,
          }}
        >
          <span
            key={shuffleSpinKey}
            className="flex flex-col items-center justify-center gap-0.5 text-gold-light"
            style={
              shuffleSpinKey > 0
                ? { animation: "wheel-shuffle-spin 420ms cubic-bezier(0.22, 1, 0.36, 1)" }
                : undefined
            }
          >
            <ShuffleIcon className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
        </button>

        {/* Live SVG connector ribbon updated directly via rAF refs (0 React re-renders while dragging) */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path ref={glowPathRef} d={staticPathData} stroke={palette.glow} strokeWidth={7.4} />
            <path
              ref={shadowPathRef}
              d={staticPathData}
              stroke="#3c220c"
              strokeOpacity="0.28"
              strokeWidth={4.6}
              transform="translate(0, 0.5)"
            />
            <path ref={mainPathRef} d={staticPathData} stroke={palette.main} strokeWidth={3.6} />
            <path ref={corePathRef} d={staticPathData} stroke={palette.core} strokeOpacity="0.82" strokeWidth={1.15} />
          </g>
          {selectedSlots.map((slot, order) => {
            const pt = positions[slot];
            if (!pt) return null;
            return (
              <circle
                key={`${slot}-${order}`}
                cx={pt.x}
                cy={pt.y}
                r={order === 0 ? 2.4 : 1.7}
                fill={palette.core}
                fillOpacity="0.85"
              />
            );
          })}
          <circle ref={tipGlowRef} cx={50} cy={50} r={3.6} fill={palette.glow} opacity={0} />
          <circle
            ref={tipDotRef}
            cx={50}
            cy={50}
            r={1.8}
            fill={palette.tip}
            stroke="#fff8e0"
            strokeWidth="0.5"
            opacity={0}
          />
        </svg>

        {/* Circular porcelain letter tiles positioned around the tray */}
        {tiles.map((item, slotIndex) => {
          const pos = positions[slotIndex];
          const orderIndex = selectedSlots.indexOf(slotIndex);
          const isSelected = orderIndex !== -1;

          return (
            <div
              key={item.id}
              data-testid={`wheel-tile-${slotIndex}`}
              data-slot={slotIndex}
              data-letter={item.letter}
              data-selected={isSelected ? "1" : "0"}
              role="button"
              tabIndex={-1}
              aria-label={`حرف ${item.letter}`}
              className={cn(
                "wheel-tile absolute z-30 grid place-items-center rounded-full font-display leading-none",
                geometry.fontClass,
                isSelected && feedback === "idle" && "wheel-tile-active",
                isSelected && feedback === "success" && "wheel-tile-success",
                isSelected && feedback === "already" && "wheel-tile-already",
                isSelected && feedback === "error" && "wheel-tile-error"
              )}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${geometry.tileR * 2}%`,
                height: `${geometry.tileR * 2}%`,
                transform: `translate(-50%, -50%) scale(${isSelected ? 1.12 : 1})`,
              }}
            >
              <span className="pointer-events-none select-none pt-[0.04em]">{item.letter}</span>
              {isSelected && feedback === "idle" && orderIndex === 0 && (
                <span
                  className="pointer-events-none absolute -top-0.5 right-1/2 h-1.5 w-1.5 translate-x-1/2 rounded-full bg-[#fff9e2] shadow"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
