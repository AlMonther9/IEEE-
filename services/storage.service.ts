import {
  fail,
  ok,
  requireAuthUserId,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type { StorageBucket } from "@/types/database.types";

export interface PublicUploadResult {
  path: string;
  publicUrl: string;
}

export interface PrivateUploadResult {
  path: string;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Uploads a profile avatar image for the signed-in user into the public `avatars` bucket
 * under `{auth.uid()}/...` (enforced by Storage RLS). Max 2 MB; JPEG, PNG, or WebP.
 *
 * @access Authenticated (own folder)
 * @param file - Image file to upload.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ path, publicUrl }` suitable for saving to `profiles.avatar_url`.
 */
export async function uploadAvatar(
  file: File,
  client?: TypedSupabaseClient
): Promise<ServiceResult<PublicUploadResult>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const path = `${authRes.data}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    return fail(error, "Failed to upload avatar.");
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return ok({ path, publicUrl: data.publicUrl });
}

/**
 * Uploads a CV document for the signed-in user into the private `cvs` bucket
 * under `{auth.uid()}/...` (enforced by Storage RLS). Max 5 MB; PDF, DOC, or DOCX.
 *
 * @access Authenticated (own folder)
 * @param file - CV file to upload.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ path }` to store in `profiles.cv_url` or `membership_applications.cv_url`.
 */
export async function uploadMyCv(
  file: File,
  client?: TypedSupabaseClient
): Promise<ServiceResult<PrivateUploadResult>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const path = `${authRes.data}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from("cvs")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    return fail(error, "Failed to upload CV.");
  }

  return ok({ path });
}

/**
 * Generates a temporary signed download URL for a private CV stored in the `cvs` bucket.
 *
 * @access Authenticated (own CV) | Staff (any CV)
 * @param path - Storage object path (e.g. `{uid}/resume.pdf`).
 * @param expiresInSeconds - URL validity in seconds (default 300s = 5 min).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Temporary signed URL string.
 */
export async function getCvSignedUrl(
  path: string,
  expiresInSeconds = 300,
  client?: TypedSupabaseClient
): Promise<ServiceResult<string>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.storage
    .from("cvs")
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return fail(error, "Failed to generate CV download link.");
  }

  return ok(data.signedUrl);
}

/**
 * Uploads a certificate PDF into the private `certificates` bucket under `{recipientUserId}/...`
 * so the recipient can download it via Storage RLS. Max 10 MB; PDF only.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param recipientUserId - Recipient's profile UUID (`auth.users.id`).
 * @param file - PDF certificate file.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ path }` to store in `certificates.file_url`.
 */
export async function uploadCertificatePdf(
  recipientUserId: string,
  file: File,
  client?: TypedSupabaseClient
): Promise<ServiceResult<PrivateUploadResult>> {
  const supabase = resolveClient(client);
  const path = `${recipientUserId}/${Date.now()}-${sanitizeFileName(file.name)}`;

  const { error } = await supabase.storage
    .from("certificates")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    return fail(error, "Failed to upload certificate PDF.");
  }

  return ok({ path });
}

/**
 * Generates a temporary signed download URL for a private certificate PDF.
 *
 * @access Authenticated (own certificate) | Staff (any certificate)
 * @param path - Storage object path (e.g. `{uid}/cert.pdf`).
 * @param expiresInSeconds - URL validity in seconds (default 300s = 5 min).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Temporary signed URL string.
 */
export async function getCertificateSignedUrl(
  path: string,
  expiresInSeconds = 300,
  client?: TypedSupabaseClient
): Promise<ServiceResult<string>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.storage
    .from("certificates")
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return fail(error, "Failed to generate certificate download link.");
  }

  return ok(data.signedUrl);
}

/**
 * Uploads public site assets (event covers, news banners, sponsor/partner logos)
 * to the public `site-media` bucket. Max 5 MB; JPEG, PNG, or WebP.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param folder - Subfolder such as `"events"`, `"news"`, `"sponsors"`, or `"partners"`.
 * @param file - Image file to upload.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ path, publicUrl }`.
 */
export async function uploadSiteMedia(
  folder: string,
  file: File,
  client?: TypedSupabaseClient
): Promise<ServiceResult<PublicUploadResult>> {
  const supabase = resolveClient(client);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const path = `${cleanFolder}/${Date.now()}-${sanitizeFileName(file.name)}`;

  const { error } = await supabase.storage
    .from("site-media")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    return fail(error, "Failed to upload media image.");
  }

  const { data } = supabase.storage.from("site-media").getPublicUrl(path);
  return ok({ path, publicUrl: data.publicUrl });
}

