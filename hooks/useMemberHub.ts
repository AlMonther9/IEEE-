"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnnouncementWithMeta } from "@/services/announcements.service";
import { getInternalAnnouncements } from "@/services/announcements.service";
import { getMyAccessContext } from "@/services/auth.service";
import { getMyMemberRecord } from "@/services/membership.service";
import { toServiceError, type ServiceError, type ServiceResult } from "@/lib/supabase";
import type { AnnouncementAudience } from "@/types/database.types";
import type { MemberWithCommittee } from "@/services/membership.service";

export type MemberHubAudienceFilter = "all" | AnnouncementAudience;

export interface MemberHubData {
  memberRecord: MemberWithCommittee | null;
  announcements: AnnouncementWithMeta[];
  isMember: boolean;
}

const EMPTY_DATA: MemberHubData = {
  memberRecord: null,
  announcements: [],
  isMember: false,
};

function unwrap<T>(result: ServiceResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export function useMemberHub() {
  const [data, setData] = useState<MemberHubData>(EMPTY_DATA);
  const [audienceFilter, setAudienceFilter] =
    useState<MemberHubAudienceFilter>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ServiceError | null>(null);
  const requestId = useRef(0);

  const refetch = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setError(null);

    try {
      const accessContext = unwrap(await getMyAccessContext());

      if (!accessContext.isMember) {
        if (currentRequestId === requestId.current) {
          setData(EMPTY_DATA);
        }
        return;
      }

      const [memberResult, announcementsResult] = await Promise.all([
        getMyMemberRecord(),
        getInternalAnnouncements(),
      ]);
      const nextData: MemberHubData = {
        memberRecord: unwrap(memberResult),
        announcements: unwrap(announcementsResult),
        isMember: true,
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

  const filteredAnnouncements = useMemo(
    () =>
      audienceFilter === "all"
        ? data.announcements
        : data.announcements.filter(
            (announcement) => announcement.audience === audienceFilter
          ),
    [audienceFilter, data.announcements]
  );

  const filteredData: MemberHubData = {
    ...data,
    announcements: filteredAnnouncements,
  };

  return {
    data: filteredData,
    memberRecord: data.memberRecord,
    announcements: filteredAnnouncements,
    allAnnouncements: data.announcements,
    isMember: data.isMember,
    audienceFilter,
    setAudienceFilter,
    isLoading,
    isMutating: false,
    error,
    refetch,
  };
}
