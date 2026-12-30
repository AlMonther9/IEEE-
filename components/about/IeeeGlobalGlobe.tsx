"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import createGlobe, { type Arc, type Globe, type Marker } from "cobe";
import { useReducedMotion } from "motion/react";

/**
 * Exact spherical angles for `cobe@2.2.1` so `[lat, lng]` faces dead-center.
 * Derived from cobe's projection:
 *   r = lng * PI/180 - PI
 *   phi + r = PI/2  =>  phi = 1.5 * PI - lng * PI/180
 */
function locationToAngles(lat: number, lng: number): [number, number] {
  const phi = Math.PI * 1.5 - (lng * Math.PI) / 180;
  const theta = (lat * Math.PI) / 180;
  return [phi, theta];
}

// Qena — South Valley University Student Branch (IEEE Region 8 · Egypt Section)
const EGYPT_SVU: [number, number] = [26.1551, 32.716];
const EGYPT_CAIRO: [number, number] = [30.0444, 31.2357];

const [EGYPT_PHI, EGYPT_THETA] = locationToAngles(24, 31.5);

// IEEE Global Presence spanning Regions 1–10 converging on Region 8 (Egypt)
const IEEE_HUBS: Array<{
  id: string;
  label: string;
  location: [number, number];
  size: number;
  color: [number, number, number];
}> = [
  // Primary Golden Beacon: Egypt — SVU Qena & Cairo (Region 8)
  {
    id: "svu-qena",
    label: "Qena · SVU",
    location: EGYPT_SVU,
    size: 0.095,
    color: [0.99, 0.78, 0.14],
  },
  {
    id: "cairo",
    label: "Egypt Section",
    location: EGYPT_CAIRO,
    size: 0.055,
    color: [0.99, 0.84, 0.35],
  },
  // Region 1–6 (North America / IEEE HQ)
  {
    id: "ieee-hq",
    label: "IEEE HQ",
    location: [40.5549, -74.4643],
    size: 0.055,
    color: [0.36, 0.64, 1.0],
  },
  {
    id: "sf",
    label: "Silicon Valley",
    location: [37.7749, -122.4194],
    size: 0.04,
    color: [0.32, 0.56, 0.98],
  },
  // Region 7 (Canada)
  {
    id: "toronto",
    label: "Canada",
    location: [43.6532, -79.3832],
    size: 0.038,
    color: [0.32, 0.56, 0.98],
  },
  // Region 8 (EMEA — Europe, Middle East & Africa)
  {
    id: "london",
    label: "London",
    location: [51.5072, -0.1276],
    size: 0.045,
    color: [0.44, 0.72, 1.0],
  },
  {
    id: "munich",
    label: "Munich",
    location: [48.1351, 11.582],
    size: 0.04,
    color: [0.44, 0.72, 1.0],
  },
  {
    id: "riyadh",
    label: "Riyadh",
    location: [24.7136, 46.6753],
    size: 0.04,
    color: [0.55, 0.78, 1.0],
  },
  {
    id: "nairobi",
    label: "Nairobi",
    location: [-1.2921, 36.8219],
    size: 0.038,
    color: [0.44, 0.72, 1.0],
  },
  // Region 9 (Latin America)
  {
    id: "saopaulo",
    label: "São Paulo",
    location: [-23.5505, -46.6333],
    size: 0.042,
    color: [0.32, 0.56, 0.98],
  },
  // Region 10 (Asia-Pacific)
  {
    id: "bangalore",
    label: "Bengaluru",
    location: [12.9716, 77.5946],
    size: 0.046,
    color: [0.36, 0.64, 1.0],
  },
  {
    id: "singapore",
    label: "Singapore",
    location: [1.3521, 103.8198],
    size: 0.042,
    color: [0.36, 0.64, 1.0],
  },
  {
    id: "tokyo",
    label: "Tokyo",
    location: [35.6762, 139.6503],
    size: 0.046,
    color: [0.36, 0.64, 1.0],
  },
  {
    id: "sydney",
    label: "Sydney",
    location: [-33.8688, 151.2093],
    size: 0.038,
    color: [0.32, 0.56, 0.98],
  },
];

