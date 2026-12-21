"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Trash2,
  XCircle,
} from "lucide-react";
import type { ApplicationWithDetails } from "@/services/membership.service";
import {
  deleteApplication,
  reviewApplication,
} from "@/services/membership.service";
import { getCvSignedUrl } from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type { Committee } from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminLinkButton,
  AdminModal,
} from "@/components/admin/ui/AdminPrimitives";
import {
  formatAdminDate,
  formatShortAppId,
  getRecruitmentStatusMeta,
} from "@/components/admin/recruitment/RecruitmentClient";

type StepId = "review" | "interview" | "decision";
type InterviewFormat = "offline" | "online";

function extractFileName(path: string | null): string {
  if (!path) return "";
  const cleaned = path.split("?")[0];
  const segment = cleaned.split("/").pop() ?? cleaned;
  return segment.replace(/^\d+-/, "");
}

function formatCairoPreview(dateStr: string, timeStr: string): string {
  if (!dateStr) return "Date not selected";
  const parsed = new Date(`${dateStr}T${timeStr || "12:00"}:00+02:00`);
  if (Number.isNaN(parsed.getTime())) return `${dateStr} ${timeStr}`;
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
  if (!timeStr) return formattedDate;
  const formattedTime = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(parsed);
  return `${formattedDate} at ${formattedTime} Cairo time`;
}

function formatStoredInterview(iso: string | null): string {
  if (!iso) return "Not scheduled yet";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function parseInitialInterviewFields(app: ApplicationWithDetails) {
  let date = "";
  let startTime = "15:30";
  const endTime = "16:00";

  if (app.interview_at) {
    const parsed = new Date(app.interview_at);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, "0");
      const d = String(parsed.getDate()).padStart(2, "0");
      const hh = String(parsed.getHours()).padStart(2, "0");
      const mm = String(parsed.getMinutes()).padStart(2, "0");
      date = `${y}-${m}-${d}`;
      startTime = `${hh}:${mm}`;
    }
  }

  const note = app.interview_note ?? "";
  const isOnline =
    /format:\s*online/i.test(note) ||
    Boolean(
      app.interview_link &&
        /meet\.google|zoom\.us|teams\.microsoft/i.test(app.interview_link)
    );

  return {
    date,
    startTime,
    endTime,
    format: (isOnline ? "online" : "offline") as InterviewFormat,
    venue: isOnline ? "" : note.replace(/^Format:[^|]*\|?\s*/i, "").trim(),
    mapsLink: !isOnline ? (app.interview_link ?? "") : "",
    platform: /zoom/i.test(note)
      ? "Zoom"
      : /teams/i.test(note)
        ? "Microsoft Teams"
        : "Google Meet",
    meetingLink: isOnline ? (app.interview_link ?? "") : "",
  };
}

