"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createMember,
  deleteApplication,
  deleteMember,
  getAllApplications,
  getCvSignedUrl as getCvSignedUrlService,
  getMembers,
  reviewApplication,
  updateMember,
  updateProfileAsStaff,
  type ApplicationFilters,
  type ApplicationWithDetails,
  type CreateMemberPayload,
  type MemberWithCommittee,
  type ReviewApplicationPayload,
  type UpdateMemberPayload,
} from "@/services";
import { toServiceError, type ServiceError, type ServiceResult } from "@/lib/supabase";
import type { Profile } from "@/types/database.types";

export interface RecruitmentManagerData {
  applications: ApplicationWithDetails[];
  members: MemberWithCommittee[];
}

function unwrap<T>(result: ServiceResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export function useRecruitmentManager(initialFilters: ApplicationFilters = {}) {
  const [filters, setFilters] = useState<ApplicationFilters>(initialFilters);
  const [data, setData] = useState<RecruitmentManagerData>({
    applications: [],
    members: [],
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
      const [applicationsResult, membersResult] = await Promise.all([
        getAllApplications(filters),
        getMembers(),
      ]);
      const nextData = {
        applications: unwrap(applicationsResult),
        members: unwrap(membersResult),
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
  }, [filters]);

  useEffect(() => {
    void Promise.resolve().then(refetch);
  }, [refetch]);

  const runAction = useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
    setError(null);

    try {
      return await action();
    } catch (actionError) {
      setError(toServiceError(actionError));
      throw actionError;
    }
  }, []);

  const runMutation = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      mutationCount.current += 1;
      setIsMutating(true);

      try {
        return await runAction(action);
      } finally {
        mutationCount.current -= 1;
        setIsMutating(mutationCount.current > 0);
      }
    },
    [runAction]
  );

  const setApplicationFilters = useCallback(
    (nextFilters: ApplicationFilters) => setFilters(nextFilters),
    []
  );

  const review = useCallback(
    (applicationId: string, updates: ReviewApplicationPayload) =>
      runMutation(async () => {
        const application = unwrap(await reviewApplication(applicationId, updates));

        setData((current) => ({
          ...current,
          applications: current.applications.flatMap((item) => {
            if (item.id !== applicationId) {
              return [item];
            }

            const updatedItem: ApplicationWithDetails = {
              ...item,
              ...application,
              committees:
                application.committee_id === item.committee_id
                  ? item.committees
                  : null,
            };
            const matchesFilters =
              (!filters.status || updatedItem.status === filters.status) &&
              (!filters.committeeId ||
                updatedItem.committee_id === filters.committeeId);

            return matchesFilters ? [updatedItem] : [];
          }),
        }));

        if (updates.status === "active_member") {
          // The database trigger creates/promotes the member; refresh instead of inserting a duplicate.
          const membersResult = await getMembers();
          if (membersResult.error) {
            // The application review succeeded, but the local member list is
            // not trustworthy until the trigger-created member can be loaded.
            throw new Error(membersResult.error.message);
          }

          setData((current) => ({ ...current, members: membersResult.data }));
        }

        return application;
      }),
    [filters, runMutation]
  );

  const removeApplication = useCallback(
    (applicationId: string) =>
      runMutation(async () => {
        const result = unwrap(await deleteApplication(applicationId));
        setData((current) => ({
          ...current,
          applications: current.applications.filter(
            (application) => application.id !== applicationId
          ),
        }));
        return result;
      }),
    [runMutation]
  );

  const getCvDownloadUrl = useCallback(
    (path: string) =>
      runAction(async () => unwrap(await getCvSignedUrlService(path))),
    [runAction]
  );

  const addMember = useCallback(
    (payload: CreateMemberPayload) =>
      runMutation(async () => {
        const member = unwrap(await createMember(payload));
        setData((current) => ({
          ...current,
          members: [{ ...member, committees: null }, ...current.members],
        }));
        return member;
      }),
    [runMutation]
  );

  const editMember = useCallback(
    (memberId: string, updates: UpdateMemberPayload) =>
      runMutation(async () => {
        const member = unwrap(await updateMember(memberId, updates));
        setData((current) => ({
          ...current,
          members: current.members.map((item) =>
            item.id === memberId
              ? {
                  ...member,
                  committees:
                    item.committee_id === member.committee_id
                      ? item.committees
                      : null,
                }
              : item
          ),
        }));
        return member;
      }),
    [runMutation]
  );

  const removeMember = useCallback(
    (memberId: string) =>
      runMutation(async () => {
        const result = unwrap(await deleteMember(memberId));
        setData((current) => ({
          ...current,
          members: current.members.filter((member) => member.id !== memberId),
        }));
        return result;
      }),
    [runMutation]
  );

  const editProfile = useCallback(
    (
      profileId: string,
      updates: Parameters<typeof updateProfileAsStaff>[1]
    ) =>
      runMutation(async () => {
        const profile: Profile = unwrap(
          await updateProfileAsStaff(profileId, updates)
        );
        setData((current) => ({
          ...current,
          applications: current.applications.map((application) => ({
            ...application,
            applicant:
              application.applicant?.id === profileId
                ? {
                    ...application.applicant,
                    full_name: profile.full_name,
                    phone: profile.phone,
                    university: profile.university,
                    faculty: profile.faculty,
                    avatar_url: profile.avatar_url,
                  }
                : application.applicant,
          })),
        }));
        return profile;
      }),
    [runMutation]
  );

  return {
    data,
    filters,
    isLoading,
    isMutating,
    error,
    refetch,
    setFilters: setApplicationFilters,
    setApplicationFilters,
    reviewApplication: review,
    deleteApplication: removeApplication,
    getCvSignedUrl: getCvDownloadUrl,
    createMember: addMember,
    updateMember: editMember,
    deleteMember: removeMember,
    updateProfileAsStaff: editProfile,
  };
}
