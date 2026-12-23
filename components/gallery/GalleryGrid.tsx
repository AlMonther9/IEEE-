"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  ImageIcon,
  Play,
  Share2,
  X,
} from "lucide-react";
import {
  GALLERY_CATEGORIES,
  parseVideoUrl,
  type GalleryItem,
} from "@/services/gallery.service";

type MediaFilter = "all" | "image" | "video";

interface GalleryGridProps {
  items: GalleryItem[];
}

function getSafeUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  return /^(https?:\/\/|\/(?!\/))/i.test(trimmed) ? trimmed : null;
}

function subscribeColumnCount(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

function getColumnCountSnapshot(): number {
  const w = window.innerWidth;
  if (w >= 1024) return 4;
  if (w >= 640) return 3;
  return 2;
}

function getColumnCountServerSnapshot(): number {
  return 4;
}

export default function GalleryGrid({ items }: GalleryGridProps) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [shareToast, setShareToast] = useState("");
  const columnCount = useSyncExternalStore(
    subscribeColumnCount,
    getColumnCountSnapshot,
    getColumnCountServerSnapshot
  );

  // Combine default categories with any custom categories saved in the DB.
  const categories = useMemo(() => {
    const present = new Set(items.map((item) => item.category));
    const ordered: string[] = ["All"];
    for (const cat of GALLERY_CATEGORIES) {
      if (present.has(cat) || items.length === 0) {
        ordered.push(cat);
      }
    }
    for (const cat of present) {
      if (!ordered.includes(cat)) {
        ordered.push(cat);
      }
    }
    return ordered;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (activeCategory !== "All" && item.category !== activeCategory) {
        return false;
      }
      if (mediaFilter !== "all" && item.media_type !== mediaFilter) {
        return false;
      }
      return true;
    });
  }, [items, activeCategory, mediaFilter]);

  const masonryColumns = useMemo(() => {
    const cols: Array<Array<{ item: GalleryItem; index: number }>> = Array.from(
      { length: columnCount },
      () => []
    );
    filteredItems.forEach((item, index) => {
      cols[index % columnCount].push({ item, index });
    });
    return cols;
  }, [filteredItems, columnCount]);

  const activeItem =
    activeIndex !== null && activeIndex >= 0 && activeIndex < filteredItems.length
      ? filteredItems[activeIndex]
      : null;

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      else if (event.key === "ArrowLeft") goPrev();
      else if (event.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeIndex, goNext, goPrev]);

  useEffect(() => {
    if (!shareToast) return;
    const timer = setTimeout(() => setShareToast(""), 2500);
    return () => clearTimeout(timer);
  }, [shareToast]);

  const handleShare = async (item: GalleryItem) => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, url: shareUrl });
        setShareToast("Shared");
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareToast("Link copied");
    } catch {
      // Ignore user cancel
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-10">
      {/* Hairline Filter Rail (Categories + Media Type) */}
      <div className="mb-8 flex flex-col gap-4 border-b border-white/12 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div
          role="tablist"
          aria-label="Gallery categories"
          className="flex items-center gap-5 overflow-x-auto pb-1 scrollbar-none"
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveCategory(cat);
                  setActiveIndex(null);
                }}
                className={`relative shrink-0 cursor-pointer pb-2 text-xs font-medium tracking-wide transition sm:text-sm ${
                  isActive
                    ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary-yellow"
                    : "text-white/55 hover:text-white/85"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-4 border-t border-white/10 pt-3 sm:border-t-0 sm:pt-0">
          {(
            [
              { value: "all", label: "All", icon: null },
              { value: "image", label: "Photos", icon: ImageIcon },
              { value: "video", label: "Videos", icon: Film },
            ] as const
          ).map(({ value, label, icon: Icon }) => {
            const isActive = mediaFilter === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setMediaFilter(value);
                  setActiveIndex(null);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 pb-1 text-xs font-medium transition ${
                  isActive
                    ? "border-b-2 border-primary-blue text-white"
                    : "text-white/55 hover:text-white/85"
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pinterest Masonry Grid */}
      {filteredItems.length === 0 ? (
        <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center">
          <ImageIcon
            className="h-10 w-10 text-blue-400/70"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-lg font-semibold text-white">
            No media here yet
          </h2>
          <p className="mt-2 text-sm text-white/60">
            {items.length === 0
              ? "Photos and videos from IEEE SVU SB workshops, hackathons, and campus moments will appear here soon."
              : "No photos or videos match this filter yet. Try switching categories."}
          </p>
        </div>
      ) : (
        <div
          className="grid items-start gap-3 sm:gap-4"
          style={{
            gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
          }}
        >
          {masonryColumns.map((col, colIdx) => (
            <div key={colIdx} className="flex min-w-0 flex-col gap-3 sm:gap-4">
              {col.map(({ item, index: idx }) => {
                const isVideo = item.media_type === "video";
                const videoInfo = isVideo ? parseVideoUrl(item.media_url) : null;
                const previewUrl =
                  getSafeUrl(item.thumbnail_url) ||
                  (isVideo ? videoInfo?.thumbnailUrl : getSafeUrl(item.media_url));

                return (
                  <article
                    key={item.id}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#060f28]/80 shadow-lg transition hover:border-primary-blue/55"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className="block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                    >
                      <div className="relative w-full overflow-hidden bg-[#030b22]">
                        {previewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={previewUrl}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="block h-auto w-full object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                          />
                        ) : (
                          <div
                            className={`flex w-full flex-col items-center justify-center bg-gradient-to-br from-[#07163e] via-[#040d28] to-[#020612] px-4 text-center ${
                              videoInfo?.isVertical ? "aspect-[9/14]" : "aspect-video"
                            }`}
                          >
                            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-primary-blue/25 text-white">
                              <Play
                                className="ml-0.5 h-5 w-5 fill-current"
                                aria-hidden="true"
                              />
                            </div>
                            <span className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-300">
                              {videoInfo?.provider === "tiktok"
                                ? "TikTok Video"
                                : videoInfo?.provider === "instagram"
                                  ? "Instagram Reel"
                                  : "Video Clip"}
                            </span>
                          </div>
                        )}

                        {/* Video play badge overlay */}
                        {isVideo && previewUrl && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-[#030b22]/80 text-white shadow-xl backdrop-blur-md transition group-hover:scale-105">
                              <Play
                                className="ml-0.5 h-5 w-5 fill-current"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        )}

                        {/* Subtle category hint on hover (no filename clutter) */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#020612]/75 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                          <p className="border-l-2 border-primary-yellow pl-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-yellow/95">
                            {item.category}
                          </p>
                        </div>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Full-Screen Interactive Lightbox (portaled to body above z-50 Navbar) */}
      {activeItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-6"
            onClick={() => setActiveIndex(null)}
          >
          {/* Close & Action bar */}
          <div
            className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-medium text-white/70">
              {(activeIndex ?? 0) + 1} / {filteredItems.length}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleShare(activeItem)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                {shareToast || "Share"}
              </button>

              {getSafeUrl(activeItem.media_url) && (
                <a
                  href={getSafeUrl(activeItem.media_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Open Original</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close lightbox"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Prev / Next arrows */}
          {filteredItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Previous item"
                className="absolute left-2 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#060f28]/80 text-white backdrop-blur-md transition hover:bg-white/20 sm:left-5"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="Next item"
                className="absolute right-2 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#060f28]/80 text-white backdrop-blur-md transition hover:bg-white/20 sm:right-5"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}

          {/* Media Canvas */}
          <div
            className="relative z-10 flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#060f28]/95 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-1 items-center justify-center overflow-hidden bg-black">
              {activeItem.media_type === "video" ? (
                (() => {
                  const info = parseVideoUrl(activeItem.media_url);
                  if (info.provider === "direct" && info.embedUrl) {
                    return (
                      <video
                        src={info.embedUrl}
                        controls
                        autoPlay
                        playsInline
                        className="max-h-[65vh] w-full object-contain"
                      />
                    );
                  }
                  if (info.embedUrl) {
                    return (
                      <iframe
                        src={info.embedUrl}
                        title={activeItem.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className={
                          info.isVertical
                            ? "h-[65vh] w-full max-w-[380px] border-0"
                            : "aspect-video max-h-[65vh] w-full border-0"
                        }
                      />
                    );
                  }
                  return (
                    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                      <Play className="h-10 w-10 text-blue-400" />
                      <p className="mt-3 text-sm text-white/75">
                        This video opens on its original platform.
                      </p>
                      {getSafeUrl(activeItem.media_url) && (
                        <a
                          href={getSafeUrl(activeItem.media_url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-yellow-cta px-5 py-2.5 text-sm font-semibold text-black"
                        >
                          Watch Video
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  );
                })()
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getSafeUrl(activeItem.media_url) ?? ""}
                  alt={activeItem.title}
                  className="max-h-[68vh] w-auto max-w-full object-contain"
                />
              )}
            </div>

            <div className="border-t border-white/10 px-5 py-3.5 sm:px-6">
              <p className="border-l-2 border-primary-yellow pl-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-yellow">
                {activeItem.category}
              </p>
              {activeItem.caption && (
                <p className="mt-1.5 text-xs leading-relaxed text-white/80 sm:text-sm">
                  {activeItem.caption}
                </p>
              )}
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}

