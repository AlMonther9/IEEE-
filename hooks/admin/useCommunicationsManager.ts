"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createAnnouncement,
  deleteAnnouncement,
  getEmailLogs,
  getEmailSubscribers,
  getInternalAnnouncements,
  sendNotification,
  setSubscriberStatus,
  updateAnnouncement,
  type AnnouncementWithMeta,
  type CreateAnnouncementPayload,
  type SendNotificationPayload,
  type UpdateAnnouncementPayload,
} from "@/services";
import { toServiceError, type ServiceError, type ServiceResult } from "@/lib/supabase";
import type {
  EmailLog,
  EmailSubscriber,
  InternalAnnouncement,
} from "@/types/database.types";

export interface CommunicationsManagerData {
  announcements: AnnouncementWithMeta[];
  emailSubscribers: EmailSubscriber[];
  emailLogs: EmailLog[];
}

function unwrap<T>(result: ServiceResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

function validateNotificationTarget(payload: SendNotificationPayload): void {
  if (
    payload.audience === "individual" &&
    (!payload.userIds?.length || payload.userIds.some((userId) => !userId.trim()))
  ) {
    throw new Error(
      "At least one valid user ID is required for an individual notification."
    );
  }
  if (payload.audience === "committee" && !payload.committeeId?.trim()) {
    throw new Error("A committee ID is required for a committee notification.");
  }
  if (
    payload.audience === "event_registrants" &&
    !payload.eventId?.trim()
  ) {
    throw new Error(
      "An event ID is required for an event registrants notification."
    );
  }
}

export function useCommunicationsManager() {
  const [data, setData] = useState<CommunicationsManagerData>({
    announcements: [],
    emailSubscribers: [],
    emailLogs: [],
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
      const [announcementsResult, subscribersResult, logsResult] =
        await Promise.all([
          getInternalAnnouncements(),
          getEmailSubscribers(),
          getEmailLogs(),
        ]);
      const nextData = {
        announcements: unwrap(announcementsResult),
        emailSubscribers: unwrap(subscribersResult),
        emailLogs: unwrap(logsResult),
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
  }, []);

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

  const addAnnouncement = useCallback(
    (payload: CreateAnnouncementPayload) =>
      runMutation(async () => {
        const announcement: InternalAnnouncement = unwrap(
          await createAnnouncement(payload)
        );
        setData((current) => ({
          ...current,
          announcements: [
            { ...announcement, committees: null, creator: null },
            ...current.announcements,
          ],
        }));
        return announcement;
      }),
    [runMutation]
  );

  const editAnnouncement = useCallback(
    (announcementId: string, updates: UpdateAnnouncementPayload) =>
      runMutation(async () => {
        const announcement: InternalAnnouncement = unwrap(
          await updateAnnouncement(announcementId, updates)
        );
        setData((current) => ({
          ...current,
          announcements: current.announcements.map((item) =>
            item.id === announcementId
              ? {
                  ...item,
                  ...announcement,
                  committees:
                    item.committee_id === announcement.committee_id
                      ? item.committees
                      : null,
                }
              : item
          ),
        }));
        return announcement;
      }),
    [runMutation]
  );

  const removeAnnouncement = useCallback(
    (announcementId: string) =>
      runMutation(async () => {
        const result = unwrap(await deleteAnnouncement(announcementId));
        setData((current) => ({
          ...current,
          announcements: current.announcements.filter(
            (item) => item.id !== announcementId
          ),
        }));
        return result;
      }),
    [runMutation]
  );

  const notifyUsers = useCallback(
    (payload: SendNotificationPayload) =>
      runMutation(async () => {
        validateNotificationTarget(payload);
        return unwrap(await sendNotification(payload));
      }),
    [runMutation]
  );

  const updateEmailSubscriberStatus = useCallback(
    (subscriberId: string, isSubscribed: boolean) =>
      runMutation(async () => {
        const subscriber = unwrap(
          await setSubscriberStatus(subscriberId, isSubscribed)
        );
        setData((current) => ({
          ...current,
          emailSubscribers: current.emailSubscribers.map((item) =>
            item.id === subscriberId ? subscriber : item
          ),
        }));
        return subscriber;
      }),
    [runMutation]
  );

  return {
    data,
    isLoading,
    isMutating,
    error,
    refetch,
    createAnnouncement: addAnnouncement,
    updateAnnouncement: editAnnouncement,
    deleteAnnouncement: removeAnnouncement,
    sendNotification: notifyUsers,
    setSubscriberStatus: updateEmailSubscriberStatus,
  };
}
