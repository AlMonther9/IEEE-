"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  Settings,
  Trash2,
  Upload,
  UserCheck,
  Video,
} from "lucide-react";
import { signOut, type MyAccessContext } from "@/services/auth.service";
import {
  cancelMyEventRegistration,
  type MyEventRegistrationItem,
} from "@/services/events.service";
import type {
  MemberWithCommittee,
  MyApplicationItem,
} from "@/services/membership.service";
import {
  deleteMyNotification,
  markAllNotificationsRead,
  markNotificationRead,
  type UserNotification,
} from "@/services/notifications.service";
import {
  updateMyProfile,
  type ProfileWithCommittee,
} from "@/services/profiles.service";
import {
  getCertificateSignedUrl,
  getCvSignedUrl,
  uploadAvatar,
  uploadMyCv,
} from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import AvatarCropperModal from "@/components/ui/AvatarCropperModal";
import { notifyBellRefresh } from "@/components/layout/NotificationsBell";
import {
  EGYPT_PHONE_ERROR_MESSAGE,
  isValidEgyptPhone,
  normalizeEgyptPhone,
  sanitizeEgyptPhoneInput,
} from "@/lib/validation/phone";
import type { AppRole, Certificate } from "@/types/database.types";

export type ProfileTab =
  | "overview"
  | "events"
  | "membership"
  | "certificates"
  | "notifications"
  | "settings";

interface ProfileClientProps {
  initialTab: ProfileTab;
  userEmail: string;
  initialProfile: ProfileWithCommittee | null;
  access: MyAccessContext | null;
  initialRegistrations: MyEventRegistrationItem[];
  initialApplications: MyApplicationItem[];
  memberRecord: MemberWithCommittee | null;
  initialCertificates: Certificate[];
  initialNotifications: UserNotification[];
  eventTitleMap: Record<string, string>;
}

const FALLBACK_EVENT_COVER = "/event/EventCover.jpg";

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "U";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRoleLabel(role: AppRole | null | undefined): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "admin":
      return "Admin";
    case "hr":
      return "HR / Staff";
    case "member":
      return "Branch Member";
    default:
      return "Registered User";
  }
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