const STATIC_MARKERS: Marker[] = IEEE_HUBS.map(({ location, size, color }) => ({
  location,
  size,
  color,
}));

// Global network arcs linking IEEE regions directly to Egypt (SVU, Region 8)
const ARC_ROUTES: Array<{
  from: [number, number];
  to: [number, number];
  color: [number, number, number];
  phaseOffset: number;
}> = [
  {
    from: [40.5549, -74.4643],
    to: EGYPT_SVU,
    color: [0.98, 0.78, 0.18],
    phaseOffset: 0.0,
  },
  {
    from: [51.5072, -0.1276],
    to: EGYPT_SVU,
    color: [0.42, 0.7, 1.0],
    phaseOffset: 0.18,
  },
  {
    from: [48.1351, 11.582],
    to: EGYPT_SVU,
    color: [0.35, 0.62, 1.0],
    phaseOffset: 0.34,
  },
  {
    from: [12.9716, 77.5946],
    to: EGYPT_SVU,
    color: [0.98, 0.78, 0.18],
    phaseOffset: 0.5,
  },
  {
    from: [35.6762, 139.6503],
    to: EGYPT_SVU,
    color: [0.38, 0.66, 1.0],
    phaseOffset: 0.66,
  },
  {
    from: [-23.5505, -46.6333],
    to: EGYPT_SVU,
    color: [0.32, 0.58, 0.98],
    phaseOffset: 0.82,
  },
  {
    from: [-1.2921, 36.8219],
    to: EGYPT_SVU,
    color: [0.98, 0.82, 0.28],
    phaseOffset: 0.42,
  },
];

function buildAnimatedArcs(timeSec: number, animated: boolean): Arc[] {
  if (!animated) {
    return ARC_ROUTES.map(({ from, to, color }) => ({
      from,
      to,
      color,
      progress: 1,
    }));
  }

  return ARC_ROUTES.map(({ from, to, color, phaseOffset }) => {
    // Smooth continuous traveling light beam from each IEEE region into Egypt
    const cycle = (timeSec * 0.22 + phaseOffset) % 1.35;
    const end = Math.min(1, cycle);
    const start = Math.max(0, cycle - 0.55);
    return {
      from,
      to,
      color,
      progress: [start, Math.max(start + 0.02, end)],
    };
  });
}

