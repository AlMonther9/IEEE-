import {
  fail,
  ok,
  requireAuthUserId,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type { Database } from "@/types/database.types";

export type GalleryItem = Database["public"]["Tables"]["gallery_items"]["Row"];
export type CreateGalleryItemPayload =
  Database["public"]["Tables"]["gallery_items"]["Insert"];
export type UpdateGalleryItemPayload =
  Database["public"]["Tables"]["gallery_items"]["Update"];

export const GALLERY_CATEGORIES = [
  "Events",
  "Workshops",
  "Competitions",
  "Team",
  "Behind the Scenes",
] as const;

export interface ParsedVideoInfo {
  provider: "youtube" | "tiktok" | "instagram" | "direct" | "external";
  embedUrl: string | null;
  thumbnailUrl: string | null;
  isVertical: boolean;
}

/**
 * Parses YouTube, YouTube Shorts, TikTok, Instagram Reels, or direct MP4/WebM
 * video URLs into safe embed URLs and automatic preview thumbnails.
 */
export function parseVideoUrl(rawUrl: string): ParsedVideoInfo {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      provider: "external",
      embedUrl: null,
      thumbnailUrl: null,
      isVertical: false,
    };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();

    // YouTube standard, youtu.be, and Shorts
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be"
    ) {
      let videoId: string | null = null;
      let isShort = false;

      if (host === "youtu.be") {
        videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/")[2] ?? null;
        isShort = true;
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/")[2] ?? null;
      } else {
        videoId = parsed.searchParams.get("v");
      }

      if (videoId && /^[\w-]{6,20}$/.test(videoId)) {
        return {
          provider: "youtube",
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          isVertical: isShort,
        };
      }
    }

    // TikTok video
    if (host === "tiktok.com" || host === "m.tiktok.com") {
      const match = parsed.pathname.match(/\/video\/(\d+)/);
      if (match?.[1]) {
        return {
          provider: "tiktok",
          embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
          thumbnailUrl: null,
          isVertical: true,
        };
      }
    }

    // Instagram Reel / Post
    if (host === "instagram.com") {
      const match = parsed.pathname.match(/\/(reel|p)\/([\w-]+)/);
      if (match?.[1] && match?.[2]) {
        return {
          provider: "instagram",
          embedUrl: `https://www.instagram.com/${match[1]}/${match[2]}/embed/`,
          thumbnailUrl: null,
          isVertical: match[1] === "reel",
        };
      }
    }

    // Direct video file URL (mp4/webm)
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return {
        provider: "direct",
        embedUrl: trimmed,
        thumbnailUrl: null,
        isVertical: false,
      };
    }
  } catch {
    // Fall through to external link
  }

  return {
    provider: "external",
    embedUrl: null,
    thumbnailUrl: null,
    isVertical: false,
  };
}

/**
 * Compresses an uploaded image file client-side to WebP (max 1600px on the
 * longest side, ~150-250 KB) to maximize Supabase Free storage & egress.
 */
export async function compressImageToWebP(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image file."));
      el.src = imageUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { blob: file, width: img.width, height: img.height, mimeType: file.type };
    }

    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );

    if (webpBlob && webpBlob.size > 0) {
      return { blob: webpBlob, width, height, mimeType: "image/webp" };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );

    return {
      blob: jpegBlob ?? file,
      width,
      height,
      mimeType: jpegBlob ? "image/jpeg" : file.type,
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

/**
 * Compresses and uploads a gallery photo to the public `gallery` Supabase bucket.
 */
export async function uploadGalleryImage(
  file: File,
  client?: TypedSupabaseClient
): Promise<
  ServiceResult<{
    publicUrl: string;
    aspectRatio: string;
    compressedSizeKb: number;
  }>
> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  try {
    const { blob, width, height, mimeType } = await compressImageToWebP(file);
    const ext = mimeType === "image/webp" ? "webp" : "jpg";
    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "photo";
    const objectPath = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeBase}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("gallery")
      .upload(objectPath, blob, {
        contentType: mimeType,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return fail(uploadError, "Failed to upload gallery photo.");
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("gallery").getPublicUrl(objectPath);

    return ok({
      publicUrl,
      aspectRatio: `${width}/${height}`,
      compressedSizeKb: Math.max(1, Math.round(blob.size / 1024)),
    });
  } catch (err) {
    return fail(err, "Could not process or upload image.");
  }
}

export async function getPublishedGalleryItems(
  client?: TypedSupabaseClient
): Promise<ServiceResult<GalleryItem[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("gallery_items")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return fail(error, "Failed to load gallery items.");
  }

  return ok(data ?? []);
}

export async function getAllGalleryItems(
  client?: TypedSupabaseClient
): Promise<ServiceResult<GalleryItem[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("gallery_items")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return fail(error, "Failed to load gallery items.");
  }

  return ok(data ?? []);
}

export async function createGalleryItem(
  payload: CreateGalleryItemPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<GalleryItem>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { data, error } = await supabase
    .from("gallery_items")
    .insert({
      ...payload,
      created_by: authRes.data,
    })
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to add gallery item.");
  }

  return ok(data);
}

export async function updateGalleryItem(
  id: string,
  updates: UpdateGalleryItemPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<GalleryItem>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("gallery_items")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update gallery item.");
  }

  return ok(data);
}

export async function deleteGalleryItem(
  id: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.from("gallery_items").delete().eq("id", id);

  if (error) {
    return fail(error, "Failed to delete gallery item.");
  }

  return ok(true);
}

/**
 * Persists a new sequential display order (`sort_order = 1..N`) for gallery items.
 */
export async function reorderGalleryItems(
  orderedIds: string[],
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  if (orderedIds.length === 0) return ok(true);
  const supabase = resolveClient(client);
  const nowIso = new Date().toISOString();

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("gallery_items")
        .update({ sort_order: index + 1, updated_at: nowIso })
        .eq("id", id)
    )
  );

  const firstError = results.find((res) => res.error)?.error;
  if (firstError) {
    return fail(firstError, "Failed to save gallery order.");
  }

  return ok(true);
}

