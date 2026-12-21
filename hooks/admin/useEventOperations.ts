"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteCertificate as deleteCertificateService,
  getCertificatesByEvent,
  getEventRegistrations,
  issueCertificate as issueCertificateService,
  markEventAttendance as markEventAttendanceService,
  updateRegistrationStatus as updateRegistrationStatusService,
  uploadCertificatePdf,
  type CertificateWithRecipient,
  type EventRegistrationWithAttendee,
} from "@/services";
import { toServiceError, type ServiceError, type ServiceResult } from "@/lib/supabase";
import type {
  Certificate,
  RegistrationStatus,
} from "@/types/database.types";

const MAX_CERTIFICATE_SIZE_BYTES = 10 * 1024 * 1024;
const PDF_MIME_TYPE = "application/pdf";

export interface EventOperationsData {
  registrations: EventRegistrationWithAttendee[];
  certificates: CertificateWithRecipient[];
}

function unwrap<T>(result: ServiceResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export function useEventOperations(eventId: string) {
  const [data, setData] = useState<EventOperationsData>({
    registrations: [],
    certificates: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<ServiceError | null>(null);
  const requestId = useRef(0);
  const mutationCount = useRef(0);

  const refetch = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setError(null);

    try {
      const [registrationsResult, certificatesResult] = await Promise.all([
        getEventRegistrations(eventId),
        getCertificatesByEvent(eventId),
      ]);
      const nextData = {
        registrations: unwrap(registrationsResult),
        certificates: unwrap(certificatesResult),
      };

      if (currentRequestId === requestId.current) {
        setData(nextData);
      }
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(toServiceError(loadError));
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [eventId]);

  useEffect(() => {
    void Promise.resolve().then(refetch);
  }, [refetch]);

  const runMutation = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      mutationCount.current += 1;
      setIsMutating(true);
      setError(null);

      try {
        return await action();
      } catch (actionError) {
        setError(toServiceError(actionError));
        throw actionError;
      } finally {
        mutationCount.current -= 1;
        setIsMutating(mutationCount.current > 0);
      }
    },
    []
  );

  const updateRegistrationStatus = useCallback(
    (registrationId: string, status: RegistrationStatus) =>
      runMutation(async () => {
        const registration = unwrap(
          await updateRegistrationStatusService(registrationId, status)
        );
        setData((current) => ({
          ...current,
          registrations: current.registrations.map((item) =>
            item.id === registrationId ? { ...item, ...registration } : item
          ),
        }));
        return registration;
      }),
    [runMutation]
  );

  const markAttendance = useCallback(
    (registrationId: string, attended: boolean) =>
      runMutation(async () => {
        const attendance = unwrap(
          await markEventAttendanceService(registrationId, attended)
        );
        setData((current) => ({
          ...current,
          registrations: current.registrations.map((item) =>
            item.id === registrationId
              ? { ...item, event_attendance: attendance }
              : item
          ),
        }));
        return attendance;
      }),
    [runMutation]
  );

  const toggleAttendance = useCallback(
    (registrationId: string) => {
      const registration = data.registrations.find(
        (item) => item.id === registrationId
      );
      if (!registration) {
        const missingRegistrationError = new Error(
          `Registration "${registrationId}" is not loaded.`
        );
        setError(toServiceError(missingRegistrationError));
        return Promise.reject(missingRegistrationError);
      }

      return markAttendance(
        registrationId,
        !(registration.event_attendance?.attended ?? false)
      );
    },
    [data.registrations, markAttendance]
  );

  const issueCertificate = useCallback(
    (userId: string, file: File) =>
      runMutation(async () => {
        if (!userId.trim()) {
          throw new Error("A recipient user ID is required.");
        }
        if (file.type !== PDF_MIME_TYPE) {
          throw new Error("Certificate files must be PDF documents.");
        }
        if (file.size > MAX_CERTIFICATE_SIZE_BYTES) {
          throw new Error("Certificate files must be 10 MB or smaller.");
        }
        if (!eventId.trim()) {
          throw new Error("An event ID is required to issue a certificate.");
        }

        const upload = unwrap(await uploadCertificatePdf(userId, file));
        const certificate: Certificate = unwrap(
          await issueCertificateService({
            user_id: userId,
            event_id: eventId,
            file_url: upload.path,
          })
        );
        const certificateWithRecipient: CertificateWithRecipient = {
          ...certificate,
          recipient: null,
        };
        setData((current) => ({
          ...current,
          certificates: [certificateWithRecipient, ...current.certificates],
        }));
        return certificate;
      }),
    [eventId, runMutation]
  );

  const removeCertificate = useCallback(
    (certificateId: string) =>
      runMutation(async () => {
        const result = unwrap(await deleteCertificateService(certificateId));
        setData((current) => ({
          ...current,
          certificates: current.certificates.filter(
            (certificate) => certificate.id !== certificateId
          ),
        }));
        return result;
      }),
    [runMutation]
  );

  return {
    data,
    isLoading,
    isMutating,
    error,
    refetch,
    updateRegistrationStatus,
    markAttendance,
    toggleAttendance,
    issueCertificate,
    deleteCertificate: removeCertificate,
  };
}
