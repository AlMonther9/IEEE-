"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  EGYPT_PHONE_ERROR_MESSAGE,
  isValidEgyptPhone,
  normalizeEgyptPhone,
  sanitizeEgyptPhoneAfterCountryCode,
} from "@/lib/validation/phone";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Clock3,
  Code2,
  Eye,
  Film,
  Layout,
  Link2,
  Mail,
  Mic,
  Palette,
  PenTool,
  Server,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";
import { getCommitteeIcon } from "@/lib/committee-icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SelectDropdown } from "@/components/ui/select";
import { submitMembershipApplication } from "@/services/membership.service";
import {
  updateMyProfile,
  type ProfileWithCommittee,
} from "@/services/profiles.service";
import { useToast } from "@/hooks/useToast";
import type {
  ApplicationStatus,
  AppRole,
  Committee,
} from "@/types/database.types";

export interface ActiveApplicationSummary {
  id: string;
  committeeName: string;
  status: ApplicationStatus;
  createdAt: string;
  interviewAt: string | null;
}

function formatRoleDisplay(role: AppRole | null | undefined): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "admin":
      return "Admin";
    case "hr":
      return "HR Staff";
    case "member":
      return "Branch Member";
    default:
      return "Member";
  }
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

type StepId = "details" | "media-track" | "dp-track" | "experience" | "submitted";

const EGYPT_GOVERNORATES = [
  "Qena",
  "Cairo",
  "Giza",
  "Alexandria",
  "Luxor",
  "Aswan",
  "Sohag",
  "Assiut",
  "Red Sea",
  "Minya",
  "Beni Suef",
  "Fayoum",
  "Dakahlia",
  "Sharqia",
  "Gharbia",
  "Monufia",
  "Qalyubia",
  "Beheira",
  "Kafr El Sheikh",
  "Damietta",
  "Port Said",
  "Ismailia",
  "Suez",
  "Matrouh",
  "New Valley",
  "North Sinai",
  "South Sinai",
].map((g) => ({ value: g, label: g }));

const ACADEMIC_LEVELS = [
  { value: "Prep Year", label: "Preparatory Year" },
  { value: "1st Year", label: "1st Year" },
  { value: "2nd Year", label: "2nd Year" },
  { value: "3rd Year", label: "3rd Year" },
  { value: "4th Year", label: "4th Year" },
  { value: "5th Year", label: "5th Year / Senior" },
  { value: "Graduate", label: "Graduate" },
];

const MEDIA_TRACKS: Array<{
  id: string;
  label: string;
  description: string;
  Icon: LucideIcon;
}> = [
  {
    id: "Video Editing",
    label: "Video Editing",
    description: "Edit and assemble videos.",
    Icon: Film,
  },
  {
    id: "Photography",
    label: "Photography",
    description: "Capture events and team moments.",
    Icon: Camera,
  },
  {
    id: "Graphic Design",
    label: "Graphic Design",
    description: "Create visuals for IEEE communications.",
    Icon: Palette,
  },
  {
    id: "Content Creation / Copywriting",
    label: "Content Creation / Copywriting",
    description: "Write stories, captions, and campaign copy.",
    Icon: PenTool,
  },
  {
    id: "Moderator",
    label: "Moderator",
    description: "Host sessions and guide discussions.",
    Icon: Mic,
  },
];

const DP_TRACKS: Array<{
  id: string;
  label: string;
  description: string;
  Icon: LucideIcon;
}> = [
  {
    id: "UI/UX Design",
    label: "UI/UX Design",
    description: "Research, design, and prototype digital experiences.",
    Icon: Layout,
  },
  {
    id: "Front-End Development",
    label: "Front-End Development",
    description: "Build the user-facing parts of websites and apps.",
    Icon: Code2,
  },
  {
    id: "Back-End Development",
    label: "Back-End Development",
    description: "Develop the APIs, services, and data behind products.",
    Icon: Server,
  },
];

const EXPERIENCE_LEVELS = [
  {
    value: "Beginner",
    label: "Beginner",
    description: "No prior experience.",
  },
  {
    value: "Basic",
    label: "Basic",
    description: "I know the fundamentals.",
  },
  {
    value: "Intermediate",
    label: "Intermediate",
    description: "I've practiced and applied what I've learned.",
  },
  {
    value: "Advanced",
    label: "Advanced",
    description: "I have solid experience or previous projects.",
  },
];

const REFERRAL_SOURCES = [
  "Social Media",
  "Friends / IEEE Members",
  "University Event",
  "Previous IEEE Activities",
  "Other",
];

function getCommitteeTrackBranch(
  committee: Committee | null
): "media" | "dp" | null {
  if (!committee) return null;
  const key = `${committee.name} ${committee.full_name ?? ""}`.toLowerCase();
  if (/\b(sm|media|social\s*media)\b/.test(key)) return "media";
  if (/\b(web|dp|digital\s*products?)\b/.test(key)) return "dp";
  return null;
}

