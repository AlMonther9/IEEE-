"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { getMyApplications, submitMembershipApplication } from "@/services/membership.service";
import type { MyApplicationItem, SubmitApplicationPayload } from "@/services/membership.service";
import { getCvSignedUrl, uploadMyCv } from "@/services/storage.service";
import { toServiceError, type ServiceError, type ServiceResult } from "@/lib/supabase";
import type { Committee, MembershipApplication } from "@/types/database.types";

const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024;
const CV_MIME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export interface SubmitJoinApplicationInput {
  committeeId: string;
  cvFile?: File;
}

function unwrap<T>(result: ServiceResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

function validateCvFile(file: File): void {
  if (file.size > MAX_CV_SIZE_BYTES) {
    throw new Error("CV files must be 5 MB or smaller.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase();
  const expectedMimeType = extension ? CV_MIME_TYPES[extension] : undefined;
  if (!expectedMimeType || (file.type && file.type !== expectedMimeType)) {
    throw new Error("CV files must be PDF, DOC, or DOCX.");
  }
}

export function useJoinApplication() {
  const [openCommittees, setOpenCommittees] = useState<Committee[]>([]);
  const [myApplications, setMyApplications] = useState<MyApplicationItem[]>([]);
  const [isMember, setIsMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<ServiceError | null>(null);
  const requestId = useRef(0);
  const mutationCount = useRef(0);
  const canApply = !isMember && openCommittees.length > 0;

  const refetch = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setIsLoading(true);
    setError(null);

    try {
      const [committeesResult, applicationsResult, accessResult] =
        await Promise.all([
          getCommittees({ acceptingOnly: true }),
          getMyApplications(),
          getMyAccessContext(),
        ]);
      const nextCommittees = unwrap(committeesResult);
      const nextApplications = unwrap(applicationsResult);
      const nextAccess = unwrap(accessResult);

      if (currentRequestId === requestId.current) {
        setOpenCommittees(nextCommittees);
        setMyApplications(nextApplications);
        setIsMember(nextAccess.isMember);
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

  const submitApplication = useCallback(
    (input: SubmitJoinApplicationInput): Promise<MembershipApplication> =>
      runMutation(async () => {
        const committeeId = input.committeeId.trim();
        if (!committeeId) {
          throw new Error("Choose a committee before submitting your application.");
        }
        if (isMember) {
          throw new Error("Current members cannot submit a Join Us application.");
        }
        const committee = openCommittees.find(
          (openCommittee) => openCommittee.id === committeeId
        );
        if (!committee) {
          throw new Error("Choose a committee that is currently accepting members.");
        }
        if (input.cvFile) {
          validateCvFile(input.cvFile);
        }

        const cvUpload = input.cvFile
          ? unwrap(await uploadMyCv(input.cvFile))
          : null;
        const payload: SubmitApplicationPayload = {
          committee_id: committeeId,
          ...(cvUpload ? { cv_url: cvUpload.path } : {}),
        };
        const application = unwrap(
          await submitMembershipApplication(payload)
        );
        const localApplication: MyApplicationItem = {
          ...application,
          committees: {
            id: committee.id,
            name: committee.name,
            accepting_members: committee.accepting_members,
          },
        };

        setMyApplications((current) => [
          localApplication,
          ...current.filter((item) => item.id !== application.id),
        ]);

        try {
          const applicationsResult = await getMyApplications();
          if (applicationsResult.error) {
            setError(applicationsResult.error);
          } else {
            setMyApplications(applicationsResult.data);
          }
        } catch (refreshError) {
          setError(toServiceError(refreshError));
        }

        return application;
      }),
    [isMember, openCommittees, runMutation]
  );

  const openCv = useCallback(
    (path: string): Promise<string> =>
      runAction(async () => {
        if (!path.trim()) {
          throw new Error("A CV path is required.");
        }

        return unwrap(await getCvSignedUrl(path));
      }),
    [runAction]
  );

  return {
    openCommittees,
    myApplications,
    isMember,
    canApply,
    isLoading,
    isMutating,
    error,
    refetch,
    submitApplication,
    openCv,
  };
}
