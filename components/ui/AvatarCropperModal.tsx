"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  Check,
  Loader2,
  Move,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface AvatarCropperModalProps {
  /** Raw image File chosen by the user; null closes the cropper. */
  file: File | null;
  /** Visual theme matching either public dark pages or admin light panels. */
  tone?: "dark" | "light";
  /** Optional custom heading. */
  title?: string;
  /** Output square pixel dimension (default 512x512). */
  outputSize?: number;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void | Promise<void>;
}

const PREVIEW_SIZE = 280;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getBounds(
  naturalW: number,
  naturalH: number,
  zoom: number,
  rotation: number,
  viewportSize: number
): { baseScale: number; maxX: number; maxY: number } {
  const baseScale = viewportSize / Math.min(naturalW, naturalH);
  const scale = baseScale * zoom;
  const isQuarterTurn = Math.abs(rotation % 180) === 90;
  const renderedW = (isQuarterTurn ? naturalH : naturalW) * scale;
  const renderedH = (isQuarterTurn ? naturalW : naturalH) * scale;
  return {
    baseScale,
    maxX: Math.max(0, (renderedW - viewportSize) / 2),
    maxY: Math.max(0, (renderedH - viewportSize) / 2),
  };
}

function drawCroppedToCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  zoom: number,
  rotation: number,
  offsetXPreview: number,
  offsetYPreview: number
) {
  const ratio = size / PREVIEW_SIZE;
  const baseScale = size / Math.min(img.naturalWidth, img.naturalHeight);
  const scale = baseScale * zoom;

  ctx.save();
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#030b22";
  ctx.fillRect(0, 0, size, size);

  ctx.translate(
    size / 2 + offsetXPreview * ratio,
    size / 2 + offsetYPreview * ratio
  );
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
}