function PcbDataBus({
  step,
  branch,
}: {
  step: StepId;
  branch: "media" | "dp" | null;
}) {
  const isMediaActive = step === "media-track";
  const isDpActive = step === "dp-track";
  const isExpActive = step === "experience";
  const isComplete = step === "submitted";

  const leftEnergized = true;
  const upperEnergized =
    isMediaActive ||
    ((isExpActive || isComplete) && branch === "media") ||
    (isComplete && branch === null);
  const lowerEnergized =
    isDpActive ||
    ((isExpActive || isComplete) && branch === "dp") ||
    (isComplete && branch === null);
  const rightEnergized = isExpActive || isComplete;

  return (
    <div className="w-full max-w-[752px] overflow-hidden rounded-[16px] border border-[#405e91] bg-[#0b1732] px-4 py-3.5 shadow-[0_14px_34px_rgba(2,4,10,0.45)] sm:px-6 sm:py-4">
      <div className="flex items-center justify-between text-[10px] font-bold tracking-[1.15px] uppercase">
        <span className="text-[#cbd9f4]">Application Data Bus</span>
        <span
          className={
            isComplete ? "text-[#fdc700]" : "text-[#b7d6ff]"
          }
        >
          {isComplete ? "Transmission Complete" : "Data Flow →"}
        </span>
      </div>

      {/* Orthogonal PCB Trace SVG */}
      <div className="mt-2 w-full">
        <svg
          viewBox="0 0 700 100"
          className="h-[88px] w-full sm:h-[98px]"
          fill="none"
          aria-hidden="true"
        >
          {/* Base dim copper traces */}
          <path
            d="M 54 50 L 185 50 L 218 24 L 482 24 L 515 50 L 646 50"
            stroke="#243a68"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 54 50 L 185 50 L 218 76 L 482 76 L 515 50 L 646 50"
            stroke="#243a68"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 54 50 L 646 50"
            stroke="#1b2d54"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />

          {/* Energized input stem */}
          {leftEnergized && (
            <path
              d="M 54 50 L 185 50"
              stroke="#3b82f6"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {/* Energized upper Media lane */}
          {upperEnergized && (
            <path
              d={
                rightEnergized
                  ? "M 185 50 L 218 24 L 482 24 L 515 50 L 646 50"
                  : "M 185 50 L 218 24 L 350 24"
              }
              stroke="#3b82f6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Energized lower DP lane */}
          {lowerEnergized && (
            <path
              d={
                rightEnergized
                  ? "M 185 50 L 218 76 L 482 76 L 515 50 L 646 50"
                  : "M 185 50 L 218 76 L 350 76"
              }
              stroke="#3b82f6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Direct center energized lane when committee skips Media/DP track */}
          {rightEnergized && branch === null && (
            <path
              d="M 185 50 L 646 50"
              stroke="#3b82f6"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {/* Plated Milestone 1: Your details */}
          <rect
            x="40"
            y="38"
            width="28"
            height="24"
            rx="6"
            fill={step === "details" ? "#fdc700" : "#152852"}
            stroke={step === "details" ? "#fde047" : "#3b82f6"}
            strokeWidth="2"
          />
          <circle
            cx="54"
            cy="50"
            r="3.5"
            fill={step === "details" ? "#0b1732" : "#93c5fd"}
          />

          {/* Plated Milestone 2a: Media track */}
          <rect
            x="336"
            y="12"
            width="28"
            height="24"
            rx="6"
            fill={isMediaActive ? "#fdc700" : upperEnergized ? "#152852" : "#0e1d3f"}
            stroke={isMediaActive ? "#fde047" : upperEnergized ? "#3b82f6" : "#38507e"}
            strokeWidth="2"
          />
          <circle
            cx="350"
            cy="24"
            r="3.5"
            fill={isMediaActive ? "#0b1732" : upperEnergized ? "#93c5fd" : "#64748b"}
          />

          {/* Plated Milestone 2b: DP track */}
          <rect
            x="336"
            y="64"
            width="28"
            height="24"
            rx="6"
            fill={isDpActive ? "#fdc700" : lowerEnergized ? "#152852" : "#0e1d3f"}
            stroke={isDpActive ? "#fde047" : lowerEnergized ? "#3b82f6" : "#38507e"}
            strokeWidth="2"
          />
          <circle
            cx="350"
            cy="76"
            r="3.5"
            fill={isDpActive ? "#0b1732" : lowerEnergized ? "#93c5fd" : "#64748b"}
          />

          {/* Plated Milestone 3: Experience */}
          <rect
            x="632"
            y="38"
            width="28"
            height="24"
            rx="6"
            fill={isExpActive || isComplete ? "#fdc700" : "#0e1d3f"}
            stroke={isExpActive || isComplete ? "#fde047" : "#38507e"}
            strokeWidth="2"
          />
          <circle
            cx="646"
            cy="50"
            r="3.5"
            fill={isExpActive || isComplete ? "#0b1732" : "#64748b"}
          />
        </svg>
      </div>

      {/* Labels */}
      <div className="mt-1 flex items-center justify-between text-[11px] font-semibold sm:text-xs">
        <span
          className={
            step === "details" ? "text-[#fdc700]" : "text-[#bfcde6]"
          }
        >
          Your details
        </span>
        <div className="flex items-center gap-4">
          <span
            className={
              isMediaActive ? "text-[#fdc700]" : "text-[#bfcde6]/80"
            }
          >
            Media track
          </span>
          <span className="text-white/25" aria-hidden="true">
            /
          </span>
          <span
            className={
              isDpActive ? "text-[#fdc700]" : "text-[#bfcde6]/80"
            }
          >
            DP track
          </span>
        </div>
        <span
          className={
            isExpActive || isComplete ? "text-[#fdc700]" : "text-[#bfcde6]"
          }
        >
          Experience
        </span>
      </div>
    </div>
  );
}

export function TeamRegistrationForm({
  committees,
  initialCommitteeId,
  isAuthenticated,
  isMember,
  isStaff = false,
  userRole = null,
  activeApplication = null,
  userEmail,
  initialProfile,
}: {
  committees: Committee[];
  initialCommitteeId: string;
  isAuthenticated: boolean;
  isMember: boolean;
  isStaff?: boolean;
  userRole?: AppRole | null;
  activeApplication?: ActiveApplicationSummary | null;
  userEmail: string;
  initialProfile: ProfileWithCommittee | null;
}) {
  const { toast } = useToast();
  const reducedMotion = Boolean(useReducedMotion());

  const [step, setStep] = useState<StepId>("details");
  const [previewingForm, setPreviewingForm] = useState(false);

  const showMemberGate = isMember && !previewingForm;
  const showOpenApplicationGate =
    !isMember && Boolean(activeApplication) && step !== "submitted";
  const showFormWorkspace = !showMemberGate && !showOpenApplicationGate;

  // Step 1: Details
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? "");
  const [email, setEmail] = useState(initialProfile?.email || userEmail);
  const [phone, setPhone] = useState(
    (initialProfile?.phone ?? "").replace(/^\+20\s*/, "")
  );
  const [whatsapp, setWhatsapp] = useState(
    (initialProfile?.phone ?? "").replace(/^\+20\s*/, "")
  );
  const [governorate, setGovernorate] = useState("Qena");
  const [university, setUniversity] = useState(
    initialProfile?.university ?? "South Valley University"
  );
  const [faculty, setFaculty] = useState(initialProfile?.faculty ?? "");
  const [academicLevel, setAcademicLevel] = useState("");
  const [academicDepartment, setAcademicDepartment] = useState("");
  const [committeeId, setCommitteeId] = useState(() => {
    if (
      initialCommitteeId &&
      committees.some((c) => c.id === initialCommitteeId && c.accepting_members)
    ) {
      return initialCommitteeId;
    }
    return "";
  });

  // Step 2: Sub-track (Media or DP)
  const [selectedTrack, setSelectedTrack] = useState("");

  // Step 3: Experience
  const [experienceLevel, setExperienceLevel] = useState("");
  const [priorActivities, setPriorActivities] = useState<"Yes" | "No" | "">("");
  const [referralSource, setReferralSource] = useState("");
  const [motivation, setMotivation] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");

  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCommittee = useMemo(
    () => committees.find((c) => c.id === committeeId) ?? null,
    [committees, committeeId]
  );

  const trackBranch = useMemo(
    () => getCommitteeTrackBranch(selectedCommittee),
    [selectedCommittee]
  );

  const inputClass =
    "h-[46px] w-full rounded-[14px] border border-[#556586] bg-[#1a2540] px-3.5 text-[13px] text-white placeholder:text-[#bcc9e2]/70 transition-colors focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/35";

  const handleDetailsContinue = () => {
    setStepError(null);
    if (!fullName.trim()) {
      setStepError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStepError("Please enter a valid email address.");
      return;
    }
    if (!isValidEgyptPhone(phone)) {
      setStepError(EGYPT_PHONE_ERROR_MESSAGE);
      return;
    }
    if (!isValidEgyptPhone(whatsapp)) {
      setStepError("Please enter a valid Egyptian WhatsApp number (010, 011, 012, or 015).");
      return;
    }
    if (!governorate) {
      setStepError("Please select your governorate.");
      return;
    }
    if (!university.trim() || !faculty.trim() || !academicLevel || !academicDepartment.trim()) {
      setStepError("Please complete all required academic information fields.");
      return;
    }
    if (!selectedCommittee) {
      setStepError("Please choose the committee you would like to join.");
      return;
    }

    if (trackBranch === "media") {
      setStep("media-track");
    } else if (trackBranch === "dp") {
      setStep("dp-track");
    } else {
      setSelectedTrack("");
      setStep("experience");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTrackContinue = () => {
    setStepError(null);
    if (!selectedTrack) {
      setStepError("Please select a track before continuing.");
      return;
    }
    setStep("experience");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevious = () => {
    setStepError(null);
    if (step === "media-track" || step === "dp-track") {
      setStep("details");
    } else if (step === "experience") {
      if (trackBranch === "media") setStep("media-track");
      else if (trackBranch === "dp") setStep("dp-track");
      else setStep("details");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setStepError(null);

    if (!isAuthenticated) {
      setStepError("Please sign in to submit your team application.");
      return;
    }
    if (isMember) {
      setStepError("You are already an active IEEE SVU SB branch member.");
      return;
    }
    if (!selectedCommittee) {
      setStepError("Please select a committee first.");
      setStep("details");
      return;
    }
    if (!experienceLevel) {
      setStepError("Please select your current experience level.");
      return;
    }
    if (!priorActivities) {
      setStepError("Please indicate whether you have prior student activity experience.");
      return;
    }
    if (!referralSource) {
      setStepError("Please let us know how you heard about IEEE SVU SB.");
      return;
    }
    if (!motivation.trim()) {
      setStepError("Please tell us why you want to join IEEE SVU SB.");
      return;
    }
    if (!linkedinUrl.trim()) {
      setStepError('Please enter your LinkedIn URL (or type "NONE").');
      return;
    }
    if (!portfolioUrl.trim()) {
      setStepError('Please enter your Portfolio URL (or type "NONE").');
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedPhone = normalizeEgyptPhone(phone);
      const normalizedWhatsapp = normalizeEgyptPhone(whatsapp);

      // Keep user's profile synced with latest contact & academic details
      await updateMyProfile({
        full_name: fullName.trim(),
        phone: normalizedPhone,
        university: university.trim(),
        faculty: faculty.trim(),
      });

      const res = await submitMembershipApplication({
        committee_id: selectedCommittee.id,
        cv_url: initialProfile?.cv_url ?? null,
        application_data: {
          full_name: fullName.trim(),
          email: email.trim(),
          phone: normalizedPhone,
          whatsapp: normalizedWhatsapp,
          governorate,
          university: university.trim(),
          faculty: faculty.trim(),
          academic_level: academicLevel,
          academic_department: academicDepartment.trim(),
          committee_name: selectedCommittee.name,
          sub_track: selectedTrack || null,
          experience_level: experienceLevel,
          prior_activities: priorActivities,
          referral_source: referralSource,
          motivation: motivation.trim(),
          linkedin_url: linkedinUrl.trim(),
          portfolio_url: portfolioUrl.trim(),
          additional_notes: additionalNotes.trim() || null,
        },
      });

      if (res.error) {
        setStepError(res.error.message);
        return;
      }

      setStep("submitted");
      toast({
        variant: "success",
        title: "Application submitted",
        description: `Your application for ${selectedCommittee.name} has been received.`,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative -mt-24 min-h-screen overflow-x-clip bg-[#02040a] bg-[linear-gradient(180deg,#030b22_0%,#02040a_100%)] px-4 pb-16 pt-32 text-white sm:px-8 sm:pt-36">
      {/* Ambient glows & PCB corner etches */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-0 top-0 h-[860px] w-full bg-[radial-gradient(ellipse_75%_50%_at_50%_0%,rgba(28,78,216,0.22)_0%,transparent_72%)]" />
        <div className="absolute bottom-24 right-0 h-[540px] w-[540px] rounded-full bg-primary-yellow/10 blur-[110px]" />
        <Image
          src="/Frame.svg"
          alt=""
          width={173}
          height={173}
          className="absolute left-10 top-28 hidden opacity-70 lg:block"
        />
        <Image
          src="/Frame%20(1).svg"
          alt=""
          width={162}
          height={162}
          className="absolute bottom-24 right-10 hidden opacity-75 lg:block"
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[830px] flex-col items-center gap-5">
        {/* Masthead */}
        <header className="flex flex-col items-center text-center">
          <Image
            src="/logo.svg"
            alt="IEEE SVU SB"
            width={65}
            height={50}
            className="mb-2 h-12 w-auto"
          />
          <p className="text-[11px] font-bold tracking-[2px] text-[#fdc700] uppercase">
            IEEE SVU SB &nbsp;/&nbsp; RECRUITMENT
          </p>
          <h1 className="mt-1 text-3xl font-bold leading-tight text-white sm:text-4xl">
            Team Registration
          </h1>
        </header>

        {/* Live PCB Data Bus (shown only when viewing the registration form) */}
        {showFormWorkspace && <PcbDataBus step={step} branch={trackBranch} />}

        {/* Gated View 1: Already an Active Member or Branch Staff */}
        {showMemberGate && (
          <div className="w-full overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04] p-6 shadow-[0_25px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-9">
            <div className="border-l-2 border-emerald-400/85 pl-4">
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-emerald-300 uppercase">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {isStaff
                  ? `Branch Staff · ${formatRoleDisplay(userRole)}`
                  : "Active Branch Member"}
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-snug text-white sm:text-3xl">
                You&apos;re already part of IEEE SVU SB
              </h2>
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
              {isStaff
                ? "Your account already has staff access on the IEEE SVU SB platform, so you don't need to apply again. You can review incoming recruitment applications in the Admin Dashboard or preview the public form below."
                : "Your membership is already active, so you don't need to submit another team registration. Manage your profile, upcoming events, and certificates anytime."}
            </p>

            {initialProfile?.committees?.name && (
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-white/10 py-3.5 text-xs text-white/70">
                <div>
                  <span className="text-white/45 uppercase tracking-wider">
                    Role
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {formatRoleDisplay(userRole)}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden h-7 w-px bg-white/12 sm:block"
                />
                <div>
                  <span className="text-white/45 uppercase tracking-wider">
                    Committee
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-white">
                    {initialProfile.committees.name}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {isStaff ? (
                <>
                  <Link
                    href="/admin/recruitment"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-yellow-cta px-5 py-2.5 text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/15 transition hover:brightness-105"
                  >
                    Manage Recruitment
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/profile?tab=membership"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
                  >
                    View My Profile
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/profile?tab=membership"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-yellow-cta px-5 py-2.5 text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/15 transition hover:brightness-105"
                  >
                    View My Membership
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/events"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
                  >
                    Explore Events
                  </Link>
                </>
              )}
            </div>

            {isStaff && (
              <div className="mt-6 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setPreviewingForm(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-blue-300 underline decoration-blue-400/50 underline-offset-4 transition hover:text-white"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview registration form (Staff mode)
                </button>
              </div>
            )}
          </div>
        )}

        {/* Gated View 2: Non-Member Already Has an Open Recruitment Application */}
        {showOpenApplicationGate && activeApplication && (
          <div className="w-full overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04] p-6 shadow-[0_25px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-9">
            <div className="border-l-2 border-primary-yellow/85 pl-4">
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-primary-yellow uppercase">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                Application In Progress
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-snug text-white sm:text-3xl">
                You&apos;ve already applied to join the team
              </h2>
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
              Our HR team already has your open application on file. You can
              only hold one active recruitment application at a time — track
              your interview schedule and updates directly from your profile.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-white/10 py-3.5 text-xs text-white/70">
              <div>
                <span className="text-white/45 uppercase tracking-wider">
                  Committee
                </span>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {activeApplication.committeeName}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="hidden h-7 w-px bg-white/12 sm:block"
              />
              <div>
                <span className="text-white/45 uppercase tracking-wider">
                  Current Status
                </span>
                <p className="mt-0.5 text-sm font-semibold text-primary-yellow">
                  {activeApplication.status === "interviewed"
                    ? "Interview Completed · Under Review"
                    : "Pending Interview"}
                </p>
              </div>
              {formatShortDate(activeApplication.createdAt) && (
                <>
                  <span
                    aria-hidden="true"
                    className="hidden h-7 w-px bg-white/12 sm:block"
                  />
                  <div>
                    <span className="text-white/45 uppercase tracking-wider">
                      Submitted
                    </span>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {formatShortDate(activeApplication.createdAt)}
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/profile?tab=membership"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-yellow-cta px-5 py-2.5 text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/15 transition hover:brightness-105"
              >
                Track Application Status
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/events"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
              >
                Explore Events
              </Link>
            </div>
          </div>
        )}

        {/* Auth / Staff Preview notices */}
        {showFormWorkspace && !isAuthenticated && step !== "submitted" && (
          <div className="flex w-full flex-col items-start justify-between gap-3 rounded-2xl border border-primary-yellow/35 bg-primary-yellow/10 px-5 py-4 text-sm sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-yellow-100">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-primary-yellow"
                aria-hidden="true"
              />
              <span>
                Sign in or create an account to submit your application and
                track your interview status.
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <Link
                href="/login?next=/join"
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                Sign In
              </Link>
              <Link
                href="/create-account"
                className="rounded-xl bg-[#fdc700] px-4 py-2 text-xs font-bold text-[#02040a] transition hover:brightness-105"
              >
                Create Account
              </Link>
            </div>
          </div>
        )}

        {showFormWorkspace && isStaff && previewingForm && (
          <div className="flex w-full flex-col items-start justify-between gap-3 rounded-2xl border border-primary-blue/45 bg-primary-blue/15 px-5 py-3.5 text-xs sm:flex-row sm:items-center sm:text-sm">
            <span className="text-blue-100">
              <strong>Staff Preview Mode:</strong> You can inspect all steps and
              committee tracks; submission is disabled for staff accounts.
            </span>
            <button
              type="button"
              onClick={() => setPreviewingForm(false)}
              className="shrink-0 cursor-pointer rounded-xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Exit Preview
            </button>
          </div>
        )}

        {/* Main Step Card */}
        {showFormWorkspace && (
        <div className="w-full overflow-hidden rounded-[16px] border border-white/10 bg-white/[0.05] shadow-[0_25px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl">
          <AnimatePresence mode="wait">
            {/* ── STEP 1: YOUR DETAILS ── */}
            {step === "details" && (
              <motion.div
                key="details"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }}
              >
                {/* Overview header */}
                <div className="px-6 pb-5 pt-7 sm:px-10">
                  <p className="text-[10px] font-bold tracking-[1.6px] text-[#b6bcfb] uppercase">
                    Start &nbsp;/&nbsp; Your Details
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-white sm:text-[29px]">
                    Let&apos;s Get to Know You
                  </h2>
                  <p className="mt-1 text-sm text-[#b7c5e0]">
                    Start with your contact and academic details.
                  </p>
                  <p className="mt-2 text-xs font-semibold text-[#f0b100]">
                    * Required fields
                  </p>
                </div>

                <div className="h-px w-full bg-white/10" />

                {/* 01 Personal Information */}
                <div className="space-y-4 px-6 py-6 sm:px-10">
                  <div className="flex items-center gap-2.5 font-bold">
                    <span className="text-[11px] text-[#f0b100]">01</span>
                    <h3 className="text-[17px] text-white">
                      Personal Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-full-name"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        Full Name <span className="text-[#f0b100]">*</span>
                      </label>
                      <div className="relative">
                        <User
                          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#94a8d0]"
                          aria-hidden="true"
                        />
                        <input
                          id="join-full-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Enter your full name"
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-email"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        Email Address <span className="text-[#f0b100]">*</span>
                      </label>
                      <div className="relative">
                        <Mail
                          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#94a8d0]"
                          aria-hidden="true"
                        />
                        <input
                          id="join-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-phone"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        Phone Number <span className="text-[#f0b100]">*</span>
                      </label>
                      <div className="flex h-[46px] items-center gap-2 rounded-[14px] border border-[#556586] bg-[#1a2540] px-3.5 focus-within:border-primary-blue focus-within:ring-2 focus-within:ring-primary-blue/35">
                        <span className="text-[13px] font-semibold text-[#d5def1]">
                          +20
                        </span>
                        <input
                          id="join-phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={11}
                          value={phone}
                          onChange={(e) =>
                            setPhone(
                              sanitizeEgyptPhoneAfterCountryCode(e.target.value)
                            )
                          }
                          placeholder="1012345678"
                          className="h-full w-full bg-transparent text-[13px] text-white placeholder:text-[#bcc9e2]/70 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-whatsapp"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        WhatsApp Number{" "}
                        <span className="text-[#f0b100]">*</span>
                      </label>
                      <div className="flex h-[46px] items-center gap-2 rounded-[14px] border border-[#556586] bg-[#1a2540] px-3.5 focus-within:border-primary-blue focus-within:ring-2 focus-within:ring-primary-blue/35">
                        <span className="text-[13px] font-semibold text-[#d5def1]">
                          +20
                        </span>
                        <input
                          id="join-whatsapp"
                          type="tel"
                          inputMode="numeric"
                          maxLength={11}
                          value={whatsapp}
                          onChange={(e) =>
                            setWhatsapp(
                              sanitizeEgyptPhoneAfterCountryCode(e.target.value)
                            )
                          }
                          placeholder="1012345678"
                          className="h-full w-full bg-transparent text-[13px] text-white placeholder:text-[#bcc9e2]/70 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="h-px w-full bg-white/10" />

                {/* 02 Academic Information */}
                <div className="space-y-4 px-6 py-6 sm:px-10">
                  <div className="flex items-center gap-2.5 font-bold">
                    <span className="text-[11px] text-[#f0b100]">02</span>
                    <h3 className="text-[17px] text-white">
                      Academic Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <span className="block text-[13px] font-semibold text-[#f2f2f2]">
                        Governorate <span className="text-[#f0b100]">*</span>
                      </span>
                      <SelectDropdown
                        tone="dark"
                        size="lg"
                        value={governorate}
                        onValueChange={setGovernorate}
                        options={EGYPT_GOVERNORATES}
                        placeholder="Select governorate"
                        ariaLabel="Governorate"
                        triggerClassName="h-[46px] rounded-[14px] border-[#556586] bg-[#1a2540] text-[13px]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-university"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        University <span className="text-[#f0b100]">*</span>
                      </label>
                      <input
                        id="join-university"
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="Enter your university"
                        className={inputClass}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-faculty"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        Faculty <span className="text-[#f0b100]">*</span>
                      </label>
                      <input
                        id="join-faculty"
                        type="text"
                        value={faculty}
                        onChange={(e) => setFaculty(e.target.value)}
                        placeholder="Enter your faculty"
                        className={inputClass}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[13px] font-semibold text-[#f2f2f2]">
                        Academic Level <span className="text-[#f0b100]">*</span>
                      </span>
                      <SelectDropdown
                        tone="dark"
                        size="lg"
                        value={academicLevel}
                        onValueChange={setAcademicLevel}
                        options={ACADEMIC_LEVELS}
                        placeholder="Select academic level"
                        ariaLabel="Academic Level"
                        triggerClassName="h-[46px] rounded-[14px] border-[#556586] bg-[#1a2540] text-[13px]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="join-department"
                        className="block text-[13px] font-semibold text-[#f2f2f2]"
                      >
                        Academic Department{" "}
                        <span className="text-[#f0b100]">*</span>
                      </label>
                      <input
                        id="join-department"
                        type="text"
                        value={academicDepartment}
                        onChange={(e) => setAcademicDepartment(e.target.value)}
                        placeholder="Enter your department"
                        className={inputClass}
                      />
                    </div>

                    <div className="flex items-end pb-2">
                      <p className="text-xs text-[#aab9d8]">
                        Use your current academic information.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-px w-full bg-white/10" />

                {/* 03 Committee Selection */}
                <div className="space-y-4 px-6 py-6 sm:px-10">
                  <div className="flex items-center gap-2.5 font-bold">
                    <span className="text-[11px] text-[#f0b100]">03</span>
                    <h3 className="text-[17px] text-white">
                      Committee Selection
                    </h3>
                  </div>

                  <p className="text-sm font-semibold text-[#f2f2f2]">
                    Which committee would you like to join?{" "}
                    <span className="text-[#f0b100]">*</span>
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {committees.map((committee) => {
                      const selected = committeeId === committee.id;
                      const closed = !committee.accepting_members;
                      const Icon = getCommitteeIcon(committee);
                      const label =
                        committee.full_name &&
                        committee.full_name.trim().toLowerCase() !==
                          committee.name.trim().toLowerCase()
                          ? `${committee.name} (${committee.full_name})`
                          : committee.name;

                      return (
                        <button
                          key={committee.id}
                          type="button"
                          disabled={closed}
                          onClick={() => {
                            setCommitteeId(committee.id);
                            setSelectedTrack("");
                          }}
                          className={`flex min-h-[58px] w-full items-center gap-3 rounded-[14px] border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                            closed
                              ? "cursor-not-allowed border-white/10 bg-[#121b31]/60 opacity-50"
                              : selected
                                ? "cursor-pointer border-[#fdc700] bg-[#1e2d52] shadow-[0_0_0_1px_rgba(253,199,0,0.35)]"
                                : "cursor-pointer border-[#556586] bg-[#1a2540] hover:border-primary-blue/80 hover:bg-[#1e2c4e]"
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#24365c] text-blue-300">
                            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-white">
                              {label}
                            </span>
                            {closed && (
                              <span className="block text-[11px] text-white/50">
                                Applications closed
                              </span>
                            )}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? "border-[#fdc700] bg-[#fdc700] text-[#02040a]"
                                : "border-[#6b7ea6]"
                            }`}
                          >
                            {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {stepError && (
                  <div
                    role="alert"
                    className="mx-6 mb-5 flex items-start gap-2.5 rounded-xl border border-red-400/45 bg-red-500/15 px-4 py-3 text-sm text-red-200 sm:mx-10"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepError}</span>
                  </div>
                )}

                <div className="h-px w-full bg-white/10" />

                <div className="flex items-center justify-end gap-3 px-6 py-5 sm:px-10">
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-[44px] w-[150px] items-center justify-center gap-2 rounded-[12px] border border-[#354363] bg-[#151e34] text-[13px] font-bold text-[#a8b5cc] opacity-60 sm:w-[173px]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={handleDetailsContinue}
                    className="inline-flex h-[44px] w-[150px] cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#fdc700] text-[13px] font-bold text-[#111525] transition hover:brightness-105 sm:w-[173px]"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2A & 2B: MEDIA TRACK / DP TRACK ── */}
            {(step === "media-track" || step === "dp-track") && (
              <motion.div
                key={step}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }}
              >
                <div className="px-6 pb-5 pt-7 sm:px-10">
                  <p className="text-[10px] font-bold tracking-[1.6px] text-[#b6bcfb] uppercase">
                    Committee Track &nbsp;/&nbsp;{" "}
                    {step === "media-track" ? "Media" : "DP"}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-white sm:text-[29px]">
                    {step === "media-track"
                      ? "Choose Your Media Track"
                      : "Choose Your DP Track"}
                  </h2>
                  <p className="mt-1 text-sm text-[#b7c5e0]">
                    {step === "media-track"
                      ? "Explore the different creative tracks within the Media Committee."
                      : "Choose the digital product discipline you are most interested in."}
                  </p>
                </div>

                <div className="h-px w-full bg-white/10" />

                <div className="space-y-4 px-6 py-6 sm:px-10">
                  <p className="text-sm font-semibold text-[#f2f2f2]">
                    Which track are you interested in?{" "}
                    <span className="text-[#f0b100]">*</span>
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(step === "media-track" ? MEDIA_TRACKS : DP_TRACKS).map(
                      ({ id, label, description, Icon }) => {
                        const selected = selectedTrack === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setSelectedTrack(id)}
                            className={`flex min-h-[72px] w-full cursor-pointer items-center gap-3 rounded-[14px] border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                              selected
                                ? "border-[#fdc700] bg-[#1e2d52] shadow-[0_0_0_1px_rgba(253,199,0,0.35)]"
                                : "border-[#556586] bg-[#1a2540] hover:border-primary-blue/80 hover:bg-[#1e2c4e]"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#24365c] text-blue-300">
                              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-semibold text-white">
                                {label}
                              </span>
                              <span className="mt-0.5 block text-[11px] leading-snug text-[#aab9d8]">
                                {description}
                              </span>
                            </span>
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#fdc700] bg-[#fdc700] text-[#02040a]"
                                  : "border-[#6b7ea6]"
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {stepError && (
                  <div
                    role="alert"
                    className="mx-6 mb-5 flex items-start gap-2.5 rounded-xl border border-red-400/45 bg-red-500/15 px-4 py-3 text-sm text-red-200 sm:mx-10"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepError}</span>
                  </div>
                )}

                <div className="h-px w-full bg-white/10" />

                <div className="flex items-center justify-end gap-3 px-6 py-5 sm:px-10">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="inline-flex h-[44px] w-[150px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-white/25 bg-white/[0.05] text-[13px] font-bold text-white transition hover:bg-white/10 sm:w-[173px]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={handleTrackContinue}
                    className="inline-flex h-[44px] w-[150px] cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#fdc700] text-[13px] font-bold text-[#111525] transition hover:brightness-105 sm:w-[173px]"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 3: EXPERIENCE ── */}
            {step === "experience" && (
              <motion.form
                key="experience"
                onSubmit={handleSubmit}
                noValidate
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }}
              >
                <div className="px-6 pb-5 pt-7 sm:px-10">
                  <p className="text-[10px] font-bold tracking-[1.6px] text-[#b6bcfb] uppercase">
                    Final Step &nbsp;/&nbsp; Experience
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-white sm:text-[29px]">
                    Tell Us More About You
                  </h2>
                  <p className="mt-1 text-sm text-[#b7c5e0]">
                    Help us understand your experience, interests, and what you
                    hope to bring to the team.
                  </p>
                  <p className="mt-2 text-xs text-[#aab9d8]">
                    Selected committee:{" "}
                    <span className="font-semibold text-[#fdc700]">
                      {selectedCommittee?.name}
                      {selectedTrack ? ` · ${selectedTrack}` : ""}
                    </span>
                  </p>
                </div>

                <div className="h-px w-full bg-white/10" />

                <div className="space-y-6 px-6 py-6 sm:px-10">
                  {/* Experience Level */}
                  <div className="space-y-2.5">
                    <p className="text-[13px] font-semibold text-[#f2f2f2]">
                      What is your current experience level in your chosen
                      track/committee? <span className="text-[#f0b100]">*</span>
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {EXPERIENCE_LEVELS.map((opt) => {
                        const selected = experienceLevel === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setExperienceLevel(opt.value)}
                            className={`flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-colors ${
                              selected
                                ? "border-[#fdc700] bg-[#1e2d52]"
                                : "border-[#556586] bg-[#1a2540] hover:border-primary-blue/80"
                            }`}
                          >
                            <div>
                              <span className="block text-[13px] font-semibold text-white">
                                {opt.label}
                              </span>
                              <span className="block text-[11px] text-[#aab9d8]">
                                {opt.description}
                              </span>
                            </div>
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#fdc700] bg-[#fdc700] text-[#02040a]"
                                  : "border-[#6b7ea6]"
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Prior Activities */}
                  <div className="space-y-2.5">
                    <p className="text-[13px] font-semibold text-[#f2f2f2]">
                      Have you participated in any student activities,
                      volunteering, or team projects before?{" "}
                      <span className="text-[#f0b100]">*</span>
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {(["Yes", "No"] as const).map((opt) => {
                        const selected = priorActivities === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setPriorActivities(opt)}
                            className={`flex h-12 items-center justify-between rounded-[14px] border px-4 text-[13px] font-semibold transition-colors ${
                              selected
                                ? "border-[#fdc700] bg-[#1e2d52] text-white"
                                : "border-[#556586] bg-[#1a2540] text-white/90 hover:border-primary-blue/80"
                            }`}
                          >
                            <span>{opt}</span>
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#fdc700] bg-[#fdc700] text-[#02040a]"
                                  : "border-[#6b7ea6]"
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Referral Source */}
                  <div className="space-y-2.5">
                    <p className="text-[13px] font-semibold text-[#f2f2f2]">
                      How did you hear about IEEE SVU SB?{" "}
                      <span className="text-[#f0b100]">*</span>
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {REFERRAL_SOURCES.map((source) => {
                        const selected = referralSource === source;
                        return (
                          <button
                            key={source}
                            type="button"
                            onClick={() => setReferralSource(source)}
                            className={`flex h-12 items-center justify-between rounded-[14px] border px-4 text-[13px] font-semibold transition-colors ${
                              selected
                                ? "border-[#fdc700] bg-[#1e2d52] text-white"
                                : "border-[#556586] bg-[#1a2540] text-white/90 hover:border-primary-blue/80"
                            }`}
                          >
                            <span>{source}</span>
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#fdc700] bg-[#fdc700] text-[#02040a]"
                                  : "border-[#6b7ea6]"
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Motivation */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-motivation"
                      className="block text-[13px] font-semibold text-[#f2f2f2]"
                    >
                      Why do you want to join IEEE SVU SB?{" "}
                      <span className="text-[#f0b100]">*</span>
                    </label>
                    <textarea
                      id="join-motivation"
                      rows={3}
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value)}
                      placeholder="Tell us what draws you to the team."
                      className="w-full rounded-[14px] border border-[#556586] bg-[#1a2540] px-4 py-3 text-[13px] text-white placeholder:text-[#bcc9e2]/70 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/35"
                    />
                  </div>

                  {/* LinkedIn URL */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-linkedin"
                      className="block text-[13px] font-semibold text-[#f2f2f2]"
                    >
                      LinkedIn Profile URL{" "}
                      <span className="text-[#f0b100]">*</span>
                    </label>
                    <div className="relative">
                      <Link2
                        className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#94a8d0]"
                        aria-hidden="true"
                      />
                      <input
                        id="join-linkedin"
                        type="text"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        placeholder="https://www.linkedin.com/in/... or NONE"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                    <p className="text-[11px] text-[#aab9d8]">
                      If you do not have a LinkedIn profile yet, type NONE.
                    </p>
                  </div>

                  {/* Portfolio URL */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-portfolio"
                      className="block text-[13px] font-semibold text-[#f2f2f2]"
                    >
                      Portfolio / Previous Work URL{" "}
                      <span className="text-[#f0b100]">*</span>
                    </label>
                    <div className="relative">
                      <Link2
                        className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#94a8d0]"
                        aria-hidden="true"
                      />
                      <input
                        id="join-portfolio"
                        type="text"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://... or NONE"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                    <p className="text-[11px] text-[#aab9d8]">
                      You can share your work through Behance, GitHub, Personal
                      Website, Google Drive or other relevant platforms. If you
                      do not have a portfolio yet, type NONE.
                    </p>
                  </div>

                  {/* Additional Notes */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="join-notes"
                      className="block text-[13px] font-semibold text-[#f2f2f2]"
                    >
                      Is there anything else you&apos;d like us to know about
                      you?
                    </label>
                    <textarea
                      id="join-notes"
                      rows={3}
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      placeholder="Share any other details you'd like us to know."
                      className="w-full rounded-[14px] border border-[#556586] bg-[#1a2540] px-4 py-3 text-[13px] text-white placeholder:text-[#bcc9e2]/70 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/35"
                    />
                  </div>
                </div>

                {stepError && (
                  <div
                    role="alert"
                    className="mx-6 mb-5 flex items-start gap-2.5 rounded-xl border border-red-400/45 bg-red-500/15 px-4 py-3 text-sm text-red-200 sm:mx-10"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{stepError}</span>
                  </div>
                )}

                <div className="h-px w-full bg-white/10" />

                <div className="flex items-center justify-end gap-3 px-6 py-5 sm:px-10">
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="inline-flex h-[44px] w-[150px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-white/25 bg-white/[0.05] text-[13px] font-bold text-white transition hover:bg-white/10 sm:w-[173px]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !isAuthenticated || isMember}
                    className="inline-flex h-[44px] w-[170px] cursor-pointer items-center justify-center gap-2 rounded-[12px] bg-[#fdc700] text-[13px] font-bold text-[#111525] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55 sm:w-[190px]"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Application"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.form>
            )}

            {/* ── STEP 4: APPLICATION SUBMITTED ── */}
            {step === "submitted" && (
              <motion.div
                key="submitted"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
                className="flex flex-col items-center px-6 py-14 text-center sm:px-10"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary-blue/60 bg-[#0b1732] text-[#fdc700] shadow-[0_0_24px_rgba(28,78,216,0.35)]">
                  <Check className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
                </div>

                <p className="mt-5 text-[11px] font-bold tracking-[2px] text-[#fdc700] uppercase">
                  Signal Received
                </p>
                <h2 className="mt-1.5 text-3xl font-bold text-white">
                  Application submitted
                </h2>
                <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#b7c5e0]">
                  Thank you for applying to join IEEE SVU SB. The team will use
                  the email you provided to contact you about next steps.
                </p>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/profile?tab=membership"
                    className="inline-flex items-center justify-center rounded-[12px] bg-[#fdc700] px-6 py-3 text-[13px] font-bold text-[#111525] transition hover:brightness-105"
                  >
                    Track Application
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center justify-center rounded-[12px] border border-white/25 bg-white/[0.06] px-6 py-3 text-[13px] font-bold text-white transition hover:bg-white/12"
                  >
                    Back to IEEE SVU SB
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}

        <p className="text-xs text-[#aab9d8]">
          IEEE SVU Student Branch &nbsp;/&nbsp; Team Recruitment
        </p>
      </div>
    </div>
  );
}