export default function IeeeGlobalGlobe({
  onInteract,
}: {
  onInteract?: () => void;
} = {}) {
  const reducedMotion = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<Globe | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [focusMode, setFocusMode] = useState<"egypt" | "orbit">("egypt");
  const [isReady, setIsReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Mutable animation refs to keep 60fps completely outside React re-renders
  const stateRef = useRef({
    // Start slightly rotated west so the entrance glides smoothly onto Egypt
    phi: reducedMotion ? EGYPT_PHI : EGYPT_PHI - 0.85,
    theta: reducedMotion ? EGYPT_THETA : 0.22,
    targetPhi: EGYPT_PHI,
    targetTheta: EGYPT_THETA,
    velocityPhi: 0,
    isDragging: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
    isVisible: true,
    isPaused: false,
    focusMode: "egypt" as "egypt" | "orbit",
    reducedMotion,
    width: 0,
    height: 0,
  });

  useEffect(() => {
    stateRef.current.isPaused = isPaused;
  }, [isPaused]);

  useEffect(() => {
    stateRef.current.focusMode = focusMode;
  }, [focusMode]);

  useEffect(() => {
    stateRef.current.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  const handleFocusEgypt = useCallback(() => {
    onInteract?.();
    setFocusMode("egypt");
    const s = stateRef.current;
    // Normalize current phi so the camera takes the shortest arc back to Egypt
    const twoPi = Math.PI * 2;
    const diff =
      ((((EGYPT_PHI - s.phi) % twoPi) + Math.PI * 3) % twoPi) - Math.PI;
    s.targetPhi = s.phi + diff;
    s.targetTheta = EGYPT_THETA;
    s.velocityPhi = 0;

    if (s.reducedMotion && globeRef.current) {
      s.phi = EGYPT_PHI;
      s.theta = EGYPT_THETA;
      globeRef.current.update({ phi: s.phi, theta: s.theta });
    }
  }, [onInteract]);

  const handleStartGlobalOrbit = useCallback(() => {
    onInteract?.();
    setFocusMode("orbit");
    if (isPaused) setIsPaused(false);
  }, [isPaused, onInteract]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const stage = stageRef.current;
    if (!host || !stage) return;

    // Create <canvas> imperatively so cobe's internal wrapper never conflicts with React DOM reconciliation
    host.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.contain = "layout paint size";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const measure = () => {
      const rect = host.getBoundingClientRect();
      const size = Math.max(240, Math.round(rect.width));
      stateRef.current.width = size;
      stateRef.current.height = size;
      return size;
    };

    const initialSize = measure();
    const isMobile = window.innerWidth < 640;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const s = stateRef.current;
    if (s.reducedMotion) {
      s.phi = EGYPT_PHI;
      s.theta = EGYPT_THETA;
    }

    let globe: Globe | null = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr,
        width: initialSize,
        height: initialSize,
        phi: s.phi,
        theta: s.theta,
        dark: 1,
        diffuse: 1.6,
        scale: 1.04,
        mapSamples: isMobile ? 12000 : 18000,
        mapBrightness: 6.2,
        mapBaseBrightness: 0.08,
        baseColor: [0.09, 0.2, 0.48],
        markerColor: [0.99, 0.78, 0.14],
        glowColor: [0.16, 0.4, 0.94],
        markers: STATIC_MARKERS,
        arcs: buildAnimatedArcs(0, !s.reducedMotion),
        arcColor: [0.38, 0.66, 1.0],
        arcWidth: 0.48,
        arcHeight: 0.28,
        markerElevation: 0.03,
        opacity: 0.96,
      });
    } catch {
      // Gracefully degrade if WebGL is unavailable on the device
      return () => {
        host.innerHTML = "";
      };
    }

    globeRef.current = globe;
    const readyTimer = window.setTimeout(() => setIsReady(true), 40);

    // Pause rendering automatically when scrolled out of viewport
    const observer = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.isVisible = Boolean(entry?.isIntersecting);
      },
      { rootMargin: "120px" }
    );
    observer.observe(stage);

    const resizeObserver = new ResizeObserver(() => {
      const nextSize = measure();
      globeRef.current?.update({ width: nextSize, height: nextSize });
    });
    resizeObserver.observe(host);

    let rafId = 0;
    let lastTimestamp = performance.now();
    let elapsedSec = 0;

    // Gentle sway offset around Egypt when focused so the scene breathes cinematically
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const cur = stateRef.current;
      if (!cur.isVisible || !globeRef.current) return;
      if (cur.reducedMotion) return;

      if (!cur.isPaused) {
        elapsedSec += dt;
      }

      if (!cur.isDragging) {
        if (Math.abs(cur.velocityPhi) > 0.0001) {
          cur.phi += cur.velocityPhi;
          cur.velocityPhi *= 0.93;
          cur.targetPhi = cur.phi;
        } else if (!cur.isPaused) {
          if (cur.focusMode === "orbit") {
            cur.phi += dt * 0.22;
            cur.targetPhi = cur.phi;
            cur.theta += (0.28 - cur.theta) * Math.min(1, dt * 2.2);
          } else {
            // Smooth camera glide onto Egypt / Region 8 with gentle breathing drift
            const breathOffset = Math.sin(elapsedSec * 0.45) * 0.14;
            const desiredPhi = cur.targetPhi + breathOffset;
            cur.phi += (desiredPhi - cur.phi) * Math.min(1, dt * 2.6);
            cur.theta += (cur.targetTheta - cur.theta) * Math.min(1, dt * 2.6);
          }
        }
      }

      globeRef.current.update({
        phi: cur.phi,
        theta: cur.theta,
        arcs: buildAnimatedArcs(elapsedSec, !cur.isPaused),
      });
    };

    if (!s.reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.clearTimeout(readyTimer);
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      globe?.destroy();
      globeRef.current = null;
      host.innerHTML = "";
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onInteract?.();
    const s = stateRef.current;
    s.isDragging = true;
    s.pointerId = event.pointerId;
    s.lastX = event.clientX;
    s.lastY = event.clientY;
    s.velocityPhi = 0;
    if (event.pointerType !== "touch") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setIsDragging(true);
    setFocusMode("orbit");
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.isDragging || s.pointerId !== event.pointerId) return;
    const dx = event.clientX - s.lastX;
    const dy = event.clientY - s.lastY;
    s.lastX = event.clientX;
    s.lastY = event.clientY;

    const deltaPhi = dx * 0.0065;
    s.phi += deltaPhi;
    s.theta = Math.max(-0.6, Math.min(0.95, s.theta + dy * 0.005));
    s.velocityPhi = deltaPhi * 0.7;

    if (s.reducedMotion || s.isPaused) {
      globeRef.current?.update({ phi: s.phi, theta: s.theta });
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (s.pointerId !== event.pointerId) return;
    s.isDragging = false;
    s.pointerId = -1;
    setIsDragging(false);
  };

  return (
    <div ref={stageRef} className="relative mx-auto flex w-full flex-col items-center">
      {/* Cinematic Atmospheric Horizon Glow behind the 3D Sphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(28,78,216,0.34)_0%,rgba(28,78,216,0.12)_45%,transparent_72%)] blur-2xl sm:h-[460px] sm:w-[460px] lg:h-[540px] lg:w-[540px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[44%] left-1/2 h-[140px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.14)_0%,transparent_70%)] blur-2xl"
      />

      {/* Interactive 3D Globe Canvas Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="img"
        aria-label="Interactive 3D globe highlighting IEEE global regions connected to Egypt and South Valley University in IEEE Region 8"
        className={`relative aspect-square w-full max-w-[330px] select-none touch-pan-y sm:max-w-[440px] lg:max-w-[520px] ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div
          ref={canvasHostRef}
          className={`h-full w-full transition-opacity duration-1000 motion-reduce:transition-none ${
            isReady ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Subtle Editorial Telemetry & Accessible Motion Controls (No pills or cards) */}
      <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-3.5 text-[11px] font-medium tracking-[0.14em] text-white/55 uppercase">
        <span className="inline-flex items-center gap-2 text-white/80">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-primary-yellow shadow-[0_0_8px_rgba(251,191,36,0.85)]"
          />
          Qena, Egypt · IEEE Region 8
        </span>

        <span aria-hidden="true" className="hidden h-3 w-px bg-white/15 sm:inline-block" />

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleFocusEgypt}
            className={`cursor-pointer pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
              focusMode === "egypt"
                ? "border-b border-primary-yellow text-primary-yellow"
                : "text-white/55 hover:text-white"
            }`}
          >
            Focus Egypt
          </button>

          <button
            type="button"
            onClick={handleStartGlobalOrbit}
            className={`cursor-pointer pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
              focusMode === "orbit"
                ? "border-b border-primary-blue text-blue-300"
                : "text-white/55 hover:text-white"
            }`}
          >
            Global Orbit
          </button>

          <button
            type="button"
            onClick={() => {
              onInteract?.();
              setIsPaused((prev) => !prev);
            }}
            className="cursor-pointer pb-0.5 text-white/50 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue motion-reduce:hidden"
          >
            {isPaused ? "Play" : "Pause"}
          </button>
        </div>
      </div>
    </div>
  );
}