export interface SiteMediaFile {
  name: string;
  path: string;
  publicUrl: string;
  createdAt: string | null;
  size: number | null;
}

/**
 * Lists public site media files in the `site-media` bucket (optionally under a folder).
 *
 * @access Admin (`admin`, `super_admin`)
 * @param folder - Optional subfolder (e.g. `"events"`, `"news"`, `"sponsors"`, or `""` for root).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `SiteMediaFile` objects with resolved public URLs.
 */
export async function listSiteMedia(
  folder = "",
  client?: TypedSupabaseClient
): Promise<ServiceResult<SiteMediaFile[]>> {
  const supabase = resolveClient(client);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const { data, error } = await supabase.storage
    .from("site-media")
    .list(cleanFolder, {
      limit: 100,
      sortBy: { column: "created_at", order: "desc" },
    });

  if (error) {
    return fail(error, "Failed to list site media files.");
  }

  const files: SiteMediaFile[] = (data ?? [])
    .filter((entry) => Boolean(entry.id))
    .map((entry) => {
      const path = cleanFolder ? `${cleanFolder}/${entry.name}` : entry.name;
      const { data: urlData } = supabase.storage
        .from("site-media")
        .getPublicUrl(path);
      return {
        name: entry.name,
        path,
        publicUrl: urlData.publicUrl,
        createdAt: entry.created_at ?? null,
        size:
          typeof entry.metadata?.size === "number" ? entry.metadata.size : null,
      };
    });

  return ok(files);
}

/**
 * Uploads a sponsor applicant's company logo (`logo.png` or `logo.svg`) into the
 * private `sponsor-applications` bucket under `{applicationId}/logo.(png|svg)`.
 *
 * @access Public (`anon` and `authenticated`)
 * @param applicationId - Client-generated UUID for the sponsor application.
 * @param file - PNG or SVG logo file (max 10 MB).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ path }` matching the table's `sponsor_app_logo_path` check constraint.
 */
export async function uploadSponsorApplicationLogo(
  applicationId: string,
  file: File,
  client?: TypedSupabaseClient
): Promise<ServiceResult<PrivateUploadResult>> {
  const supabase = resolveClient(client);
  const isSvg =
    file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
  const ext = isSvg ? "svg" : "png";
  const path = `${applicationId}/logo.${ext}`;

  const { error } = await supabase.storage
    .from("sponsor-applications")
    .upload(path, file, {
      upsert: false,
      contentType: file.type || (isSvg ? "image/svg+xml" : "image/png"),
    });

  if (error) {
    return fail(error, "Failed to upload company logo.");
  }

  return ok({ path });
}

/**
 * Uploads a sponsor applicant's optional brand guidelines PDF into the private
 * `sponsor-applications` bucket at `{applicationId}/brand-guidelines.pdf`.
 *
 * @access Public (`anon` and `authenticated`)
 * @param applicationId - Client-generated UUID for the sponsor application.
 * @param file - PDF brand guidelines file (max 10 MB).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ path }` matching `sponsor_app_brand_path`.
 */
export async function uploadSponsorApplicationGuidelines(
  applicationId: string,
  file: File,
  client?: TypedSupabaseClient
): Promise<ServiceResult<PrivateUploadResult>> {
  const supabase = resolveClient(client);
  const path = `${applicationId}/brand-guidelines.pdf`;

  const { error } = await supabase.storage
    .from("sponsor-applications")
    .upload(path, file, {
      upsert: false,
      contentType: file.type || "application/pdf",
    });

  if (error) {
    return fail(error, "Failed to upload brand guidelines PDF.");
  }

  return ok({ path });
}

/**
 * Generates a temporary signed URL to view or download a private sponsor application
 * logo or brand guidelines PDF from the `sponsor-applications` bucket.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param path - Storage object path (e.g. `{applicationId}/logo.png`).
 * @param expiresInSeconds - URL validity in seconds (default 300s = 5 min).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Temporary signed URL string.
 */
export async function getSponsorApplicationFileSignedUrl(
  path: string,
  expiresInSeconds = 300,
  client?: TypedSupabaseClient
): Promise<ServiceResult<string>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.storage
    .from("sponsor-applications")
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return fail(error, "Failed to generate sponsor asset link.");
  }

  return ok(data.signedUrl);
}

/**
 * Deletes an object from one of the configured Supabase Storage buckets.
 *
 * @access Authenticated (own files in `avatars`/`cvs`) | Staff (`certificates`) | Admin (`site-media`, `sponsor-applications`)
 * @param bucket - Target bucket name.
 * @param path - Storage object path to remove.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteStorageFile(
  bucket: StorageBucket,
  path: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    return fail(error, "Failed to delete storage file.");
  }

  return ok(true);
}