function formatTimeShort(iso: string | null | undefined): string {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

function getSafeUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function isRegistrationAttended(reg: MyEventRegistrationItem): boolean {
  const att = reg.event_attendance;
  if (!att) return false;
  if (Array.isArray(att)) return Boolean(att[0]?.attended);
  return Boolean(att.attended);
}

type EventDisplayStatus = "Upcoming" | "Ongoing" | "Attended" | "Past";

function getEventDisplayStatus(
  reg: MyEventRegistrationItem
): EventDisplayStatus {
  if (isRegistrationAttended(reg)) return "Attended";
  const event = reg.events;
  if (!event) return "Past";
  const now = Date.now();
  const startMs = Date.parse(event.starts_at);
  const endMs = Date.parse(event.ends_at ?? event.starts_at);
  if (!Number.isNaN(startMs) && !Number.isNaN(endMs)) {
    if (now >= startMs && now <= endMs) return "Ongoing";
    if (now < startMs) return "Upcoming";
  }
  return "Past";
}

function getEventStatusAccent(status: EventDisplayStatus): string {
  switch (status) {
    case "Upcoming":
      return "border-primary-yellow text-primary-yellow";
    case "Attended":
      return "border-emerald-400 text-emerald-300";
    case "Ongoing":
      return "border-primary-blue text-blue-300";
    default:
      return "border-white/30 text-white/60";
  }
}

/**
 * Computes active step index (0..3) for the 4-step Membership stepper:
 * 0 = Applied, 1 = Pending Interview, 2 = Interviewed, 3 = Active Member
 */
function resolveMembershipStep(
  isMember: boolean,
  latestApp: MyApplicationItem | null
): { activeIndex: number; rejected: boolean; hasApplied: boolean } {
  if (isMember) {
    return { activeIndex: 3, rejected: false, hasApplied: true };
  }
  if (!latestApp) {
    return { activeIndex: -1, rejected: false, hasApplied: false };
  }
  switch (latestApp.status) {
    case "active_member":
      return { activeIndex: 3, rejected: false, hasApplied: true };
    case "interviewed":
      return { activeIndex: 2, rejected: false, hasApplied: true };
    case "rejected":
      return { activeIndex: 2, rejected: true, hasApplied: true };
    case "pending_interview":
    default:
      return { activeIndex: 1, rejected: false, hasApplied: true };
  }
}

function MembershipStepper({
  isMember,
  latestApp,
}: {
  isMember: boolean;
  latestApp: MyApplicationItem | null;
}) {
  const { activeIndex, rejected, hasApplied } = resolveMembershipStep(
    isMember,
    latestApp
  );

  const steps = [
    { label: "Applied" },
    { label: "Pending Interview" },
    { label: rejected ? "Not Selected" : "Interviewed" },
    { label: "Active Member" },
  ];

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#081028]/90 px-5 py-4 sm:px-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 grid-cols-2 gap-3 sm:flex sm:items-center sm:gap-0">
          {steps.map((step, idx) => {
            const isCompleted =
              hasApplied &&
              (idx < activeIndex || (idx === 3 && activeIndex === 3));
            const isCurrent = hasApplied && idx === activeIndex && idx < 3;
            const isRejectedStep = rejected && idx === 2;

            return (
              <div
                key={step.label}
                className="flex flex-1 items-center gap-2.5 last:flex-none"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold ${
                      isRejectedStep
                        ? "border-red-400/70 bg-red-500/15 text-red-300"
                        : isCompleted
                          ? "border-primary-blue bg-primary-blue/20 text-blue-300"
                          : isCurrent
                            ? "border-primary-yellow bg-primary-yellow/15 text-primary-yellow"
                            : "border-white/20 bg-white/[0.03] text-white/40"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isRejectedStep ? (
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    )}
                  </span>
                  <span
                    className={`text-xs font-medium whitespace-nowrap sm:text-[13px] ${
                      isRejectedStep
                        ? "text-red-300"
                        : isCompleted || isCurrent
                          ? "text-white"
                          : "text-white/45"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>

                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`mx-3 hidden h-px flex-1 sm:block ${
                      hasApplied && idx < activeIndex
                        ? "bg-primary-blue"
                        : "bg-white/12"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {!hasApplied && (
          <Link
            href="/join"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#fdc700] px-4 py-2 text-xs font-bold text-[#02040a] transition hover:brightness-105"
          >
            Apply to Join
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

export function ProfileClient({
  initialTab,
  userEmail,
  initialProfile,
  access,
  initialRegistrations,
  initialApplications,
  memberRecord,
  initialCertificates,
  initialNotifications,
  eventTitleMap,
}: ProfileClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [profile, setProfile] = useState<ProfileWithCommittee | null>(
    initialProfile
  );
  const [registrations, setRegistrations] =
    useState<MyEventRegistrationItem[]>(initialRegistrations);
  const [notifications, setNotifications] =
    useState<UserNotification[]>(initialNotifications);

  // Events filter & carousel ref
  const [eventFilter, setEventFilter] = useState<
    "All" | "Upcoming" | "Attended" | "Past"
  >("All");
  const [cancellingRegId, setCancellingRegId] = useState<string | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  // Certificates busy state
  const [downloadingCertId, setDownloadingCertId] = useState<string | null>(
    null
  );

  // Notifications busy state
  const [busyNotifId, setBusyNotifId] = useState<string | null>(null);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Settings / Edit Profile state
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [university, setUniversity] = useState(profile?.university ?? "");
  const [faculty, setFaculty] = useState(profile?.faculty ?? "");
  const [universityId, setUniversityId] = useState(
    profile?.university_id ?? ""
  );
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");
  const [cvUrl, setCvUrl] = useState(profile?.cv_url ?? "");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [pendingCropPhoto, setPendingCropPhoto] = useState<File | null>(null);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [openingCv, setOpeningCv] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cvInputRef = useRef<HTMLInputElement | null>(null);

  const displayName =
    profile?.full_name?.trim() ||
    fullName.trim() ||
    userEmail.split("@")[0] ||
    "Account";
  const displayEmail = profile?.email || userEmail;
  const effectiveRole = access?.role ?? profile?.role ?? "user";
  const isMember = Boolean(access?.isMember ?? effectiveRole !== "user");
  const isStaff = Boolean(access?.isStaff);
  const roleLabel = formatRoleLabel(effectiveRole);
  const committeeName = isMember
    ? (memberRecord?.committees?.name ?? profile?.committees?.name ?? null)
    : null;
  const latestApplication = initialApplications[0] ?? null;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read_at).length,
    [notifications]
  );

  const activeRegistrations = useMemo(
    () => registrations.filter((r) => r.status !== "cancelled" && r.events),
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    if (eventFilter === "All") return activeRegistrations;
    return activeRegistrations.filter(
      (reg) => getEventDisplayStatus(reg) === eventFilter
    );
  }, [activeRegistrations, eventFilter]);

  const scrollCarousel = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: dir === "left" ? -320 : 320,
      behavior: "smooth",
    });
  };

  const handleCancelRegistration = async (regId: string) => {
    if (cancellingRegId) return;
    setCancellingRegId(regId);
    try {
      const res = await cancelMyEventRegistration(regId);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't cancel registration",
          description: res.error.message,
        });
        return;
      }
      setRegistrations((prev) => prev.filter((r) => r.id !== regId));
      toast({
        variant: "success",
        title: "Registration cancelled",
      });
    } finally {
      setCancellingRegId(null);
    }
  };

  const handleDownloadCertificate = async (cert: Certificate) => {
    if (downloadingCertId) return;
    setDownloadingCertId(cert.id);
    try {
      const res = await getCertificateSignedUrl(cert.file_url, 300);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't open certificate",
          description: res.error.message,
        });
        return;
      }
      window.open(res.data, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingCertId(null);
    }
  };

  const handleDownloadAllCertificates = async () => {
    for (const cert of initialCertificates) {
      const res = await getCertificateSignedUrl(cert.file_url, 300);
      if (!res.error) {
        window.open(res.data, "_blank", "noopener,noreferrer");
      }
    }
  };

  const handleMarkRead = async (notificationId: string) => {
    if (busyNotifId) return;
    setBusyNotifId(notificationId);
    try {
      const res = await markNotificationRead(notificationId);
      if (!res.error) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === notificationId
              ? { ...n, read_at: new Date().toISOString() }
              : n
          )
        );
        notifyBellRefresh();
      }
    } finally {
      setBusyNotifId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAllRead || unreadCount === 0) return;
    setMarkingAllRead(true);
    try {
      const res = await markAllNotificationsRead();
      if (!res.error) {
        const nowIso = new Date().toISOString();
        setNotifications((prev) =>
          prev.map((n) => (n.read_at ? n : { ...n, read_at: nowIso }))
        );
        notifyBellRefresh();
        toast({ variant: "success", title: "All notifications marked as read" });
      }
    } finally {
      setMarkingAllRead(false);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    if (busyNotifId) return;
    setBusyNotifId(notificationId);
    try {
      const res = await deleteMyNotification(notificationId);
      if (!res.error) {
        setNotifications((prev) =>
          prev.filter((n) => n.notification_id !== notificationId)
        );
        notifyBellRefresh();
      }
    } finally {
      setBusyNotifId(null);
    }
  };

  const handleSelectPhotoForCrop = (file: File | null) => {
    if (!file || uploadingPhoto) return;
    if (file.size > 15 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Photo too large",
        description: "Please choose an image 15 MB or smaller.",
      });
      return;
    }
    setPendingCropPhoto(file);
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const handlePhotoUpload = async (file: File | null): Promise<boolean> => {
    if (!file || uploadingPhoto) return false;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Photo too large",
        description: "Profile photos must be 5 MB or smaller.",
      });
      return false;
    }
    setUploadingPhoto(true);
    try {
      const uploadRes = await uploadAvatar(file);
      if (uploadRes.error) {
        toast({
          variant: "error",
          title: "Photo upload failed",
          description: uploadRes.error.message,
        });
        return false;
      }
      const nextUrl = uploadRes.data.publicUrl;
      const saveRes = await updateMyProfile({ avatar_url: nextUrl });
      if (saveRes.error) {
        toast({
          variant: "error",
          title: "Couldn't save photo",
          description: saveRes.error.message,
        });
        return false;
      }
      setAvatarUrl(nextUrl);
      setProfile((prev) => (prev ? { ...prev, avatar_url: nextUrl } : prev));
      toast({ variant: "success", title: "Profile photo updated" });
      router.refresh();
      return true;
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCvUpload = async (file: File | null) => {
    if (!file || uploadingCv) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "CV too large",
        description: "CV files must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingCv(true);
    try {
      const uploadRes = await uploadMyCv(file);
      if (uploadRes.error) {
        toast({
          variant: "error",
          title: "CV upload failed",
          description: uploadRes.error.message,
        });
        return;
      }
      const path = uploadRes.data.path;
      const saveRes = await updateMyProfile({ cv_url: path });
      if (saveRes.error) {
        toast({
          variant: "error",
          title: "Couldn't save CV",
          description: saveRes.error.message,
        });
        return;
      }
      setCvUrl(path);
      setProfile((prev) => (prev ? { ...prev, cv_url: path } : prev));
      toast({ variant: "success", title: "CV uploaded" });
    } finally {
      setUploadingCv(false);
    }
  };

  const handleOpenCv = async () => {
    if (!cvUrl || openingCv) return;
    setOpeningCv(true);
    try {
      const res = await getCvSignedUrl(cvUrl, 300);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't open CV",
          description: res.error.message,
        });
        return;
      }
      window.open(res.data, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningCv(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingProfile) return;
    if (!fullName.trim()) {
      toast({
        variant: "error",
        title: "Full name is required",
      });
      return;
    }

    if (phone.trim() && !isValidEgyptPhone(phone)) {
      toast({
        variant: "error",
        title: "Invalid phone number",
        description: EGYPT_PHONE_ERROR_MESSAGE,
      });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateMyProfile({
        full_name: fullName.trim(),
        phone: phone.trim() ? normalizeEgyptPhone(phone) : null,
        university: university.trim() || null,
        faculty: faculty.trim() || null,
        university_id: universityId.trim() || null,
      });
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't save changes",
          description: res.error.message,
        });
        return;
      }
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              ...res.data,
            }
          : prev
      );
      toast({
        variant: "success",
        title: "Profile updated",
        description: "Your changes have been saved.",
      });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const navItems: Array<{
    key: ProfileTab;
    label: string;
    Icon: typeof LayoutGrid;
    badge?: number;
  }> = [
    { key: "overview", label: "Overview", Icon: LayoutGrid },
    { key: "events", label: "Events", Icon: Calendar },
    { key: "membership", label: "Membership", Icon: UserCheck },
    { key: "certificates", label: "Certificates", Icon: Award },
    {
      key: "notifications",
      label: "Notifications",
      Icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { key: "settings", label: "Settings", Icon: Settings },
  ];

  const renderEventCard = (
    reg: MyEventRegistrationItem,
    allowCancel = false
  ) => {
    const evt = reg.events;
    if (!evt) return null;
    const status = getEventDisplayStatus(reg);
    const coverSrc = evt.cover_image_url?.trim() || FALLBACK_EVENT_COVER;
    const isRemote = /^https?:\/\//i.test(coverSrc);
    const slug = evt.slug?.trim() || evt.id;

    return (
      <article
        key={reg.id}
        className="group flex w-[270px] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b132b] transition-colors hover:border-primary-blue/50 sm:w-auto"
      >
        <Link
          href={`/events/${encodeURIComponent(slug)}`}
          className="relative block h-[155px] w-full overflow-hidden bg-[#060d24]"
        >
          <Image
            src={coverSrc}
            alt={evt.title}
            fill
            unoptimized={isRemote}
            sizes="(max-width: 768px) 270px, 300px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="flex flex-1 flex-col p-4">
          <span
            className={`inline-flex w-fit border-l-2 pl-2 text-[11px] font-semibold tracking-wide ${getEventStatusAccent(
              status
            )}`}
          >
            {status}
          </span>

          <Link
            href={`/events/${encodeURIComponent(slug)}`}
            className="mt-2.5 line-clamp-2 text-[15px] font-bold leading-snug text-white transition-colors group-hover:text-primary-yellow"
          >
            {evt.title}
          </Link>

          <div className="mt-3 space-y-1.5 text-xs text-white/60">
            <p className="flex items-center gap-2">
              <Calendar
                className="h-3.5 w-3.5 shrink-0 text-primary-blue"
                aria-hidden="true"
              />
              <span>{formatDateShort(evt.starts_at)}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin
                className="h-3.5 w-3.5 shrink-0 text-primary-blue"
                aria-hidden="true"
              />
              <span className="truncate">{evt.location || "Location TBA"}</span>
            </p>
          </div>

          {allowCancel && status === "Upcoming" && (
            <button
              type="button"
              disabled={cancellingRegId === reg.id}
              onClick={() => void handleCancelRegistration(reg.id)}
              className="mt-4 w-full cursor-pointer rounded-lg border border-red-400/30 bg-red-500/10 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
            >
              {cancellingRegId === reg.id
                ? "Cancelling..."
                : "Cancel Registration"}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#020513] text-white md:flex-row">
      {/* ── Desktop Sidebar (md+) ── */}
      <aside className="hidden md:flex md:w-[232px] md:shrink-0 md:flex-col md:border-r md:border-white/[0.07] md:bg-[#060d24] md:px-4 md:py-6">
        <Link
          href="/"
          className="mb-8 flex items-center gap-2.5 px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          <Image
            src="/logo.svg"
            alt="IEEE SVU SB"
            width={110}
            height={44}
            className="h-11 w-auto"
          />
        </Link>

        <nav aria-label="Profile sections" className="flex flex-col gap-1.5">
          {navItems.map(({ key, label, Icon, badge }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                aria-current={active ? "page" : undefined}
                className={`flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                  active
                    ? "border border-white/10 bg-white/[0.09] text-white"
                    : "border border-transparent text-white/60 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] ${
                      active ? "text-white" : "text-white/55"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                {badge !== undefined && (
                  <span className="font-mono text-[11px] font-bold text-primary-yellow">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 border-t border-white/[0.08] pt-4">
          {isStaff && (
            <Link
              href="/admin"
              className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-blue-300 transition-colors hover:bg-primary-blue/15 hover:text-white"
            >
              <LayoutDashboard className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Admin Dashboard</span>
            </Link>
          )}
          <Link
            href="/"
            className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.04] hover:text-white"
          >
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>Back to Site</span>
          </Link>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleLogout()}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-white/60 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:opacity-55"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* ── Mobile Header & Horizontal Tab Bar (< md) ── */}
      <div className="border-b border-white/[0.08] bg-[#060d24] px-4 py-3 md:hidden">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt="IEEE SVU SB"
              width={96}
              height={38}
              className="h-9 w-auto"
            />
          </Link>
          <div className="flex items-center gap-3">
            {isStaff && (
              <Link
                href="/admin"
                className="text-xs font-semibold text-blue-300 hover:text-white"
              >
                Dashboard
              </Link>
            )}
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-white/70 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>

        <div className="no-scrollbar mt-3 flex items-center gap-4 overflow-x-auto border-t border-white/[0.06] pt-2.5">
          {navItems.map(({ key, label, badge }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`relative shrink-0 cursor-pointer pb-2 text-xs font-semibold transition-colors ${
                  active
                    ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary-blue"
                    : "text-white/55 hover:text-white"
                }`}
              >
                {label}
                {badge !== undefined && (
                  <span className="ml-1.5 font-mono text-[10px] text-primary-yellow">
                    ({badge})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Content Area ── */}
      <main className="flex-1 overflow-x-hidden px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="mx-auto w-full max-w-[1060px] space-y-6">
          {/* Top User Profile Header Card (matching all 6 Figma screens) */}
          <header className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-[#081028]/90 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#0e1b40] ring-[3px] ring-[#7c6ef6]/85 sm:h-20 sm:w-20">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    fill
                    sizes="80px"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-gradient-blue-cta text-xl font-bold text-white">
                    {getInitials(displayName)}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold text-white sm:text-2xl">
                  {displayName}
                </h1>
                <p className="truncate text-sm text-white/55">{displayEmail}</p>
                <p className="mt-1.5 inline-flex border-l-2 border-primary-blue pl-2 text-xs font-medium text-blue-300/90">
                  {roleLabel}
                  {committeeName ? ` · ${committeeName}` : ""}
                </p>
              </div>
            </div>

            {activeTab !== "settings" && (
              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.08]"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Profile
              </button>
            )}
          </header>

          {/* ── TAB 1: OVERVIEW ── */}
          {activeTab === "overview" && (
            <div className="space-y-7">
              <MembershipStepper
                isMember={isMember}
                latestApp={latestApplication}
              />

              <section>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-white">
                    Registered Events
                  </h2>
                  {activeRegistrations.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => scrollCarousel("left")}
                        aria-label="Scroll events left"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-white/35 hover:text-white"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel("right")}
                        aria-label="Scroll events right"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-white/35 hover:text-white"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {activeRegistrations.length > 0 ? (
                  <div
                    ref={carouselRef}
                    className="no-scrollbar flex gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {activeRegistrations
                      .slice(0, 6)
                      .map((reg) => renderEventCard(reg, false))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#081028]/70 px-6 py-12 text-center">
                    <Calendar
                      className="h-8 w-8 text-primary-blue"
                      aria-hidden="true"
                    />
                    <p className="mt-3 text-base font-semibold text-white">
                      No registered events yet
                    </p>
                    <p className="mt-1 max-w-sm text-sm text-white/55">
                      Explore upcoming workshops, competitions, and IEEE SVU SB
                      technical sessions.
                    </p>
                    <Link
                      href="/events"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-blue-cta px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                    >
                      Browse Events
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ── TAB 2: EVENTS ── */}
          {activeTab === "events" && (
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h2 className="text-lg font-bold text-white">
                  Registered Events
                </h2>

                <div className="flex items-center gap-5 border-b border-white/10">
                  {(["All", "Upcoming", "Attended", "Past"] as const).map(
                    (filter) => {
                      const active = eventFilter === filter;
                      return (
                        <button
                          key={filter}
                          type="button"
                          onClick={() => setEventFilter(filter)}
                          className={`relative cursor-pointer pb-2 text-xs font-semibold transition-colors ${
                            active
                              ? "text-white after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-primary-yellow"
                              : "text-white/55 hover:text-white"
                          }`}
                        >
                          {filter}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {filteredRegistrations.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredRegistrations.map((reg) =>
                    renderEventCard(reg, true)
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#081028]/70 px-6 py-14 text-center">
                  <p className="text-base font-semibold text-white">
                    No {eventFilter === "All" ? "" : eventFilter.toLowerCase()}{" "}
                    events found
                  </p>
                  <Link
                    href="/events"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-yellow hover:underline"
                  >
                    Explore upcoming events
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* ── TAB 3: MEMBERSHIP ── */}
          {activeTab === "membership" && (
            <section className="space-y-6">
              <MembershipStepper
                isMember={isMember}
                latestApp={latestApplication}
              />

              {isMember ? (
                <div className="rounded-2xl border border-white/[0.08] bg-[#081028]/90 p-6 sm:p-7">
                  <div className="inline-flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="h-px w-7 bg-emerald-400"
                    />
                    <p className="text-xs font-semibold tracking-[0.16em] text-emerald-300 uppercase">
                      Active Branch Member
                    </p>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-white">
                    {committeeName
                      ? `${committeeName} Committee`
                      : "IEEE SVU Student Branch"}
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-5 border-t border-white/10 pt-5 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-white/50">Role / Title</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {memberRecord?.role_title ||
                          profile?.position_title ||
                          roleLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/50">Committee</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {committeeName || "General Branch"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/50">Member Since</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {formatDateShort(
                          memberRecord?.join_date ?? profile?.member_since
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ) : latestApplication ? (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-white">
                    Interview Details
                  </h2>

                  <div className="rounded-2xl border border-white/[0.08] bg-[#081028]/90 p-6 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="border-l-2 border-primary-blue pl-2.5 text-xs font-semibold text-blue-300">
                        {latestApplication.committees?.name
                          ? `${latestApplication.committees.name} Committee Application`
                          : "Online Meeting"}
                      </span>
                      <span className="text-xs text-white/50">
                        Applied {formatDateShort(latestApplication.created_at)}
                      </span>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <div className="flex items-start gap-3">
                        <Calendar
                          className="mt-0.5 h-5 w-5 shrink-0 text-primary-yellow"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs text-white/50">Date</p>
                          <p className="mt-0.5 text-sm font-semibold text-white">
                            {latestApplication.interview_at
                              ? formatDateShort(latestApplication.interview_at)
                              : "Pending schedule"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Clock
                          className="mt-0.5 h-5 w-5 shrink-0 text-primary-yellow"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs text-white/50">Time</p>
                          <p className="mt-0.5 text-sm font-semibold text-white">
                            {latestApplication.interview_at
                              ? formatTimeShort(latestApplication.interview_at)
                              : "TBA"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Video
                          className="mt-0.5 h-5 w-5 shrink-0 text-primary-yellow"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs text-white/50">Meeting Link</p>
                          <p className="mt-0.5 truncate text-sm font-semibold text-white">
                            {getSafeUrl(latestApplication.interview_link)
                              ? "Link ready"
                              : "Will be shared soon"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {latestApplication.interview_note && (
                      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/80">
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-white/60"
                          aria-hidden="true"
                        />
                        <span>{latestApplication.interview_note}</span>
                      </div>
                    )}

                    {getSafeUrl(latestApplication.interview_link) && (
                      <a
                        href={getSafeUrl(latestApplication.interview_link)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#fdc700] px-6 py-2.5 text-sm font-bold text-[#02040a] transition hover:brightness-105"
                      >
                        Join Meeting
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/[0.08] bg-[#081028]/90 p-7 text-center">
                  <UserCheck
                    className="mx-auto h-9 w-9 text-primary-blue"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 text-lg font-bold text-white">
                    Become an IEEE SVU SB Member
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-white/60">
                    Choose a technical or non-technical committee and submit
                    your application to join our branch team.
                  </p>
                  <Link
                    href="/join"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#fdc700] px-6 py-2.5 text-sm font-bold text-[#02040a] transition hover:brightness-105"
                  >
                    Apply to Join
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* ── TAB 4: CERTIFICATES ── */}
          {activeTab === "certificates" && (
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">
                  Your Certificates
                </h2>
                {initialCertificates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadAllCertificates()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/[0.08]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download All
                  </button>
                )}
              </div>

              {initialCertificates.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {initialCertificates.map((cert) => {
                    const title =
                      eventTitleMap[cert.event_id] || "IEEE SVU SB Certificate";
                    return (
                      <div
                        key={cert.id}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#081028]/90 px-5 py-4 transition-colors hover:border-primary-blue/45"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-yellow/30 bg-primary-yellow/10 text-primary-yellow">
                            <Award className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-white">
                              {title}
                            </p>
                            <p className="text-xs text-white/60">IEEE SVU</p>
                            <p className="mt-0.5 text-[11px] text-white/45">
                              {formatDateShort(cert.issued_at)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={downloadingCertId === cert.id}
                          onClick={() => void handleDownloadCertificate(cert)}
                          aria-label={`Download ${title}`}
                          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-primary-blue/60 hover:bg-primary-blue/20 hover:text-white disabled:opacity-50"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#081028]/70 px-6 py-14 text-center">
                  <Award
                    className="h-8 w-8 text-primary-yellow/80"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-base font-semibold text-white">
                    No certificates issued yet
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-white/55">
                    Certificates from workshops, hackathons, and IEEE SVU SB
                    events you attend will appear here for download.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* ── TAB 5: NOTIFICATIONS ── */}
          {activeTab === "notifications" && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Notifications</h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    disabled={markingAllRead}
                    onClick={() => void handleMarkAllRead()}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-blue-300 transition hover:text-white disabled:opacity-50"
                  >
                    <CheckCheck className="h-4 w-4" aria-hidden="true" />
                    Mark all as read
                  </button>
                )}
              </div>

              {notifications.length > 0 ? (
                <div className="space-y-3">
                  {notifications.map((notif) => {
                    const isUnread = !notif.read_at;
                    const safeTarget = getSafeUrl(notif.target_url);
                    const isExternal =
                      safeTarget && /^https?:\/\//i.test(safeTarget);
                    const isMeeting =
                      /meeting link|meet\.google|zoom\.us|teams\.microsoft|teams\.live|webex/i.test(
                        `${notif.title} ${notif.target_url ?? ""}`
                      );

                    return (
                      <article
                        key={notif.notification_id}
                        className={`rounded-2xl border bg-[#081028]/90 p-5 transition-colors ${
                          isUnread
                            ? "border-primary-blue/45"
                            : "border-white/[0.08]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3.5">
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-blue/35 bg-primary-blue/15 text-blue-300">
                              {isMeeting ? (
                                <Video className="h-4 w-4 text-primary-yellow" aria-hidden="true" />
                              ) : (
                                <Bell className="h-4 w-4" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-white">
                                  {notif.title}
                                </h3>
                                {isUnread && (
                                  <span
                                    aria-label="Unread"
                                    className="h-1.5 w-1.5 rounded-full bg-primary-yellow"
                                  />
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-white/45">
                                {formatDateShort(notif.created_at)}
                              </p>
                              {notif.body && (
                                <p className="mt-2.5 whitespace-pre-line break-words text-sm leading-relaxed text-white/75">
                                  {notif.body}
                                </p>
                              )}

                              <div className="mt-4 flex flex-wrap items-center gap-3">
                                {safeTarget &&
                                  (isExternal ? (
                                    <a
                                      href={safeTarget}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        if (isUnread) {
                                          void handleMarkRead(
                                            notif.notification_id
                                          );
                                        }
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary-blue px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                                    >
                                      {isMeeting ? (
                                        <>
                                          <Video
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                          />
                                          Join Online Meeting
                                        </>
                                      ) : (
                                        "View Details"
                                      )}
                                      <ExternalLink
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </a>
                                  ) : (
                                    <Link
                                      href={safeTarget}
                                      onClick={() => {
                                        if (isUnread) {
                                          void handleMarkRead(
                                            notif.notification_id
                                          );
                                        }
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary-blue px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                                    >
                                      View Details
                                    </Link>
                                  ))}

                                {isUnread && (
                                  <button
                                    type="button"
                                    disabled={
                                      busyNotifId === notif.notification_id
                                    }
                                    onClick={() =>
                                      void handleMarkRead(notif.notification_id)
                                    }
                                    className="cursor-pointer text-xs font-medium text-white/55 transition hover:text-white"
                                  >
                                    Mark as read
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={busyNotifId === notif.notification_id}
                            onClick={() =>
                              void handleDeleteNotification(
                                notif.notification_id
                              )
                            }
                            aria-label="Delete notification"
                            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/35 transition hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#081028]/70 px-6 py-14 text-center">
                  <Bell
                    className="h-8 w-8 text-white/35"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-base font-semibold text-white">
                    You&apos;re all caught up
                  </p>
                  <p className="mt-1 text-sm text-white/55">
                    Event updates, interview invites, and branch announcements
                    will appear here.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* ── TAB 6: SETTINGS / EDIT PROFILE ── */}
          {activeTab === "settings" && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-white">Edit Profile</h2>

              <form
                onSubmit={handleSaveProfile}
                className="w-full max-w-[520px] space-y-5 rounded-2xl border border-white/[0.08] bg-[#081028]/90 p-6 sm:p-8"
              >
                {/* Avatar Upload */}
                <div className="flex flex-col items-center">
                  <div className="relative h-24 w-24 overflow-hidden rounded-full bg-[#0e1b40] ring-2 ring-white/20">
                    {avatarUrl ? (
                      <Image
                        src={avatarUrl}
                        alt={displayName}
                        fill
                        sizes="96px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-gradient-blue-cta text-2xl font-bold text-white">
                        {getInitials(displayName)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="mt-2.5 cursor-pointer text-xs font-semibold text-primary-yellow transition hover:underline disabled:opacity-55"
                  >
                    {uploadingPhoto ? "Uploading photo..." : "Edit / change photo"}
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      handleSelectPhotoForCrop(e.target.files?.[0] ?? null)
                    }
                  />
                </div>

                {/* Full Name */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-full-name"
                    className="block text-xs font-medium text-white/60"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 text-sm text-white placeholder:text-white/40 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/30"
                  />
                </div>

                {/* Locked Email Address */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-email"
                    className="flex items-center gap-1.5 text-xs font-medium text-white/45"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Email Address
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    readOnly
                    disabled
                    value={displayEmail}
                    className="h-11 w-full cursor-not-allowed rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 text-sm text-white/45"
                  />
                  <p className="text-[11px] text-white/40">
                    Email cannot be changed
                  </p>
                </div>

                {/* Phone Number */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-phone"
                    className="block text-xs font-medium text-white/60"
                  >
                    Phone Number
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    value={phone}
                    onChange={(e) => setPhone(sanitizeEgyptPhoneInput(e.target.value))}
                    placeholder="01012345678"
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 text-sm text-white placeholder:text-white/40 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/30"
                  />
                </div>

                {/* University */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-university"
                    className="block text-xs font-medium text-white/60"
                  >
                    University
                  </label>
                  <input
                    id="profile-university"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="South Valley University"
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 text-sm text-white placeholder:text-white/40 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/30"
                  />
                </div>

                {/* Faculty */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-faculty"
                    className="block text-xs font-medium text-white/60"
                  >
                    Faculty
                  </label>
                  <input
                    id="profile-faculty"
                    type="text"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    placeholder="Faculty of Engineering"
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 text-sm text-white placeholder:text-white/40 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/30"
                  />
                </div>

                {/* University ID */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-university-id"
                    className="block text-xs font-medium text-white/60"
                  >
                    University ID{" "}
                    <span className="text-white/35">(Optional)</span>
                  </label>
                  <input
                    id="profile-university-id"
                    type="text"
                    value={universityId}
                    onChange={(e) => setUniversityId(e.target.value)}
                    placeholder="Student ID number"
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 text-sm text-white placeholder:text-white/40 focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-blue/30"
                  />
                </div>

                {/* CV Upload */}
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-white/60">
                    CV Upload <span className="text-white/35">(Optional)</span>
                  </span>

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleCvUpload(e.dataTransfer.files?.[0] ?? null);
                    }}
                    onClick={() => cvInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        cvInputRef.current?.click();
                      }
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.02] px-4 py-7 text-center transition hover:border-primary-blue/60 hover:bg-white/[0.04]"
                  >
                    <Upload
                      className="h-5 w-5 text-white/55"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-xs font-medium text-white/75">
                      {uploadingCv
                        ? "Uploading CV..."
                        : cvUrl
                          ? "Click or drop a new PDF to replace your CV"
                          : "Drag & drop your CV here"}
                    </p>
                    <p className="mt-1 text-[11px] text-white/40">
                      PDF · Max 5 MB
                    </p>
                  </div>

                  <input
                    ref={cvInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="sr-only"
                    onChange={(e) =>
                      void handleCvUpload(e.target.files?.[0] ?? null)
                    }
                  />

                  {cvUrl && (
                    <button
                      type="button"
                      disabled={openingCv}
                      onClick={() => void handleOpenCv()}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-blue-300 transition hover:text-white"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {openingCv ? "Opening CV..." : "View uploaded CV"}
                    </button>
                  )}
                </div>

                {/* Save Button */}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-[#fdc700] text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProfile ? "Saving Changes..." : "Save Changes"}
                </button>
              </form>
            </section>
          )}
        </div>
      </main>
      <AvatarCropperModal
        file={pendingCropPhoto}
        tone="dark"
        title="Edit Profile Photo"
        onCancel={() => setPendingCropPhoto(null)}
        onConfirm={async (croppedFile) => {
          const saved = await handlePhotoUpload(croppedFile);
          if (saved) {
            setPendingCropPhoto(null);
          }
        }}
      />
    </div>
  );
}
