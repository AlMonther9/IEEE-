"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LaserFlowProps {
  /** Optional DOM element the beam lands on, splashes across, and spills over. */
  surfaceRef?: RefObject<HTMLElement | null>;
  /** Horizontal alignment of the beam (0 = left edge, 0.5 = center, 1 = right edge). */
  beamPosition?: number;
  /** Fallback landing height from top (0 = top, 1 = bottom) when no `surfaceRef` is given. */
  surfaceLevel?: number;
  /** Primary hex color of the laser beam and atmospheric glow. */
  color?: string;
  /** Overall brightness multiplier. */
  intensity?: number;
  /** Thickness multiplier for the core beam and surrounding sheath. */
  beamWidth?: number;
  /** Intensity of the impact splash where the beam hits the surface. */
  flare?: number;
  /** Lateral spread of the glow along the surface edge. */
  spread?: number;
  /** Intensity of light pouring over the corners of the target surface. */
  spill?: number;
  /** Atmospheric volumetric fog strength (0 disables fog). */
  fog?: number;
  /** Flowing glittering dust particle intensity. */
  dust?: number;
  /** Fine horizontal energy streaks along the splash. */
  streaks?: number;
  /** Subtle breathing pulse amplitude. */
  pulse?: number;
  /** Animation speed multiplier (0 freezes time). */
  speed?: number;
  /** Seed for procedural GLSL noise variations. */
  seed?: number;
  /** Interactive cursor illumination radius in pixels. */
  revealRadius?: number;
  /** Interactive cursor illumination strength (0..1). */
  revealOpacity?: number;
  /** Smooth drop-in intro animation on mount. */
  intro?: boolean;
  /** Freeze animation externally. */
  freeze?: boolean;
  /** Show a subtle accessible Pause / Play animation toggle button (WCAG 2.2.2). */
  showMotionToggle?: boolean;
  /** Performance cap for high-DPI displays. */
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;

uniform vec2 uResolution;
uniform float uTime;
uniform float uIntro;
uniform float uBeamX;
uniform float uSurfaceY;
uniform vec4 uSurfaceBounds; // x: left, y: right, z: top(uvY), w: bottom(uvY)
uniform vec3 uColor;
uniform float uIntensity;
uniform float uBeamWidth;
uniform float uFlare;
uniform float uSpread;
uniform float uSpill;
uniform float uFog;
uniform float uDust;
uniform float uStreaks;
uniform float uPulse;
uniform float uSeed;
uniform vec3 uMouse; // x, y in uv space (0..1), z = hover strength
uniform float uRevealRadius;
uniform float uRevealOpacity;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345) + uSeed * 17.13);
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = rot * p * 2.05 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