export function ApplicationReviewClient({
  initialApplication,
  committees,
  initialStep = "review",
}: {
  initialApplication: ApplicationWithDetails;
  committees: Committee[];
  initialStep?: StepId;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [application, setApplication] =
    useState<ApplicationWithDetails>(initialApplication);
  const [activeStep, setActiveStep] = useState<StepId>(initialStep);

  // Committee reassignment
  const [selectedCommitteeId, setSelectedCommitteeId] = useState(
    initialApplication.committee_id
  );
  const [isSavingCommittee, setIsSavingCommittee] = useState(false);

  // CV preview modal state
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [cvSignedUrl, setCvSignedUrl] = useState<string | null>(null);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);

  // Interview form state
  const parsedInterview = useMemo(
    () => parseInitialInterviewFields(initialApplication),
    [initialApplication]
  );
  const [interviewDate, setInterviewDate] = useState(parsedInterview.date);
  const [startTime, setStartTime] = useState(parsedInterview.startTime);
  const [endTime, setEndTime] = useState(parsedInterview.endTime);
  const [interviewFormat, setInterviewFormat] = useState<InterviewFormat>(
    parsedInterview.format
  );
  const [venueAddress, setVenueAddress] = useState(parsedInterview.venue);
  const [mapsLink, setMapsLink] = useState(parsedInterview.mapsLink);
  const [meetingPlatform, setMeetingPlatform] = useState(
    parsedInterview.platform
  );
  const [meetingLink, setMeetingLink] = useState(parsedInterview.meetingLink);
  const [isSavingInterview, setIsSavingInterview] = useState(false);

  // Decision & Delete modals
  const [confirmDecision, setConfirmDecision] = useState<
    "active_member" | "rejected" | null
  >(null);
  const [isSavingDecision, setIsSavingDecision] = useState(false);
  const [isMarkingInterviewed, setIsMarkingInterviewed] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fullName = application.applicant?.full_name ?? "Applicant";
  const firstName = fullName.split(/\s+/)[0] || "the applicant";
  const appCode = formatShortAppId(application.id);
  const committeeName = application.committees?.name ?? "Unassigned";
  const statusMeta = getRecruitmentStatusMeta(application);
  const cvFileName = extractFileName(application.cv_url);
  const isPdfCv = cvFileName.toLowerCase().endsWith(".pdf");

  const hasInterviewScheduled = Boolean(application.interview_at);
  const isInterviewComplete =
    application.status === "interviewed" ||
    application.status === "active_member" ||
    application.status === "rejected";

  const isInterviewFormValid = Boolean(
    interviewDate &&
      startTime &&
      endTime &&
      (interviewFormat === "offline"
        ? venueAddress.trim().length >= 3
        : /^https?:\/\//i.test(meetingLink.trim()))
  );

  const handleOpenCvPreview = async () => {
    setCvModalOpen(true);
    setCvError(null);
    setCvSignedUrl(null);

    if (!application.cv_url) {
      setCvError("No CV file was attached to this application.");
      return;
    }

    if (/^https?:\/\//i.test(application.cv_url)) {
      setCvSignedUrl(application.cv_url);
      return;
    }

    setCvLoading(true);
    try {
      const result = await getCvSignedUrl(application.cv_url, 300);
      if (result.error) {
        setCvError(result.error.message);
      } else {
        setCvSignedUrl(result.data);
      }
    } finally {
      setCvLoading(false);
    }
  };

  const handleCommitteeChange = async (newCommitteeId: string) => {
    setSelectedCommitteeId(newCommitteeId);
    if (newCommitteeId === application.committee_id) return;

    setIsSavingCommittee(true);
    try {
      const result = await reviewApplication(application.id, {
        committee_id: newCommitteeId,
      });
      if (result.error) {
        setSelectedCommitteeId(application.committee_id);
        toast({
          variant: "error",
          title: "Couldn't update committee",
          description: result.error.message,
        });
        return;
      }

      const matched = committees.find((c) => c.id === newCommitteeId) ?? null;
      setApplication((prev) => ({
        ...prev,
        committee_id: newCommitteeId,
        committees: matched ? { id: matched.id, name: matched.name } : null,
      }));
      toast({
        variant: "success",
        title: "Committee updated",
        description: `${fullName} moved to ${matched?.name ?? "selected committee"}.`,
      });
      router.refresh();
    } finally {
      setIsSavingCommittee(false);
    }
  };

  const handleScheduleInterview = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!isInterviewFormValid || isSavingInterview) return;

    const trimmedMaps = mapsLink.trim();
    if (
      interviewFormat === "offline" &&
      trimmedMaps &&
      !/^https?:\/\//i.test(trimmedMaps)
    ) {
      toast({
        variant: "error",
        title: "Invalid Maps link",
        description: "Please paste a valid https:// Google Maps link.",
      });
      return;
    }

    setIsSavingInterview(true);
    try {
      const isoStart = new Date(
        `${interviewDate}T${startTime}:00+02:00`
      ).toISOString();
      const note =
        interviewFormat === "offline"
          ? `Format: Offline | ${startTime}–${endTime} Cairo time | Venue: ${venueAddress.trim()}`
          : `Format: Online (${meetingPlatform}) | ${startTime}–${endTime} Cairo time`;
      const linkToStore =
        interviewFormat === "offline"
          ? trimmedMaps || null
          : meetingLink.trim();

      const result = await reviewApplication(application.id, {
        interview_at: isoStart,
        interview_link: linkToStore,
        interview_note: note,
      });

      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't schedule interview",
          description: result.error.message,
        });
        return;
      }

      setApplication((prev) => ({
        ...prev,
        ...result.data,
      }));
      toast({
        variant: "success",
        title: "Interview scheduled",
        description: `${firstName} has been notified in-app with the interview details.`,
      });
      setActiveStep("decision");
      router.refresh();
    } finally {
      setIsSavingInterview(false);
    }
  };

  const handleMarkInterviewed = async () => {
    if (isMarkingInterviewed) return;
    setIsMarkingInterviewed(true);
    try {
      const result = await reviewApplication(application.id, {
        status: "interviewed",
      });
      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't update status",
          description: result.error.message,
        });
        return;
      }
      setApplication((prev) => ({ ...prev, ...result.data }));
      toast({
        variant: "success",
        title: "Marked as interviewed",
        description: `${firstName}'s application is ready for a final decision.`,
      });
      router.refresh();
    } finally {
      setIsMarkingInterviewed(false);
    }
  };

  const handleConfirmDecision = async () => {
    if (!confirmDecision || isSavingDecision) return;
    setIsSavingDecision(true);
    try {
      const result = await reviewApplication(application.id, {
        status: confirmDecision,
      });
      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't save decision",
          description: result.error.message,
        });
        return;
      }

      setApplication((prev) => ({ ...prev, ...result.data }));
      setConfirmDecision(null);
      toast({
        variant: "success",
        title:
          confirmDecision === "active_member"
            ? `${firstName} accepted as Active Member`
            : "Application rejected",
        description:
          confirmDecision === "active_member"
            ? "Member record created/updated and role promoted to Branch Member."
            : `${firstName} has been notified in the app.`,
      });
      router.refresh();
    } finally {
      setIsSavingDecision(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteApplication(application.id);
      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't delete application",
          description: result.error.message,
        });
        return;
      }
      toast({
        variant: "success",
        title: "Application deleted",
        description: `${fullName}'s application has been removed.`,
      });
      router.push("/admin/recruitment");
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  const stepHeader = {
    review: {
      title: "Applicant review",
      subtitle: "Read the application and CV before choosing a next step.",
    },
    interview: {
      title: "Schedule interview",
      subtitle: `Set the interview details and notify ${firstName} in the app.`,
    },
    decision: {
      title: "Application decision",
      subtitle: `Review the interview and record the outcome for ${firstName}'s application.`,
    },
  }[activeStep];

  const steps: {
    id: StepId;
    num: string;
    label: string;
    done: boolean;
  }[] = [
    {
      id: "review",
      num: "01",
      label: "Review application",
      done: activeStep !== "review" || hasInterviewScheduled || isInterviewComplete,
    },
    {
      id: "interview",
      num: "02",
      label: "Interview",
      done: isInterviewComplete || (activeStep === "decision" && hasInterviewScheduled),
    },
    {
      id: "decision",
      num: "03",
      label: "Decision",
      done:
        application.status === "active_member" ||
        application.status === "rejected",
    },
  ];

  return (
    <>
      {/* Breadcrumb Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#e2e8f0] bg-white px-5 py-[13px]">
        <div className="min-w-0 flex-1">
          <nav
            aria-label="Breadcrumb"
            className="mb-1 flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-[#0917a9]"
          >
            <Link href="/admin/recruitment" className="hover:underline">
              Recruitment
            </Link>
            <span className="text-[#94a3b8]">/</span>
            <Link href="/admin/recruitment" className="hover:underline">
              Applications
            </Link>
            <span className="text-[#94a3b8]">/</span>
            <span className="font-semibold">{appCode}</span>
          </nav>
          <h1 className="text-[26px] font-bold leading-tight text-[#010318] sm:text-[32px]">
            {stepHeader.title}
          </h1>
          <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
            {stepHeader.subtitle}
          </p>
        </div>
        <AdminBadge tone={statusMeta.tone}>{statusMeta.label}</AdminBadge>
      </header>

      {/* 3-Step Horizontal Stepper Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {steps.map((step) => {
          const isCurrent = activeStep === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStep(step.id)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-[10px] border bg-white px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50 ${
                isCurrent
                  ? "border-[#0917a9]/40 ring-1 ring-[#0917a9]/20"
                  : "border-[#e2e8f0] hover:border-[#cbd5e1]"
              }`}
            >
              {step.done && !isCurrent ? (
                <AdminBadge tone="success">Done</AdminBadge>
              ) : (
                <span
                  className={`inline-flex items-center rounded-[5px] px-2 py-0.5 text-[12px] font-semibold ${
                    isCurrent
                      ? "bg-[#e7e9fe] text-[#0917a9]"
                      : "bg-[#f8fafc] text-[#595959]"
                  }`}
                >
                  {step.num}
                </span>
              )}
              <span
                className={`text-[14px] font-semibold ${
                  isCurrent ? "text-[#0917a9]" : "text-[#010318]"
                }`}
              >
                {step.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main 2-column content area */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-4">
          {activeStep === "review" && (
            <>
              <AdminCard className="p-5">
                <h2 className="text-[18px] font-bold text-[#010318]">
                  Application details
                </h2>
                <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                  Contact, academic, and committee details from the application.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Contact details */}
                  <div>
                    <h3 className="mb-2 text-[13px] font-semibold text-[#010318]">
                      Contact details
                    </h3>
                    <div className="divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
                      <div className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
                        <span className="text-[#595959]">Full name</span>
                        <span className="font-medium text-[#010318]">
                          {fullName}
                        </span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
                        <span className="text-[#595959]">Email</span>
                        <span className="break-all font-medium text-[#010318]">
                          {application.applicant?.email ?? "—"}
                        </span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
                        <span className="text-[#595959]">Phone number</span>
                        <span className="font-medium text-[#010318]">
                          {application.applicant?.phone ?? "Not provided"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Academic details */}
                  <div>
                    <h3 className="mb-2 text-[13px] font-semibold text-[#010318]">
                      Academic details
                    </h3>
                    <div className="divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
                      <div className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
                        <span className="text-[#595959]">University</span>
                        <span className="font-medium text-[#010318]">
                          {application.applicant?.university ?? "Not provided"}
                        </span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
                        <span className="text-[#595959]">Faculty</span>
                        <span className="font-medium text-[#010318]">
                          {application.applicant?.faculty ?? "Not provided"}
                        </span>
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-2 px-3 py-2">
                        <span className="text-[#595959]">Committee</span>
                        <select
                          aria-label="Assigned committee"
                          value={selectedCommitteeId}
                          disabled={isSavingCommittee}
                          onChange={(e) => handleCommitteeChange(e.target.value)}
                          className="w-full cursor-pointer rounded-[5px] border border-[#e2e8f0] bg-white px-2 py-0.5 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none disabled:opacity-60"
                        >
                          {committees.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CV Attachment Row */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] pt-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#e7e9fe] text-[#0917a9]">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#010318]">
                        {cvFileName || "No CV attached"}
                      </p>
                      <p className="text-[12px] font-medium text-[#595959]">
                        {application.cv_url
                          ? "Private attachment · Signed download link"
                          : "Applicant did not upload a CV file"}
                      </p>
                    </div>
                  </div>
                  <AdminButton
                    variant="secondary"
                    onClick={handleOpenCvPreview}
                    disabled={!application.cv_url}
                  >
                    Preview CV
                  </AdminButton>
                </div>
              </AdminCard>

              {/* Interview & Review Notes summary card */}
              <AdminCard className="p-5">
                <h2 className="text-[18px] font-bold text-[#010318]">
                  Interview &amp; review history
                </h2>
                <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                  Timeline of interview details and staff review updates.
                </p>

                <div className="mt-4 divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
                  <div className="grid grid-cols-[150px_1fr] gap-2 px-3.5 py-2.5">
                    <span className="text-[#595959]">Interview time</span>
                    <span className="font-medium text-[#010318]">
                      {formatStoredInterview(application.interview_at)}
                    </span>
                  </div>
                  <div className="grid grid-cols-[150px_1fr] gap-2 px-3.5 py-2.5">
                    <span className="text-[#595959]">Details / note</span>
                    <span className="font-medium text-[#010318]">
                      {application.interview_note || "No interview note recorded yet"}
                    </span>
                  </div>
                  <div className="grid grid-cols-[150px_1fr] gap-2 px-3.5 py-2.5">
                    <span className="text-[#595959]">Meeting / map link</span>
                    {application.interview_link &&
                    /^https?:\/\//i.test(application.interview_link) ? (
                      <a
                        href={application.interview_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 break-all font-medium text-[#0917a9] hover:underline"
                      >
                        {application.interview_link}
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="font-medium text-[#595959]">—</span>
                    )}
                  </div>
                  <div className="grid grid-cols-[150px_1fr] gap-2 px-3.5 py-2.5">
                    <span className="text-[#595959]">Last reviewed by</span>
                    <span className="font-medium text-[#010318]">
                      {application.reviewer?.full_name ?? "Not reviewed yet"}
                    </span>
                  </div>
                </div>
              </AdminCard>
            </>
          )}

          {activeStep === "interview" && (
            <AdminCard className="p-5">
              <h2 className="text-[18px] font-bold text-[#010318]">
                Interview details
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                All required fields use Cairo local time (UTC+02:00).
              </p>

              <form onSubmit={handleScheduleInterview} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="interview-date"
                      className="block text-[13px] font-semibold text-[#010318]"
                    >
                      Interview date *
                    </label>
                    <input
                      id="interview-date"
                      type="date"
                      required
                      value={interviewDate}
                      onChange={(e) => setInterviewDate(e.target.value)}
                      className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                    />
                    <p className="mt-1 text-[11px] font-medium text-[#595959]">
                      Choose a date
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="interview-start"
                      className="block text-[13px] font-semibold text-[#010318]"
                    >
                      Start time *
                    </label>
                    <input
                      id="interview-start"
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                    />
                    <p className="mt-1 text-[11px] font-medium text-[#595959]">
                      Cairo time (UTC+02:00)
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="interview-end"
                      className="block text-[13px] font-semibold text-[#010318]"
                    >
                      End time *
                    </label>
                    <input
                      id="interview-end"
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                    />
                    <p className="mt-1 text-[11px] font-medium text-[#595959]">
                      Cairo time (UTC+02:00)
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="interview-format"
                      className="block text-[13px] font-semibold text-[#010318]"
                    >
                      Interview format *
                    </label>
                    <select
                      id="interview-format"
                      value={interviewFormat}
                      onChange={(e) =>
                        setInterviewFormat(e.target.value as InterviewFormat)
                      }
                      className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                    >
                      <option value="offline">Offline</option>
                      <option value="online">Online</option>
                    </select>
                    <p className="mt-1 text-[11px] font-medium text-[#595959]">
                      {interviewFormat === "offline"
                        ? "In-person interview"
                        : "Video interview"}
                    </p>
                  </div>
                </div>

                {interviewFormat === "offline" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="interview-venue"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Venue address *
                      </label>
                      <input
                        id="interview-venue"
                        type="text"
                        required
                        value={venueAddress}
                        onChange={(e) => setVenueAddress(e.target.value)}
                        placeholder="Engineering Building, Room B204"
                        className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                      />
                      <p className="mt-1 text-[11px] font-medium text-[#595959]">
                        Include the full address and room.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="interview-maps"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Maps link
                      </label>
                      <input
                        id="interview-maps"
                        type="url"
                        value={mapsLink}
                        onChange={(e) => setMapsLink(e.target.value)}
                        placeholder="Paste a Maps link"
                        className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                      />
                      <p className="mt-1 text-[11px] font-medium text-[#595959]">
                        Use a Google Maps pin for the venue.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="interview-platform"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Meeting platform *
                      </label>
                      <select
                        id="interview-platform"
                        value={meetingPlatform}
                        onChange={(e) => setMeetingPlatform(e.target.value)}
                        className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                      >
                        <option value="Google Meet">Google Meet</option>
                        <option value="Zoom">Zoom</option>
                        <option value="Microsoft Teams">Microsoft Teams</option>
                      </select>
                      <p className="mt-1 text-[11px] font-medium text-[#595959]">
                        Choose Google Meet, Zoom, or Teams.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="interview-link"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Scheduled meeting link *
                      </label>
                      <input
                        id="interview-link"
                        type="url"
                        required
                        value={meetingLink}
                        onChange={(e) => setMeetingLink(e.target.value)}
                        placeholder="https://meet.google.com/..."
                        className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20"
                      />
                      <p className="mt-1 text-[11px] font-medium text-[#595959]">
                        Use the link for the scheduled time.
                      </p>
                    </div>
                  </div>
                )}

                <div className="rounded-[8px] bg-[#e7e9fe]/75 px-4 py-3">
                  <p className="text-[13px] font-semibold text-[#0917a9]">
                    {interviewFormat === "offline"
                      ? `Send the address and Maps link to ${firstName}`
                      : `Send the meeting link to ${firstName}`}
                  </p>
                  <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                    {interviewFormat === "offline"
                      ? `Add the full venue address before scheduling. ${firstName} will receive the details in their in-app inbox.`
                      : `Add the scheduled ${meetingPlatform} link before scheduling. ${firstName} will receive it in their in-app inbox.`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <AdminButton
                    variant="secondary"
                    onClick={() => setActiveStep("review")}
                  >
                    Cancel
                  </AdminButton>
                  <AdminButton
                    type="submit"
                    variant="primary"
                    disabled={!isInterviewFormValid || isSavingInterview}
                  >
                    {isSavingInterview ? "Scheduling..." : "Schedule interview"}
                  </AdminButton>
                </div>
              </form>
            </AdminCard>
          )}

          {activeStep === "decision" && (
            <AdminCard className="p-5">
              <h2 className="text-[18px] font-bold text-[#010318]">
                Choose an outcome
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                The selected action updates {appCode} and automatically notifies{" "}
                {firstName} in the app.
              </p>

              {/* Current outcome banner when already decided */}
              {application.status === "active_member" && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#86efac] bg-[#e9f9ef] px-4 py-3 text-[#0f592a]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="text-[13px]">
                      <p className="font-semibold">
                        Accepted as Active Member
                      </p>
                      <p className="mt-0.5 font-medium opacity-90">
                        {fullName} is now a Branch Member in the {committeeName}{" "}
                        committee.
                      </p>
                    </div>
                  </div>
                  <AdminLinkButton href="/admin/team" variant="secondary">
                    View member directory
                  </AdminLinkButton>
                </div>
              )}

              {application.status === "rejected" && (
                <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[#fca5a5] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#991b1b]">
                  <XCircle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">Application rejected</p>
                    <p className="mt-0.5 font-medium opacity-90">
                      This application was closed without changing {firstName}
                      &apos;s role.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3">
                {/* Mark interview completed (if still pending_interview) */}
                {application.status === "pending_interview" && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-4">
                    <div className="max-w-lg">
                      <p className="text-[15px] font-semibold text-[#010318]">
                        Mark interview completed
                      </p>
                      <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                        Moves {appCode} to Interviewed so other HR staff know
                        the interview has finished before recording a final
                        outcome.
                      </p>
                    </div>
                    <AdminButton
                      variant="secondary"
                      disabled={isMarkingInterviewed}
                      onClick={handleMarkInterviewed}
                    >
                      {isMarkingInterviewed
                        ? "Updating..."
                        : "Mark as Interviewed"}
                    </AdminButton>
                  </div>
                )}

                {/* Accept as Active Member */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[#e2e8f0] bg-white p-4">
                  <div className="max-w-lg">
                    <p className="text-[15px] font-semibold text-[#010318]">
                      Accept as Active Member
                    </p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                      Creates or updates {firstName}&apos;s branch member record
                      and changes their role from Registered User to Branch
                      Member. This gives them access to the Member Hub.
                    </p>
                  </div>
                  <AdminButton
                    variant="primary"
                    disabled={application.status === "active_member"}
                    onClick={() => setConfirmDecision("active_member")}
                  >
                    Accept as Active Member
                  </AdminButton>
                </div>

                {/* Reject application */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[#e2e8f0] bg-white p-4">
                  <div className="max-w-lg">
                    <p className="text-[15px] font-semibold text-[#010318]">
                      Reject application
                    </p>
                    <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                      Closes the application without creating a member record or
                      changing {firstName}&apos;s account role.
                    </p>
                  </div>
                  <AdminButton
                    variant="danger"
                    disabled={application.status === "rejected"}
                    onClick={() => setConfirmDecision("rejected")}
                  >
                    Reject application
                  </AdminButton>
                </div>
              </div>
            </AdminCard>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-4">
          {/* Applicant metadata card (shown across all 3 steps) */}
          <AdminCard className="p-4">
            <h2 className="text-[18px] font-bold text-[#010318]">{fullName}</h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              {committeeName} committee application
            </p>

            <div className="mt-3 divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
              <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2">
                <span className="text-[#595959]">Application ID</span>
                <span className="font-semibold text-[#010318]">{appCode}</span>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2">
                <span className="text-[#595959]">Submitted</span>
                <span className="font-medium text-[#010318]">
                  {formatAdminDate(application.created_at)}
                </span>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2">
                <span className="text-[#595959]">Account role</span>
                <span className="font-medium text-[#010318]">
                  {application.status === "active_member"
                    ? "Branch Member"
                    : "Registered User"}
                </span>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2 px-3 py-2">
                <span className="text-[#595959]">Phone number</span>
                <span className="font-medium text-[#010318]">
                  {application.applicant?.phone ?? "—"}
                </span>
              </div>
            </div>
          </AdminCard>

          {/* Step-specific right side card */}
          {activeStep === "review" && (
            <AdminCard className="flex flex-col gap-3 p-4">
              <div>
                <h2 className="text-[16px] font-bold text-[#010318]">
                  Next step
                </h2>
                <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                  Schedule an interview when the candidate is ready to advance.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <AdminButton
                  variant="primary"
                  className="w-full"
                  onClick={() => setActiveStep("interview")}
                >
                  Schedule interview
                </AdminButton>
                <AdminButton
                  variant="secondary"
                  className="w-full"
                  onClick={() => setActiveStep("decision")}
                >
                  Review decision options
                </AdminButton>
              </div>

              <div className="rounded-[8px] bg-[#e7e9fe]/75 px-3.5 py-3">
                <p className="text-[13px] font-semibold text-[#0917a9]">
                  Automatic updates
                </p>
                <p className="mt-0.5 text-[12px] font-medium leading-relaxed text-[#595959]">
                  {firstName} receives an in-app notification when an interview
                  is scheduled or their application status changes.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="mt-1 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-[12px] font-medium text-[#991b1b] transition-colors hover:bg-[#fef2f2]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete application
              </button>
            </AdminCard>
          )}

          {activeStep === "interview" && (
            <AdminCard className="p-4">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Applicant notification
              </h2>
              <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                Sent in-app after scheduling
              </p>

              <div className="mt-3 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3.5 text-[12px]">
                <p className="font-semibold text-[#595959]">
                  IEEE SVU SB · In-app inbox
                </p>
                <p className="mt-1.5 text-[14px] font-bold text-[#010318]">
                  Interview scheduled
                </p>
                <p className="mt-1 font-medium leading-relaxed text-[#010318]">
                  Your {interviewFormat === "offline" ? "in-person" : "online"}{" "}
                  {committeeName} interview is on{" "}
                  {formatCairoPreview(interviewDate, startTime)}.
                </p>
                <p className="mt-2 font-semibold text-[#010318]">
                  {interviewFormat === "offline"
                    ? venueAddress.trim() || "Venue address will appear here."
                    : meetingPlatform}
                </p>
                <p className="mt-0.5 break-all font-medium text-[#595959]">
                  {interviewFormat === "offline"
                    ? mapsLink.trim() || "Maps link will appear here."
                    : meetingLink.trim() || "Meeting link will appear here."}
                </p>
              </div>
            </AdminCard>
          )}

          {activeStep === "decision" && (
            <AdminCard className="p-4">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Interview recap
              </h2>

              <div className="mt-3 space-y-3 text-[13px]">
                <div>
                  <p className="font-semibold text-[#010318]">
                    {isInterviewComplete
                      ? "Interview completed"
                      : hasInterviewScheduled
                        ? "Interview scheduled"
                        : "No interview scheduled yet"}
                  </p>
                  <p className="mt-0.5 font-medium text-[#595959]">
                    {formatStoredInterview(application.interview_at)}
                  </p>
                </div>

                <div>
                  <p className="font-semibold text-[#010318]">
                    Location / details
                  </p>
                  <p className="mt-0.5 font-medium text-[#595959]">
                    {application.interview_note || "Not recorded"}
                  </p>
                  {application.interview_link &&
                    /^https?:\/\//i.test(application.interview_link) && (
                      <a
                        href={application.interview_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 break-all text-[12px] font-medium text-[#0917a9] hover:underline"
                      >
                        Open link
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                </div>

                <AdminButton
                  variant="secondary"
                  className="w-full"
                  onClick={() => setActiveStep("interview")}
                >
                  {hasInterviewScheduled
                    ? "Edit interview details"
                    : "Schedule interview"}
                </AdminButton>
              </div>
            </AdminCard>
          )}
        </div>
      </div>

      {/* CV Preview Modal (matches Figma 13:6333) */}
      <AdminModal
        open={cvModalOpen}
        onClose={() => setCvModalOpen(false)}
        title="CV preview"
        description={
          cvFileName
            ? `${cvFileName} · Private attachment`
            : "Private attachment"
        }
        maxWidthClass="max-w-2xl"
        footer={
          <>
            {cvSignedUrl && (
              <a
                href={cvSignedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] bg-[#0917a9] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#07128a]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open / Download CV
              </a>
            )}
            <AdminButton
              variant="secondary"
              onClick={() => setCvModalOpen(false)}
            >
              Close
            </AdminButton>
          </>
        }
      >
        {cvLoading ? (
          <div className="flex h-64 items-center justify-center rounded-[10px] bg-[#e7e9fe]/60 text-[13px] font-medium text-[#0917a9]">
            Generating secure preview link...
          </div>
        ) : cvSignedUrl && isPdfCv ? (
          <iframe
            src={cvSignedUrl}
            title={`CV preview for ${fullName}`}
            className="h-[460px] w-full rounded-[8px] border border-[#e2e8f0]"
          />
        ) : (
          <div className="flex h-64 flex-col items-center justify-center rounded-[10px] bg-[#e7e9fe]/60 px-6 text-center">
            <span className="rounded-[5px] bg-white px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#0917a9] shadow-xs">
              {cvFileName ? cvFileName.split(".").pop()?.toUpperCase() : "PDF"}
            </span>
            <p className="mt-3 text-[15px] font-bold text-[#010318]">
              {cvSignedUrl ? "Inline preview unavailable" : "Preview unavailable"}
            </p>
            <p className="mt-1 max-w-sm text-[13px] font-medium text-[#595959]">
              {cvError ??
                "Use the Open / Download CV button below to view this document directly."}
            </p>
          </div>
        )}
      </AdminModal>

      {/* Decision Confirmation Modal */}
      <AdminConfirmDialog
        open={Boolean(confirmDecision)}
        onClose={() => setConfirmDecision(null)}
        onConfirm={handleConfirmDecision}
        title={
          confirmDecision === "active_member"
            ? `Accept ${firstName} as Active Member?`
            : `Reject ${firstName}'s application?`
        }
        description={
          confirmDecision === "active_member"
            ? `This creates or updates ${fullName}'s member record in ${committeeName}, upgrades their account role to Branch Member, and sends an in-app welcome notification.`
            : `This marks ${appCode} as Rejected and notifies ${firstName} without granting Branch Member access.`
        }
        confirmLabel={
          confirmDecision === "active_member"
            ? "Accept as Active Member"
            : "Reject application"
        }
        variant={confirmDecision === "rejected" ? "danger" : "primary"}
        isLoading={isSavingDecision}
      />

      {/* Delete Confirmation Modal */}
      <AdminConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete application"
        description={`Permanently delete ${fullName}'s application (${appCode})? This cannot be undone.`}
        confirmLabel="Delete application"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
}