export default function AvatarCropperModal({
  file,
  tone = "dark",
  title = "Adjust Profile Photo",
  outputSize = 512,
  onCancel,
  onConfirm,
}: AvatarCropperModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originOffsetX: number;
    originOffsetY: number;
  } | null>(null);
  const skipNativeCloseRef = useRef(false);
  const titleId = useId();

  const [imageReady, setImageReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const fileRef = useRef(file);
  const isExportingRef = useRef(isExporting);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    fileRef.current = file;
  }, [file]);

  useEffect(() => {
    isExportingRef.current = isExporting;
  }, [isExporting]);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  // Open/close native <dialog> in the browser Top Layer so it stacks cleanly
  // above any underlying AdminModal <dialog> without inert or z-index conflicts.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (file && !dialog.open) {
      dialog.showModal();
    } else if (!file && dialog.open) {
      skipNativeCloseRef.current = true;
      dialog.close();
    }
  }, [file]);

  // Load selected File into an HTMLImageElement
  useEffect(() => {
    if (!file) {
      imgRef.current = null;
      return;
    }

    let cancelled = false;
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setLoadError("");
      setImageReady(true);
    };
    img.onerror = () => {
      if (cancelled) return;
      imgRef.current = null;
      setLoadError(
        "Could not read this image file. Please choose a JPG, PNG, or WebP photo."
      );
      setImageReady(false);
    };
    img.src = objectUrl;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
      setImageReady(false);
    };
  }, [file]);

  const clampOffset = useCallback(
    (nextX: number, nextY: number, nextZoom: number, nextRotation: number) => {
      const img = imgRef.current;
      if (!img) return { x: 0, y: 0 };
      const { maxX, maxY } = getBounds(
        img.naturalWidth,
        img.naturalHeight,
        nextZoom,
        nextRotation,
        PREVIEW_SIZE
      );
      return {
        x: clamp(nextX, -maxX, maxX),
        y: clamp(nextY, -maxY, maxY),
      };
    },
    []
  );

  // Redraw preview canvas whenever image / zoom / rotation / offset changes
  useEffect(() => {
    if (!imageReady) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelSize = Math.round(PREVIEW_SIZE * dpr);
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawCroppedToCanvas(ctx, img, pixelSize, zoom, rotation, offset.x, offset.y);
  }, [imageReady, zoom, rotation, offset]);

  const handleZoomChange = (nextZoomRaw: number) => {
    const nextZoom = clamp(Number(nextZoomRaw.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom, rotation));
  };

  const handleRotate = () => {
    const nextRotation = (rotation + 90) % 360;
    setRotation(nextRotation);
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom, nextRotation));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!imageReady || isExporting) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originOffsetX: offset.x,
      originOffsetY: offset.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setOffset(
      clampOffset(
        drag.originOffsetX + dx,
        drag.originOffsetY + dy,
        zoom,
        rotation
      )
    );
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (!imageReady || isExporting) return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    handleZoomChange(zoom + delta);
  };

  const handleExport = async () => {
    const img = imgRef.current;
    if (!img || !file || isExporting) return;

    setIsExporting(true);
    try {
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = outputSize;
      exportCanvas.height = outputSize;
      const ctx = exportCanvas.getContext("2d");
      if (!ctx) return;

      drawCroppedToCanvas(
        ctx,
        img,
        outputSize,
        zoom,
        rotation,
        offset.x,
        offset.y
      );

      const webpBlob = await new Promise<Blob | null>((resolve) =>
        exportCanvas.toBlob(resolve, "image/webp", 0.9)
      );
      const blob =
        webpBlob && webpBlob.size > 0
          ? webpBlob
          : await new Promise<Blob | null>((resolve) =>
              exportCanvas.toBlob(resolve, "image/jpeg", 0.92)
            );

      if (!blob) return;

      const isWebp = blob.type === "image/webp";
      const baseName =
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]+/g, "-")
          .slice(0, 40) || "avatar";
      const croppedFile = new File(
        [blob],
        `${baseName}-cropped.${isWebp ? "webp" : "jpg"}`,
        { type: blob.type }
      );

      await onConfirm(croppedFile);
    } finally {
      setIsExporting(false);
    }
  };

  const handleNativeCancel = (
    event: React.SyntheticEvent<HTMLDialogElement>
  ) => {
    if (isExportingRef.current) {
      event.preventDefault();
    }
  };

  const handleNativeClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    if (skipNativeCloseRef.current) {
      skipNativeCloseRef.current = false;
      return;
    }
    if (fileRef.current && !isExportingRef.current) {
      onCancelRef.current();
    }
  };

  const isDark = tone === "dark";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleNativeCancel}
      onClose={handleNativeClose}
      {...({ closedby: "closerequest" } as Record<string, string>)}
      className={`m-auto w-[calc(100vw-1.5rem)] max-w-[440px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border p-0 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-md ${
        isDark
          ? "border-white/15 bg-[#060f28] text-white"
          : "border-[#e2e8f0] bg-white text-[#010318]"
      }`}
    >
      {file && (
        <div className="overflow-hidden rounded-2xl">
          {/* Header */}
          <div
            className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${
              isDark ? "border-white/10" : "border-[#e2e8f0]"
            }`}
          >
            <div>
              <h1
                id={titleId}
                className="text-base font-bold leading-snug sm:text-lg"
              >
                {title}
              </h1>
              <p
                className={`mt-0.5 text-xs ${
                  isDark ? "text-white/55" : "text-[#64748b]"
                }`}
              >
                Drag to reposition and zoom to center your face
              </p>
            </div>
            <button
              type="button"
              onClick={() => !isExporting && onCancel()}
              disabled={isExporting}
              aria-label="Close photo editor"
              className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition disabled:opacity-50 ${
                isDark
                  ? "border-white/15 bg-white/5 text-white/75 hover:bg-white/15 hover:text-white"
                  : "border-[#e2e8f0] bg-[#f8fafc] text-[#475569] hover:bg-[#e2e8f0] hover:text-[#010318]"
              }`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive Crop Stage */}
          <div className="flex flex-col items-center px-5 pt-6 pb-4">
            {loadError ? (
              <div className="flex h-[280px] w-[280px] items-center justify-center rounded-2xl border border-red-400/35 bg-red-500/10 p-5 text-center text-xs text-red-400">
                {loadError}
              </div>
            ) : (
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
                style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
                className={`relative select-none touch-none overflow-hidden rounded-2xl bg-[#020612] shadow-inner ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <canvas
                  ref={canvasRef}
                  style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
                  className="block h-full w-full"
                />

                {/* Circular Cutout Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full ring-[999px] ring-black/60"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/85 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]"
                />

                {/* Crosshair center guide while dragging */}
                {isDragging && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                  >
                    <span className="absolute inset-x-0 top-1/2 h-px bg-white/30" />
                    <span className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
                  </div>
                )}

                {/* Subtle drag hint before interaction */}
                {!isDragging &&
                  imageReady &&
                  zoom === 1 &&
                  offset.x === 0 &&
                  offset.y === 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-md bg-black/70 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-white/90 backdrop-blur-sm"
                    >
                      <Move className="h-3 w-3" />
                      Drag to center
                    </div>
                  )}
              </div>
            )}

            {/* Controls: Zoom slider + Rotate + Reset */}
            <div className="mt-5 w-full max-w-[300px] space-y-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom - 0.15)}
                  disabled={!imageReady || zoom <= MIN_ZOOM || isExporting}
                  aria-label="Zoom out"
                  className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition disabled:opacity-40 ${
                    isDark
                      ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
                      : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#e2e8f0]"
                  }`}
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </button>

                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.02}
                  value={zoom}
                  disabled={!imageReady || isExporting}
                  onChange={(e) => handleZoomChange(Number(e.target.value))}
                  aria-label="Zoom photo"
                  className="h-1.5 flex-1 cursor-pointer accent-[#1c4ed8]"
                />

                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom + 0.15)}
                  disabled={!imageReady || zoom >= MAX_ZOOM || isExporting}
                  aria-label="Zoom in"
                  className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition disabled:opacity-40 ${
                    isDark
                      ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
                      : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#e2e8f0]"
                  }`}
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRotate}
                  disabled={!imageReady || isExporting}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
                    isDark
                      ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                      : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#e2e8f0]"
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Rotate 90°
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={!imageReady || isExporting}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
                    isDark
                      ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                      : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:bg-[#e2e8f0]"
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Re-center
                </button>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div
            className={`flex items-center justify-end gap-2.5 border-t px-5 py-4 ${
              isDark
                ? "border-white/10 bg-[#03091a]/60"
                : "border-[#e2e8f0] bg-[#f8fafc]"
            }`}
          >
            <button
              type="button"
              onClick={() => !isExporting && onCancel()}
              disabled={isExporting}
              className={`min-h-[42px] cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition disabled:opacity-50 sm:text-sm ${
                isDark
                  ? "border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                  : "border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f1f5f9]"
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={!imageReady || isExporting}
              autoFocus
              className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold shadow-md transition disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm ${
                isDark
                  ? "bg-gradient-blue-cta text-white hover:brightness-110"
                  : "bg-[#0917a9] text-white hover:bg-[#071079]"
              }`}
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4" aria-hidden="true" />
              )}
              {isExporting ? "Saving..." : "Save Photo"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
