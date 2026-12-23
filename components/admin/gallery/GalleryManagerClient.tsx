"use client";

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Play,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminPageHeader,
  AdminSelect,
} from "@/components/admin/ui/AdminPrimitives";
import { useToast } from "@/hooks/useToast";
import type { AppRole } from "@/types/database.types";
import {
  GALLERY_CATEGORIES,
  createGalleryItem,
  deleteGalleryItem,
  parseVideoUrl,
  updateGalleryItem,
  uploadGalleryImage,
  type GalleryItem,
} from "@/services/gallery.service";

interface GalleryManagerClientProps {
  initialItems: GalleryItem[];
  role: AppRole | null;
}

const CATEGORY_OPTIONS = GALLERY_CATEGORIES.map((c) => ({ value: c, label: c }));
const FILTER_CATEGORY_OPTIONS = [
  { value: "All", label: "All Categories" },
  ...CATEGORY_OPTIONS,
];

export function GalleryManagerClient({
  initialItems,
  role,
}: GalleryManagerClientProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoThumbInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<GalleryItem[]>(initialItems);
  const [addMode, setAddMode] = useState<"photo" | "video">("photo");
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");

  // Shared form fields
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState<string>("Events");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  // Video-specific fields
  const [videoUrl, setVideoUrl] = useState("");
  const [videoThumbFile, setVideoThumbFile] = useState<File | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GalleryItem | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterCategory !== "All" && item.category !== filterCategory) {
        return false;
      }
      if (
        q &&
        !`${item.title} ${item.caption ?? ""} ${item.category}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, filterCategory]);

  const handlePhotoFilesChange = (event: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(event.target.files ?? []);
    if (list.length === 0) return;
    setSelectedFiles(list);
    if (!title.trim() && list.length === 1) {
      const cleanName = list[0].name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim();
      setTitle(cleanName);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (addMode === "photo") {
      if (selectedFiles.length === 0) {
        toast({
          variant: "error",
          title: "Select at least one photo",
          description: "Choose one or more images to auto-compress and upload.",
        });
        return;
      }

      setIsSubmitting(true);
      try {
        const created: GalleryItem[] = [];
        let totalKb = 0;

        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          const uploadRes = await uploadGalleryImage(file);
          if (uploadRes.error) {
            toast({
              variant: "error",
              title: `Failed to upload ${file.name}`,
              description: uploadRes.error.message,
            });
            continue;
          }

          totalKb += uploadRes.data.compressedSizeKb;
          const fallbackTitle = file.name
            .replace(/\.[^.]+$/, "")
            .replace(/[-_]+/g, " ")
            .trim();
          const itemTitle =
            selectedFiles.length === 1
              ? title.trim() || fallbackTitle || "IEEE SVU SB Photo"
              : title.trim()
                ? `${title.trim()} (${i + 1})`
                : fallbackTitle || `IEEE SVU SB Photo ${i + 1}`;

          const insertRes = await createGalleryItem({
            title: itemTitle,
            caption: caption.trim() || null,
            media_type: "image",
            media_url: uploadRes.data.publicUrl,
            category,
            aspect_ratio: uploadRes.data.aspectRatio,
            is_published: true,
          });

          if (insertRes.error) {
            toast({
              variant: "error",
              title: "Could not save gallery item",
              description: insertRes.error.message,
            });
          } else {
            created.push(insertRes.data);
          }
        }

        if (created.length > 0) {
          setItems((prev) => [...created, ...prev]);
          setTitle("");
          setCaption("");
          setSelectedFiles([]);
          if (fileInputRef.current) fileInputRef.current.value = "";
          toast({
            variant: "success",
            title: `Uploaded ${created.length} photo${created.length > 1 ? "s" : ""}`,
            description: `Auto-compressed to WebP (${totalKb} KB total) and published to /gallery.`,
          });
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Video mode
    const trimmedUrl = videoUrl.trim();
    if (!title.trim()) {
      toast({
        variant: "error",
        title: "Title is required",
        description: "Give this video a short descriptive title.",
      });
      return;
    }
    if (!/^https?:\/\//i.test(trimmedUrl)) {
      toast({
        variant: "error",
        title: "Valid video URL required",
        description: "Paste a full https:// YouTube, TikTok, Instagram Reel, or MP4 link.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const parsed = parseVideoUrl(trimmedUrl);
      let thumbUrl: string | null = parsed.thumbnailUrl;

      if (videoThumbFile) {
        const thumbRes = await uploadGalleryImage(videoThumbFile);
        if (!thumbRes.error) {
          thumbUrl = thumbRes.data.publicUrl;
        }
      }

      const insertRes = await createGalleryItem({
        title: title.trim(),
        caption: caption.trim() || null,
        media_type: "video",
        media_url: trimmedUrl,
        thumbnail_url: thumbUrl,
        category,
        aspect_ratio: parsed.isVertical ? "9/16" : "16/9",
        is_published: true,
      });

      if (insertRes.error) {
        toast({
          variant: "error",
          title: "Could not add video",
          description: insertRes.error.message,
        });
        return;
      }

      setItems((prev) => [insertRes.data, ...prev]);
      setTitle("");
      setCaption("");
      setVideoUrl("");
      setVideoThumbFile(null);
      if (videoThumbInputRef.current) videoThumbInputRef.current.value = "";
      toast({
        variant: "success",
        title: "Video added to Gallery",
        description: "External video link uses 0 MB of Supabase storage.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePublish = async (item: GalleryItem) => {
    setBusyId(item.id);
    try {
      const res = await updateGalleryItem(item.id, {
        is_published: !item.is_published,
      });
      if (res.error) {
        toast({
          variant: "error",
          title: "Update failed",
          description: res.error.message,
        });
        return;
      }
      setItems((prev) => prev.map((it) => (it.id === item.id ? res.data : it)));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    try {
      const res = await deleteGalleryItem(pendingDelete.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Delete failed",
          description: res.error.message,
        });
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== pendingDelete.id));
      toast({ variant: "success", title: "Media item deleted" });
      setPendingDelete(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Media Gallery"
        subtitle="Upload auto-compressed WebP photos or embed YouTube, TikTok & Reel videos for /gallery."
        role={role}
      />

      {/* Add Media Card */}
      <AdminCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] pb-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setAddMode("photo")}
              className={`inline-flex cursor-pointer items-center gap-2 pb-1.5 text-sm font-semibold transition ${
                addMode === "photo"
                  ? "border-b-2 border-[#0917a9] text-[#0917a9]"
                  : "text-[#64748b] hover:text-[#010318]"
              }`}
            >
              <ImagePlus className="h-4 w-4" />
              Upload Photos (Auto-WebP)
            </button>
            <button
              type="button"
              onClick={() => setAddMode("video")}
              className={`inline-flex cursor-pointer items-center gap-2 pb-1.5 text-sm font-semibold transition ${
                addMode === "video"
                  ? "border-b-2 border-[#0917a9] text-[#0917a9]"
                  : "text-[#64748b] hover:text-[#010318]"
              }`}
            >
              <Film className="h-4 w-4" />
              Add Video Link (0 MB Storage)
            </button>
          </div>
          <span className="text-xs text-[#64748b]">
            {items.length} total items ·{" "}
            {items.filter((i) => i.is_published).length} published
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#010318]">
                Title {addMode === "video" ? "*" : "(optional for bulk upload)"}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  addMode === "photo"
                    ? "e.g. Robotics Workshop Highlights"
                    : "e.g. IEEE SVU Hackathon Recap"
                }
                className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-sm text-[#010318] outline-none focus:border-[#0917a9] focus:ring-2 focus:ring-[#0917a9]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#010318]">
                Category
              </label>
              <AdminSelect
                value={category}
                onValueChange={setCategory}
                options={CATEGORY_OPTIONS}
                ariaLabel="Gallery category"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#010318]">
              Caption (optional)
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Short description shown in the lightbox..."
              className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-sm text-[#010318] outline-none focus:border-[#0917a9] focus:ring-2 focus:ring-[#0917a9]/15"
            />
          </div>

          {addMode === "photo" ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#010318]">
                Select Photos (automatically compressed to WebP ~150–250 KB)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoFilesChange}
                  className="block w-full max-w-md cursor-pointer rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2 text-xs text-[#334155] file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#0917a9] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                {selectedFiles.length > 0 && (
                  <span className="text-xs font-medium text-[#0917a9]">
                    {selectedFiles.length} file
                    {selectedFiles.length > 1 ? "s" : ""} selected
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#010318]">
                  Video URL (YouTube, Shorts, TikTok, Instagram Reel, or MP4) *
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://www.tiktok.com/..."
                  className="h-10 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-sm text-[#010318] outline-none focus:border-[#0917a9] focus:ring-2 focus:ring-[#0917a9]/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#010318]">
                  Custom Cover Thumbnail (optional — YouTube auto-generates one)
                </label>
                <input
                  ref={videoThumbInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setVideoThumbFile(e.target.files?.[0] ?? null)
                  }
                  className="block w-full cursor-pointer rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-xs text-[#334155] file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#010318] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <AdminButton type="submit" variant="primary" disabled={isSubmitting}>
              <Upload className="mr-1.5 inline h-4 w-4" />
              {isSubmitting
                ? addMode === "photo"
                  ? "Compressing & Uploading..."
                  : "Saving Video..."
                : addMode === "photo"
                  ? "Upload to Gallery"
                  : "Add Video to Gallery"}
            </AdminButton>
          </div>
        </form>
      </AdminCard>

      {/* Existing Media Grid */}
      <AdminCard className="p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search gallery items..."
              className="h-9 w-full rounded-lg border border-[#cbd5e1] bg-white pl-9 pr-3 text-xs text-[#010318] outline-none focus:border-[#0917a9]"
            />
          </div>

          <AdminSelect
            value={filterCategory}
            onValueChange={setFilterCategory}
            options={FILTER_CATEGORY_OPTIONS}
            ariaLabel="Filter gallery by category"
            className="w-full sm:w-48"
          />
        </div>

        {filteredItems.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#64748b]">
            No gallery items yet. Upload photos or add a video link above!
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item) => {
              const isVideo = item.media_type === "video";
              const previewUrl =
                item.thumbnail_url ||
                (isVideo ? parseVideoUrl(item.media_url).thumbnailUrl : item.media_url);

              return (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#e2e8f0] bg-white"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#030b22]">
                    {previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-white/70">
                        <Play className="h-8 w-8" />
                      </div>
                    )}
                    {isVideo && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                        <Film className="h-3 w-3" /> Video
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0917a9]">
                        {item.category}
                      </span>
                      <AdminBadge tone={item.is_published ? "success" : "neutral"}>
                        {item.is_published ? "Live" : "Hidden"}
                      </AdminBadge>
                    </div>

                    <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-[#010318]">
                      {item.title}
                    </p>
                    {item.caption && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#64748b]">
                        {item.caption}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleTogglePublish(item)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-2.5 py-1.5 text-xs font-medium text-[#334155] transition hover:bg-[#f8fafc] disabled:opacity-50"
                      >
                        {item.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Publish
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => setPendingDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AdminCard>

      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete gallery item?"
        description={`Remove "${pendingDelete?.title ?? "this item"}" from the public gallery?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={busyId === pendingDelete?.id}
      />
    </div>
  );
}

