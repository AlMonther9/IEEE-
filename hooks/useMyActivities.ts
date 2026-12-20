"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ServiceError } from "@/lib/supabase";
import { getMyCertificates } from "@/services/certificates.service";
import {
  cancelMyEventRegistration,
  getMyEventRegistrations,
  type MyEventRegistrationItem,
} from "@/services/events.service";
import { getCertificateSignedUrl } from "@/services/storage.service";
import type { Certificate } from "@/types/database.types";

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

export interface ActivityRegistrationItem extends MyEventRegistrationItem {
  canCancel: boolean;
}

export interface UseMyActivitiesReturn {
  registrations: ActivityRegistrationItem[];
  certificates: Certificate[];
  isLoading: boolean;
  error: string | null;
  cancelRegistration: (registrationId: string) => Promise<boolean>;
  downloadCertificate: (fileUrl: string) => Promise<boolean>;
  refetch: () => Promise<void>;
}

function withCanCancel(
  items: MyEventRegistrationItem[]
): ActivityRegistrationItem[] {
  return items.map((item) => ({
    ...item,
    canCancel: !item.event_attendance?.attended,
  }));
}

export function useMyActivities(): UseMyActivitiesReturn {
  const [registrations, setRegistrations] = useState<ActivityRegistrationItem[]>(
    []
  );
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);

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
      const [registrationsRes, certificatesRes] = await Promise.all([
        getMyEventRegistrations(),
        getMyCertificates(),
      ]);

      if (!isMountedRef.current) return;

      if (registrationsRes.error) {
        setError(toFriendlyError(registrationsRes.error, "Unable to load your registrations."));
        return;
      }

      if (certificatesRes.error) {
        setError(toFriendlyError(certificatesRes.error, "Unable to load your certificates."));
        return;
      }

      setRegistrations(withCanCancel(registrationsRes.data));
      setCertificates(certificatesRes.data);
    } catch {
      if (isMountedRef.current) {
        setError("Unable to load your activities. Please try again.");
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

  const cancelRegistration = useCallback(
    async (registrationId: string): Promise<boolean> => {
      const target = registrations.find((item) => item.id === registrationId);
      if (!target) {
        if (isMountedRef.current) {
          setError("Registration not found.");
        }
        return false;
      }

      if (!target.canCancel) {
        if (isMountedRef.current) {
          setError(
            "You cannot cancel this registration because attendance has already been recorded."
          );
        }
        return false;
      }

      if (isMountedRef.current) {
        setError(null);
      }

      try {
        const cancelRes = await cancelMyEventRegistration(registrationId);
        if (!isMountedRef.current) return false;

        if (cancelRes.error) {
          setError(toFriendlyError(cancelRes.error, "Failed to cancel registration."));
          return false;
        }

        const refreshedRes = await getMyEventRegistrations();
        if (!isMountedRef.current) return false;

        if (refreshedRes.error) {
          setError(toFriendlyError(refreshedRes.error, "Unable to refresh registrations."));
          return false;
        }

        setRegistrations(withCanCancel(refreshedRes.data));
        return true;
      } catch {
        if (isMountedRef.current) {
          setError("Failed to cancel registration. Please try again.");
        }
        return false;
      }
    },
    [registrations]
  );

  const downloadCertificate = useCallback(
    async (fileUrl: string): Promise<boolean> => {
      const trimmedPath = fileUrl.trim();
      if (!trimmedPath) {
        if (isMountedRef.current) {
          setError("Certificate file is unavailable.");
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
        const result = await getCertificateSignedUrl(trimmedPath);
        if (!isMountedRef.current) {
          if (!popup.closed) popup.close();
          return false;
        }

        if (result.error) {
          if (!popup.closed) popup.close();
          setError(toFriendlyError(result.error, "Unable to download certificate right now."));
          return false;
        }

        if (!popup.closed) {
          popup.location.replace(result.data);
        }
        return true;
      } catch {
        if (!popup.closed) popup.close();
        if (isMountedRef.current) {
          setError("Unable to download certificate right now. Please try again.");
        }
        return false;
      }
    },
    []
  );

  return {
    registrations,
    certificates,
    isLoading,
    error,
    cancelRegistration,
    downloadCertificate,
    refetch,
  };
}