float sparkLayer(vec2 uv, float scale, float t, float speedMul) {
  vec2 p = uv * scale;
  p.y += t * speedMul;
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  float rnd = hash21(id);
  vec2 offset = vec2(hash21(id + 13.7) - 0.5, hash21(id + 41.3) - 0.5) * 0.62;
  float d = length(f - offset);
  float twinkle = 0.55 + 0.45 * sin(t * 1.9 + rnd * 6.2831);
  float star = smoothstep(0.11, 0.0, d) * step(0.76, rnd) * twinkle;
  return star;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  // Surface geometry in WebGL UV space (y = 1 at top, y = 0 at bottom)
  float surfY = clamp(uSurfaceY, 0.08, 0.85);
  float surfLeft = uSurfaceBounds.x;
  float surfRight = uSurfaceBounds.y;
  float surfWidth = max(surfRight - surfLeft, 0.25);

  // Smooth intro drop progress from top (1.0) down to surfY
  float dropTip = mix(1.08, surfY, smoothstep(0.0, 0.72, uIntro));
  float splashIntro = smoothstep(0.42, 1.0, uIntro);

  // Slow organic breathing (well below 1 Hz)
  float breathe = 1.0 + 0.07 * uPulse * sin(uTime * 1.35);

  // ── 1. Vertical Laser Beam ─────────────────────────────────────────────
  float dx = (uv.x - uBeamX) * aspect;
  float aboveSurface = smoothstep(surfY - 0.035, surfY + 0.015, uv.y);
  float aboveTip = smoothstep(dropTip - 0.06, dropTip + 0.04, uv.y);
  float beamMask = aboveSurface * aboveTip;

  // Subtle flow turbulence inside the beam
  float flowWave = fbm(vec2(dx * 5.0, uv.y * 5.5 + uTime * 1.15));
  float wobble = (flowWave - 0.5) * 0.016 * uBeamWidth;
  float adx = abs(dx + wobble * (1.0 - smoothstep(0.0, 0.35, uv.y - surfY)));

  // Slight natural focus taper toward impact point
  float heightNorm = clamp((uv.y - surfY) / max(1.0 - surfY, 0.001), 0.0, 1.0);
  float taper = mix(0.85, 1.35, heightNorm);
  float w = max(uBeamWidth, 0.25) * taper;

  // Core filament + energetic sheath + atmospheric halo
  float core = exp(-adx * (72.0 / w)) * (0.85 + 0.18 * flowWave);
  float innerSheath = exp(-adx * (22.0 / w)) * (0.68 + 0.28 * flowWave);
  float outerHalo = exp(-adx * (6.2 / w)) * (0.36 + 0.2 * flowWave);
  float beamEnergy = (core * 1.15 + innerSheath * 0.65 + outerHalo * 0.28) * beamMask * breathe;

  // Downward streaming energy pulses along beam axis
  float beamStream = sin(uv.y * 28.0 + uTime * 4.2 + flowWave * 4.0) * 0.5 + 0.5;
  beamEnergy += core * beamStream * 0.2 * beamMask;

  // ── 2. Impact Flare / Splash on Target Surface ─────────────────────────
  vec2 impactDelta = vec2((uv.x - uBeamX) * aspect, (uv.y - surfY) * 1.45);
  float impactDist = length(impactDelta);
  float flareTight = exp(-impactDist * (11.5 / max(uFlare, 0.3))) * 0.85;
  float flareWide = exp(-impactDist * (3.8 / max(uFlare, 0.3))) * 0.38;
  float impactGlow = (flareTight + flareWide) * splashIntro * breathe;

  // ── 3. Lateral Spread along Surface Edge & Streaming Streaks ───────────
  float dySurf = uv.y - surfY;
  // Tighter below the top edge, softer rising vapor above the edge
  float edgeThickness = dySurf >= 0.0 ? 0.095 : 0.036;
  float edgeLine = exp(-abs(dySurf) / edgeThickness);

  // Horizontal falloff across the surface span
  float horizDist = abs(uv.x - uBeamX) / max(surfWidth * 0.55 * uSpread, 0.15);
  float insideSpan = smoothstep(surfLeft - 0.05, surfLeft + 0.02, uv.x)
                   * smoothstep(surfRight + 0.05, surfRight - 0.02, uv.x);
  float edgeEnergy = edgeLine * exp(-horizDist * 1.45) * (0.35 + 0.65 * insideSpan);

  // Outward-flowing streaks radiating left & right from impact
  float dirDist = abs(uv.x - uBeamX);
  float streakNoise = fbm(vec2(dirDist * 12.0 - uTime * 1.4, dySurf * 34.0));
  float streakBand = exp(-abs(dySurf) / 0.022) * exp(-horizDist * 1.35) * insideSpan;
  float streaksGlow = streakBand * pow(streakNoise, 1.5) * 1.35 * uStreaks;

  float surfaceSplash = (edgeEnergy * 0.85 + streaksGlow) * splashIntro * breathe;

  // ── 4. Corner Spill / Light Pouring Over Edges ─────────────────────────
  float belowSurf = smoothstep(surfY + 0.03, surfY - 0.04, uv.y);
  float spillFadeY = exp(-max(surfY - uv.y, 0.0) * (3.4 / max(uSpill, 0.25)));
  float leftCornerDist = abs(uv.x - surfLeft) * aspect;
  float rightCornerDist = abs(uv.x - surfRight) * aspect;
  float spillFlow = fbm(vec2(uv.x * 9.0, uv.y * 8.0 + uTime * 0.95));

  float leftSpill = exp(-leftCornerDist * 14.0) * belowSurf * spillFadeY * (0.65 + 0.55 * spillFlow);
  float rightSpill = exp(-rightCornerDist * 14.0) * belowSurf * spillFadeY * (0.65 + 0.55 * spillFlow);
  float spillGlow = (leftSpill + rightSpill) * 0.72 * uSpill * splashIntro;

  // Subtle ambient rim glow behind the card grid
  float cardCenterDist = length(vec2((uv.x - 0.5) * aspect * 0.72, (uv.y - (surfY - 0.14)) * 1.6));
  float underCardAmbient = exp(-cardCenterDist * 3.0) * 0.14 * splashIntro;

  // ── 5. Atmospheric Volumetric Fog / Smoke Wisps ────────────────────────
  vec2 fogUv = vec2(uv.x * aspect * 1.6, uv.y * 1.8);
  float fogWarp = fbm(fogUv * 1.4 + vec2(uTime * 0.08, -uTime * 0.14));
  float fogCloud = fbm(fogUv * 2.1 + vec2(fogWarp * 1.35 - uTime * 0.06, -uTime * 0.18));
  float beamFogMask = exp(-abs(dx) * 2.4) * aboveSurface + exp(-impactDist * 2.3) * splashIntro;
  float fogGlow = pow(fogCloud, 1.55) * beamFogMask * uFog * 0.85;

  // ── 6. Glittering Flowing Dust Particles ───────────────────────────────
  vec2 dustUv = vec2(uv.x * aspect, uv.y);
  float dustA = sparkLayer(dustUv, 14.0, uTime, 0.55);
  float dustB = sparkLayer(dustUv + vec2(4.2, 1.9), 24.0, uTime, 0.85);
  float dustZone = clamp(
    exp(-abs(dx) * 4.4) * beamMask +
    exp(-impactDist * 2.8) * splashIntro +
    edgeLine * exp(-horizDist * 1.4) * 0.5 * splashIntro,
    0.0,
    1.0
  );
  float dustGlow = (dustA * 0.6 + dustB * 0.45) * dustZone * uDust * 0.38;

  // ── 7. Interactive Cursor Illumination ─────────────────────────────────
  vec2 mousePx = (uv - uMouse.xy) * uResolution;
  float mouseDist = length(mousePx) / max(uRevealRadius, 40.0);
  float mouseGlow = exp(-mouseDist * mouseDist * 2.1) * uMouse.z * uRevealOpacity * (0.2 + 0.32 * fogCloud);

  // ── 8. Color Composition & Filmic Tone Mapping ─────────────────────────
  // Derive rich dark-mode palette from primary uColor:
  // deep navy shadow -> saturated royal blue -> restrained ice-blue core
  vec3 deepBase = vec3(0.008, 0.015, 0.045);
  vec3 primaryCol = uColor;
  vec3 highlightCol = mix(uColor, vec3(0.45, 0.65, 1.0), 0.38);
  vec3 hotCoreCol = vec3(0.84, 0.91, 1.0);

  vec3 col = deepBase;
  col += primaryCol * (outerHalo * 0.34 * beamMask + flareWide * 0.42 * splashIntro + fogGlow + underCardAmbient + mouseGlow * 0.55);
  col += highlightCol * (innerSheath * 0.52 * beamMask + surfaceSplash * 0.58 + spillGlow * 0.65 + dustGlow * 0.65);
  col += hotCoreCol * (core * 0.42 * beamMask + flareTight * 0.28 * splashIntro + streaksGlow * 0.18 * splashIntro + dustGlow * 0.35);

  col *= uIntensity * 0.42;

  // Soft ACES-like filmic curve for deep luminous saturation without white blowout
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);

  // Seamless dark blend at bottom and subtle vignette on outer edges
  float bottomFade = smoothstep(0.0, 0.16, uv.y);
  float sideVignette = 1.0 - smoothstep(0.35, 1.05, abs(uv.x - 0.5) * 1.5);
  vec3 finalBg = mix(vec3(0.008, 0.016, 0.04), col, clamp(bottomFade * (0.38 + 0.62 * sideVignette), 0.0, 1.0));

  gl_FragColor = vec4(finalBg, 1.0);
}
`;

function hexToRgbNormalized(hex: string): [number, number, number] {
  const cleaned = hex.trim().replace(/^#/, "");
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return [0.22, 0.28, 1.0];
  }
  const num = Number.parseInt(full, 16);
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function LaserFlow({
  surfaceRef,
  beamPosition = 0.5,
  surfaceLevel = 0.58,
  color = "#2537f3",
  intensity = 1.05,
  beamWidth = 1.05,
  flare = 1.0,
  spread = 1.25,
  spill = 0.8,
  fog = 0.22,
  dust = 0.9,
  streaks = 0.95,
  pulse = 0.9,
  speed = 0.9,
  seed = 3,
  revealRadius = 200,
  revealOpacity = 0.3,
  intro = true,
  freeze = false,
  showMotionToggle = true,
  maxDevicePixelRatio = 2,
  className,
  style,
}: LaserFlowProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const isPausedRef = useRef(false);

  // Sync OS prefers-reduced-motion media query
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const effectivePaused = freeze || userPaused || prefersReducedMotion;
  useEffect(() => {
    isPausedRef.current = effectivePaused;
  }, [effectivePaused]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const gl =
      canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      }) ??
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      setWebglFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setWebglFailed(true);
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setWebglFailed(true);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    // Uniform locations
    const locResolution = gl.getUniformLocation(program, "uResolution");
    const locTime = gl.getUniformLocation(program, "uTime");
    const locIntro = gl.getUniformLocation(program, "uIntro");
    const locBeamX = gl.getUniformLocation(program, "uBeamX");
    const locSurfaceY = gl.getUniformLocation(program, "uSurfaceY");
    const locSurfaceBounds = gl.getUniformLocation(program, "uSurfaceBounds");
    const locColor = gl.getUniformLocation(program, "uColor");
    const locIntensity = gl.getUniformLocation(program, "uIntensity");
    const locBeamWidth = gl.getUniformLocation(program, "uBeamWidth");
    const locFlare = gl.getUniformLocation(program, "uFlare");
    const locSpread = gl.getUniformLocation(program, "uSpread");
    const locSpill = gl.getUniformLocation(program, "uSpill");
    const locFog = gl.getUniformLocation(program, "uFog");
    const locDust = gl.getUniformLocation(program, "uDust");
    const locStreaks = gl.getUniformLocation(program, "uStreaks");
    const locPulse = gl.getUniformLocation(program, "uPulse");
    const locSeed = gl.getUniformLocation(program, "uSeed");
    const locMouse = gl.getUniformLocation(program, "uMouse");
    const locRevealRadius = gl.getUniformLocation(program, "uRevealRadius");
    const locRevealOpacity = gl.getUniformLocation(program, "uRevealOpacity");

    const rgb = hexToRgbNormalized(color);
    gl.uniform3f(locColor, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(locBeamX, beamPosition);
    gl.uniform1f(locIntensity, intensity);
    gl.uniform1f(locBeamWidth, beamWidth);
    gl.uniform1f(locFlare, flare);
    gl.uniform1f(locSpread, spread);
    gl.uniform1f(locSpill, spill);
    gl.uniform1f(locFog, fog);
    gl.uniform1f(locDust, dust);
    gl.uniform1f(locStreaks, streaks);
    gl.uniform1f(locPulse, pulse);
    gl.uniform1f(locSeed, seed);
    gl.uniform1f(locRevealOpacity, revealOpacity);

    // Track canvas + surface geometry in UV coordinates
    let width = 1;
    let height = 1;
    let dpr = 1;
    let surfaceUvY = 1 - surfaceLevel;
    let bounds: [number, number, number, number] = [0.1, 0.9, surfaceUvY, 0.08];

    const measure = () => {
      const rect = wrapper.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      gl.viewport(0, 0, width, height);
      gl.uniform2f(locResolution, width, height);
      gl.uniform1f(locRevealRadius, revealRadius * dpr);

      const targetEl = surfaceRef?.current;
      if (targetEl && rect.width > 0 && rect.height > 0) {
        const sRect = targetEl.getBoundingClientRect();
        const topFromTop = (sRect.top - rect.top) / rect.height;
        const bottomFromTop = (sRect.bottom - rect.top) / rect.height;
        const leftUv = Math.max(0.02, (sRect.left - rect.left) / rect.width);
        const rightUv = Math.min(0.98, (sRect.right - rect.left) / rect.width);
        surfaceUvY = Math.min(0.85, Math.max(0.08, 1 - topFromTop));
        const bottomUv = Math.min(surfaceUvY, Math.max(0.02, 1 - bottomFromTop));
        bounds = [leftUv, rightUv, surfaceUvY, bottomUv];
      } else {
        surfaceUvY = 1 - surfaceLevel;
        bounds = [0.08, 0.92, surfaceUvY, 0.08];
      }

      gl.uniform1f(locSurfaceY, surfaceUvY);
      gl.uniform4f(locSurfaceBounds, bounds[0], bounds[1], bounds[2], bounds[3]);
    };

    measure();

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(wrapper);
    if (surfaceRef?.current) {
      resizeObserver.observe(surfaceRef.current);
    }

    // Smooth cursor tracking on the parent container
    const mouseTarget = { x: beamPosition, y: surfaceUvY, active: 0 };
    const mouseCurrent = { x: beamPosition, y: surfaceUvY, active: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1 - (e.clientY - rect.top) / rect.height;
      const inside = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      if (inside) {
        mouseTarget.x = nx;
        mouseTarget.y = ny;
        mouseTarget.active = 1;
      } else {
        mouseTarget.active = 0;
      }
    };

    const handlePointerLeave = () => {
      mouseTarget.active = 0;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    // Pause GPU loop offscreen or when tab is hidden
    let isInView = true;
    let isTabVisible = !document.hidden;

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(wrapper);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", handleVisibility);

    let rafId = 0;
    let simTime = isPausedRef.current ? 3.2 : 0;
    let introProgress = intro && !isPausedRef.current ? 0 : 1;
    let lastTimestamp = performance.now();

    const drawFrame = () => {
      gl.uniform1f(locTime, simTime);
      gl.uniform1f(locIntro, introProgress);
      gl.uniform3f(
        locMouse,
        mouseCurrent.x,
        mouseCurrent.y,
        mouseCurrent.active
      );
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    // Always paint an immediate initial frame (ensures static frame under reduced motion)
    drawFrame();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      if (isInView && isTabVisible) {
        if (!isPausedRef.current) {
          simTime += dt * speed;
          if (introProgress < 1) {
            introProgress = Math.min(1, introProgress + dt * 0.85);
          }
          mouseCurrent.x += (mouseTarget.x - mouseCurrent.x) * Math.min(1, dt * 6);
          mouseCurrent.y += (mouseTarget.y - mouseCurrent.y) * Math.min(1, dt * 6);
          mouseCurrent.active +=
            (mouseTarget.active - mouseCurrent.active) * Math.min(1, dt * 5);
          drawFrame();
        } else if (introProgress < 1) {
          introProgress = 1;
          drawFrame();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      window.cancelAnimationFrame(rafId);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, [
    beamPosition,
    beamWidth,
    color,
    dust,
    flare,
    fog,
    intensity,
    intro,
    maxDevicePixelRatio,
    pulse,
    revealOpacity,
    revealRadius,
    seed,
    speed,
    spill,
    spread,
    streaks,
    surfaceLevel,
    surfaceRef,
  ]);

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden bg-[#020512]",
        className
      )}
      style={style}
    >
      {webglFailed ? (
        /* Graceful CSS volumetric fallback if WebGL is unavailable */
        <div aria-hidden="true" className="absolute inset-0">
          <div
            className="absolute inset-x-0 top-0 h-[65%]"
            style={{
              background: `radial-gradient(ellipse 26% 70% at ${beamPosition * 100}% 0%, rgba(56,71,255,0.55), transparent 75%), radial-gradient(ellipse 60% 35% at ${beamPosition * 100}% ${surfaceLevel * 100}%, rgba(56,71,255,0.42), transparent 70%)`,
            }}
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />
      )}

      {/* Readability scrim so hero typography & cards stay crisp */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#02040a]/60 via-[#02040a]/30 to-[#02040a]/90"
      />

      {showMotionToggle && !webglFailed && !prefersReducedMotion && !freeze && (
        <button
          type="button"
          onClick={() => setUserPaused((prev) => !prev)}
          aria-label={
            userPaused
              ? "Play background laser animation"
              : "Pause background laser animation"
          }
          title={userPaused ? "Play animation" : "Pause animation"}
          className="pointer-events-auto absolute right-4 bottom-4 z-20 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-[#020512]/70 px-3 text-[11px] font-medium text-white/75 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          {userPaused ? (
            <>
              <Play className="h-3 w-3" aria-hidden="true" />
              Play
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" aria-hidden="true" />
              Pause
            </>
          )}
        </button>
      )}
    </div>
  );
}
