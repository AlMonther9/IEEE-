"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ServiceError } from "@/lib/supabase";
import {
  getMyProfile,
  updateMyProfile,
  type ProfileSelfUpdatePayload,
  type ProfileWithCommittee,
} from "@/services/profiles.service";
import {
  getCvSignedUrl,
  uploadAvatar,
  uploadMyCv,
} from "@/services/storage.service";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function toFriendlyError(error: ServiceError, fallback: string): string {
  const code = error.code?.trim().toLowerCase() ?? "";
  const message = error.message?.trim().toLowerCase() ?? "";
  if (error.status === 429 || message.includes("rate limit")) {
    return "Too many requests. Please wait a minute and try again.";
  }
  if (code === "42501" || message.includes("permission denied")) {
    return "You don't have permission to perform this action.";
  }
  if (message.includes("failed to fetch") || message.includes("network")) {
    return "Network error. Please check your internet connection and try again.";
  }
  return fallback;
}

export interface UseProfilePortalReturn {
  profile: ProfileWithCommittee | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  saveProfile: (payload: ProfileSelfUpdatePayload) => Promise<boolean>;
  changeAvatar: (file: File) => Promise<boolean>;
  changeCv: (file: File) => Promise<boolean>;
  openCv: () => Promise<boolean>;
  refetch: () => Promise<void>;
}

function sanitizeSelfUpdatePayload(
  payload: ProfileSelfUpdatePayload
): ProfileSelfUpdatePayload {
  const safe: ProfileSelfUpdatePayload = {};
  if (payload.full_name !== undefined) safe.full_name = payload.full_name;
  if (payload.phone !== undefined) safe.phone = payload.phone;
  if (payload.university !== undefined) safe.university = payload.university;
  if (payload.faculty !== undefined) safe.faculty = payload.faculty;
  if (payload.university_id !== undefined) {
    safe.university_id = payload.university_id;
  }
  if (payload.avatar_url !== undefined) safe.avatar_url = payload.avatar_url;
  if (payload.cv_url !== undefined) safe.cv_url = payload.cv_url;
  return safe;
}

export function useProfilePortal(): UseProfilePortalReturn {
  const [profile, setProfile] = useState<ProfileWithCommittee | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSavingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refetch = useCallback(async () => {
    if (isMountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const result = await getMyProfile();
      if (!isMountedRef.current) return;

      if (result.error) {
        setError(toFriendlyError(result.error, "Unable to load your profile."));
        return;
      }

      setProfile(result.data);
    } catch {
      if (isMountedRef.current) {
        setError("Unable to load your profile. Please try again.");
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const saveProfile = useCallback(
    async (payload: ProfileSelfUpdatePayload): Promise<boolean> => {
      if (isSavingRef.current) {
        return false;
      }

      isSavingRef.current = true;
      if (isMountedRef.current) {
        setIsSaving(true);
        setError(null);
      }

      try {
        const safePayload = sanitizeSelfUpdatePayload(payload);
        const result = await updateMyProfile(safePayload);

        if (!isMountedRef.current) return false;

        if (result.error) {
          setError(toFriendlyError(result.error, "Failed to save profile changes."));
          return false;
        }

        setProfile((prev) => ({
          ...result.data,
          committees: prev?.committees ?? null,
        }));
        return true;
      } catch {
        if (isMountedRef.current) {
          setError("Failed to save profile changes. Please try again.");
        }
        return false;
      } finally {
        isSavingRef.current = false;
        if (isMountedRef.current) {
          setIsSaving(false);
        }
      }
    },
    []
  );

  const changeAvatar = useCallback(async (file: File): Promise<boolean> => {
    if (isSavingRef.current) {
      return false;
    }

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      if (isMountedRef.current) {
        setError("Invalid avatar format. Please upload a JPEG, PNG, or WebP image.");
      }
      return false;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      if (isMountedRef.current) {
        setError("Avatar image must be 2 MB or smaller.");
      }
      return false;
    }

    isSavingRef.current = true;
    if (isMountedRef.current) {
      setIsSaving(true);
      setError(null);
    }

    try {
      const uploadResult = await uploadAvatar(file);
      if (!isMountedRef.current) return false;

      if (uploadResult.error) {
        setError(toFriendlyError(uploadResult.error, "Failed to upload avatar."));
        return false;
      }

      const updateResult = await updateMyProfile({
        avatar_url: uploadResult.data.publicUrl,
      });
      if (!isMountedRef.current) return false;

      if (updateResult.error) {
        setError(toFriendlyError(updateResult.error, "Failed to save avatar."));
        return false;
      }

      setProfile((prev) => ({
        ...updateResult.data,
        committees: prev?.committees ?? null,
      }));
      return true;
    } catch {
      if (isMountedRef.current) {
        setError("Failed to update avatar. Please try again.");
      }
      return false;
    } finally {
      isSavingRef.current = false;
      if (isMountedRef.current) {
        setIsSaving(false);
      }
    }
  }, []);

  const changeCv = useCallback(async (file: File): Promise<boolean> => {
    if (isSavingRef.current) {
      return false;
    }

    isSavingRef.current = true;
    if (isMountedRef.current) {
      setIsSaving(true);
      setError(null);
    }

    try {
      const uploadResult = await uploadMyCv(file);
      if (!isMountedRef.current) return false;

      if (uploadResult.error) {
        setError(toFriendlyError(uploadResult.error, "Failed to upload CV."));
        return false;
      }

      const updateResult = await updateMyProfile({
        cv_url: uploadResult.data.path,
      });
      if (!isMountedRef.current) return false;

      if (updateResult.error) {
        setError(toFriendlyError(updateResult.error, "Failed to save CV."));
        return false;
      }

      setProfile((prev) => ({
        ...updateResult.data,
        committees: prev?.committees ?? null,
      }));
      return true;
    } catch {
      if (isMountedRef.current) {
        setError("Failed to update CV. Please try again.");
      }
      return false;
    } finally {
      isSavingRef.current = false;
      if (isMountedRef.current) {
        setIsSaving(false);
      }
    }
  }, []);

  const openCv = useCallback(async (): Promise<boolean> => {
    const cvPath = profile?.cv_url?.trim();
    if (!cvPath) {
      if (isMountedRef.current) {
        setError("No CV is uploaded yet.");
      }
      return false;
    }

    const popup = window.open("", "_blank");
    if (!popup) {
      if (isMountedRef.current) {
        setError("Popup was blocked. Please allow popups for this site and try again.");
      }
      return false;
    }

    popup.opener = null;

    if (isMountedRef.current) {
      setError(null);
    }

    try {
      const result = await getCvSignedUrl(cvPath);
      if (!isMountedRef.current) {
        if (!popup.closed) popup.close();
        return false;
      }

      if (result.error) {
        if (!popup.closed) popup.close();
        setError(toFriendlyError(result.error, "Unable to open CV right now."));
        return false;
      }

      if (!popup.closed) {
        popup.location.replace(result.data);
      }
      return true;
    } catch {
      if (!popup.closed) popup.close();
      if (isMountedRef.current) {
        setError("Unable to open CV right now. Please try again.");
      }
      return false;
    }
  }, [profile?.cv_url]);

  return {
    profile,
    isLoading,
    isSaving,
    error,
    saveProfile,
    changeAvatar,
    changeCv,
    openCv,
    refetch,
  };
}
