"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, FileText, Search, Trash2, Upload } from "lucide-react";
import type { MyAccessContext } from "@/services/auth.service";
import type { CertificateWithRecipient } from "@/services/certificates.service";
import {
  deleteCertificate,
  getCertificatesByEvent,
  issueCertificate,
} from "@/services/certificates.service";
import type { EventRegistrationWithAttendee } from "@/services/events.service";
import {
  deleteEvent,
  deleteEventRegistration,
  getEventRegistrations,
  markEventAttendance,
  updateEvent,
  updateRegistrationStatus,
} from "@/services/events.service";
import {
  getCertificateSignedUrl,
  uploadCertificatePdf,
} from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  EventAdminStats,
  EventRow,
  EventStatus,
  RegistrationStatus,
} from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminLinkButton,
  AdminModal,
  AdminPageHeader,
  AdminSelect,
  AdminTabBar,
  AdminTableContainer,
  type AdminBadgeTone,
} from "@/components/admin/ui/AdminPrimitives";
import { formatAdminDate } from "@/components/admin/recruitment/RecruitmentClient";

type EventsTab = "all" | "attendees" | "certificates" | "analytics";

function getEventStatusBadge(status: string): {
  label: string;
  tone: AdminBadgeTone;
} {
  switch (status) {
    case "published":
      return { label: "Published", tone: "success" };
    case "completed":
      return { label: "Completed", tone: "neutral" };
    case "cancelled":
      return { label: "Cancelled", tone: "danger" };
    case "draft":
    default:
      return { label: "Draft", tone: "neutral" };
  }
}

function formatCategoryLabel(category: string): string {
  if (category === "competition") return "Competition / Hackathon";
  if (category === "workshop") return "Workshop";
  return "Event";
}

function isRegistrationCheckedIn(reg: EventRegistrationWithAttendee): boolean {
  if (!reg.event_attendance) return false;
  if (Array.isArray(reg.event_attendance)) {
    return Boolean(reg.event_attendance[0]?.attended);
  }
  return Boolean(reg.event_attendance.attended);
}

export function EventsHubClient({
  access,
  initialTab = "all",
  initialEventId,
  initialEvents,
  initialEventStats,
}: {
  access: MyAccessContext;
  initialTab?: EventsTab;
  initialEventId?: string;
  initialEvents: EventRow[];
  initialEventStats: EventAdminStats[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<EventsTab>(initialTab);
  const [events, setEvents] = useState<EventRow[]>(initialEvents);
  const [eventStats] = useState<EventAdminStats[]>(initialEventStats);

  // All events tab filters
  const [eventSearch, setEventSearch] = useState("");
  const [eventStatusFilter, setEventStatusFilter] = useState("all");
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState<EventRow | null>(
    null
  );
  const [isDeletingEvent, setIsDeletingEvent] = useState(false);

  // Active event for Attendees & Certificates tabs
  const defaultEventId =
    initialEventId && initialEvents.some((e) => e.id === initialEventId)
      ? initialEventId
      : (initialEvents.find((e) => e.status === "published")?.id ??
        initialEvents[0]?.id ??
        "");
  const [selectedEventId, setSelectedEventId] = useState(defaultEventId);

  // Attendees tab state
  const [registrations, setRegistrations] = useState<
    EventRegistrationWithAttendee[]
  >([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [attendeeSearch, setAttendeeSearch] = useState("");
  const [attendanceFilter, setAttendanceFilter] = useState<
    "all" | "checked_in" | "not_checked_in"
  >("all");
  const [busyRegId, setBusyRegId] = useState<string | null>(null);
  const [managingReg, setManagingReg] =
    useState<EventRegistrationWithAttendee | null>(null);
  const [manageStatus, setManageStatus] =
    useState<RegistrationStatus>("registered");
  const [pendingRemoveReg, setPendingRemoveReg] =
    useState<EventRegistrationWithAttendee | null>(null);
  const [isRemovingReg, setIsRemovingReg] = useState(false);

  // Certificates tab state
  const [certificates, setCertificates] = useState<CertificateWithRecipient[]>(
    []
  );
  const [loadingCerts, setLoadingCerts] = useState(false);
  const [certRecipientId, setCertRecipientId] = useState("");
  const [certFile, setCertFile] = useState<File | null>(null);
  const [confirmIssueOpen, setConfirmIssueOpen] = useState(false);
  const [isIssuingCert, setIsIssuingCert] = useState(false);
  const [pendingDeleteCert, setPendingDeleteCert] =
    useState<CertificateWithRecipient | null>(null);
  const [isDeletingCert, setIsDeletingCert] = useState(false);

  // Analytics detail modal
  const [analyticsEvent, setAnalyticsEvent] = useState<EventRow | null>(null);

  const statsMap = useMemo(() => {
    const map = new Map<string, EventAdminStats>();
    for (const s of eventStats) {
      if (s.event_id) map.set(s.event_id, s);
    }
    return map;
  }, [eventStats]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const loadAttendeesForEvent = useCallback(
    async (eventId: string) => {
      if (!eventId) {
        setRegistrations([]);
        return;
      }
      setLoadingRegs(true);
      try {
        const res = await getEventRegistrations(eventId);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't load attendees",
            description: res.error.message,
          });
          setRegistrations([]);
        } else {
          setRegistrations(res.data);
          if (res.data.length > 0) {
            setCertRecipientId((prev) =>
              res.data.some((r) => r.user_id === prev)
                ? prev
                : res.data[0].user_id
            );
          } else {
            setCertRecipientId("");
          }
        }
      } finally {
        setLoadingRegs(false);
      }
    },
    [toast]
  );

  const loadCertificatesForEvent = useCallback(
    async (eventId: string) => {
      if (!eventId) {
        setCertificates([]);
        return;
      }
      setLoadingCerts(true);
      try {
        const res = await getCertificatesByEvent(eventId);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't load certificates",
            description: res.error.message,
          });
          setCertificates([]);
        } else {
          setCertificates(res.data);
        }
      } finally {
        setLoadingCerts(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (
      (activeTab === "attendees" || activeTab === "certificates") &&
      selectedEventId
    ) {
      void loadAttendeesForEvent(selectedEventId);
    }
    if (activeTab === "certificates" && selectedEventId) {
      void loadCertificatesForEvent(selectedEventId);
    }
  }, [
    activeTab,
    loadAttendeesForEvent,
    loadCertificatesForEvent,
    selectedEventId,
  ]);

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return events.filter((ev) => {
      if (eventStatusFilter !== "all" && ev.status !== eventStatusFilter) {
        return false;
      }
      if (q) {
        const hay = `${ev.title} ${ev.category} ${ev.location ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [eventSearch, eventStatusFilter, events]);

  const filteredRegistrations = useMemo(() => {
    const q = attendeeSearch.trim().toLowerCase();
    return registrations.filter((reg) => {
      const checkedIn = isRegistrationCheckedIn(reg);
      if (attendanceFilter === "checked_in" && !checkedIn) return false;
      if (attendanceFilter === "not_checked_in" && checkedIn) return false;
      if (q) {
        const hay =
          `${reg.profiles?.full_name ?? ""} ${reg.profiles?.email ?? ""} ${reg.certificate_name ?? ""} ${reg.phone ?? ""} ${reg.national_id ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [attendanceFilter, attendeeSearch, registrations]);

  // ── Event status mutations ───────────────────────────────────────────────
  const handleQuickEventStatus = async (
    eventId: string,
    status: EventStatus
  ) => {
    if (busyEventId) return;
    setBusyEventId(eventId);
    try {
      const res = await updateEvent(eventId, { status });
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update event",
          description: res.error.message,
        });
        return;
      }
      setEvents((prev) =>
        prev.map((e) => (e.id === eventId ? res.data : e))
      );
      toast({
        variant: "success",
        title: `Event marked as ${status}`,
        description: res.data.title,
      });
      router.refresh();
    } finally {
      setBusyEventId(null);
    }
  };

  const handleConfirmDeleteEvent = async () => {
    if (!pendingDeleteEvent || isDeletingEvent) return;
    setIsDeletingEvent(true);
    try {
      const res = await deleteEvent(pendingDeleteEvent.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete event",
          description: res.error.message,
        });
        return;
      }
      setEvents((prev) => prev.filter((e) => e.id !== pendingDeleteEvent.id));
      toast({
        variant: "success",
        title: "Event deleted",
        description: pendingDeleteEvent.title,
      });
      setPendingDeleteEvent(null);
      router.refresh();
    } finally {
      setIsDeletingEvent(false);
    }
  };

  // ── Attendance mutations ─────────────────────────────────────────────────
  const handleToggleCheckIn = async (reg: EventRegistrationWithAttendee) => {
    if (busyRegId) return;
    const nextAttended = !isRegistrationCheckedIn(reg);
    setBusyRegId(reg.id);
    try {
      const res = await markEventAttendance(reg.id, nextAttended);
      if (res.error) {
        toast({
          variant: "error",
          title: "Attendance update failed",
          description: res.error.message,
        });
        return;
      }

      setRegistrations((prev) =>
        prev.map((item) =>
          item.id === reg.id ? { ...item, event_attendance: res.data } : item
        )
      );
      toast({
        variant: "success",
        title: nextAttended ? "Attendee checked in" : "Attendee checked out",
        description: reg.profiles?.full_name ?? "Registration updated",
      });
    } finally {
      setBusyRegId(null);
    }
  };

  const handleSaveRegStatus = async () => {
    if (!managingReg || busyRegId) return;
    setBusyRegId(managingReg.id);
    try {
      const res = await updateRegistrationStatus(managingReg.id, manageStatus);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update registration",
          description: res.error.message,
        });
        return;
      }
      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === managingReg.id ? { ...r, status: res.data.status } : r
        )
      );
      toast({
        variant: "success",
        title: "Registration updated",
        description: `Status changed to ${manageStatus}.`,
      });
      setManagingReg(null);
    } finally {
      setBusyRegId(null);
    }
  };

  const handleConfirmRemoveRegistration = async () => {
    if (!pendingRemoveReg || isRemovingReg) return;
    setIsRemovingReg(true);
    try {
      const res = await deleteEventRegistration(pendingRemoveReg.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Registration removal failed",
          description: res.error.message,
        });
        return;
      }
      setRegistrations((prev) =>
        prev.filter((r) => r.id !== pendingRemoveReg.id)
      );
      toast({
        variant: "success",
        title: "Registration removed",
        description: `${pendingRemoveReg.profiles?.full_name ?? "Attendee"} was removed from the event.`,
      });
      setPendingRemoveReg(null);
      setManagingReg(null);
    } finally {
      setIsRemovingReg(false);
    }
  };

  // ── Certificate mutations ────────────────────────────────────────────────
  const handleConfirmIssueCertificate = async () => {
    if (!selectedEventId || !certRecipientId || !certFile || isIssuingCert) {
      return;
    }
    setIsIssuingCert(true);
    try {
      const uploadRes = await uploadCertificatePdf(certRecipientId, certFile);
      if (uploadRes.error) {
        toast({
          variant: "error",
          title: "Certificate upload failed",
          description: uploadRes.error.message,
        });
        return;
      }

      const issueRes = await issueCertificate({
        event_id: selectedEventId,
        user_id: certRecipientId,
        file_url: uploadRes.data.path,
      });

      if (issueRes.error) {
        toast({
          variant: "error",
          title: "Certificate issuance failed",
          description: issueRes.error.message,
        });
        return;
      }

      toast({
        variant: "success",
        title: "Certificate issued",
        description:
          "The attendee received an in-app notification with a link to download their PDF.",
      });
      setCertFile(null);
      setConfirmIssueOpen(false);
      await loadCertificatesForEvent(selectedEventId);
      router.refresh();
    } finally {
      setIsIssuingCert(false);
    }
  };

  const handleDownloadCertificate = async (fileUrl: string) => {
    if (/^https?:\/\//i.test(fileUrl)) {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const res = await getCertificateSignedUrl(fileUrl, 300);
    if (res.error) {
      toast({
        variant: "error",
        title: "Couldn't open PDF",
        description: res.error.message,
      });
      return;
    }
    window.open(res.data, "_blank", "noopener,noreferrer");
  };

  const handleDeleteCertificate = async () => {
    if (!pendingDeleteCert || isDeletingCert) return;
    setIsDeletingCert(true);
    try {
      const res = await deleteCertificate(pendingDeleteCert.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete certificate",
          description: res.error.message,
        });
        return;
      }
      setCertificates((prev) =>
        prev.filter((c) => c.id !== pendingDeleteCert.id)
      );
      toast({
        variant: "success",
        title: "Certificate removed",
      });
      setPendingDeleteCert(null);
      router.refresh();
    } finally {
      setIsDeletingCert(false);
    }
  };

  // Header text per active tab (matches Figma screenshots exactly!)
  const checkedInCount = registrations.filter(isRegistrationCheckedIn).length;
  const headerCopy = {
    all: {
      title: "Events Hub",
      subtitle: "View event statuses, registrations, attendance, and certificates.",
    },
    attendees: {
      title: "Event attendees",
      subtitle: selectedEvent
        ? `${selectedEvent.title} · ${registrations.length} registered · ${checkedInCount} checked in`
        : "Select an event to manage check-in and registrations.",
    },
    certificates: {
      title: "Issue certificates",
      subtitle: selectedEvent
        ? `${selectedEvent.title} · ${getEventStatusBadge(selectedEvent.status).label}`
        : "Select an event to upload and issue PDF certificates.",
    },
    analytics: {
      title: "Event analytics",
      subtitle: "Compare registrations and attendance across event statuses.",
    },
  }[activeTab];

  const selectedRecipient = registrations.find(
    (r) => r.user_id === certRecipientId
  );

  return (
    <>
      <AdminPageHeader
        title={headerCopy.title}
        subtitle={headerCopy.subtitle}
        role={access.role}
      />

      <AdminTabBar
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as EventsTab)}
        tabs={[
          { id: "all", label: "All events", count: events.length },
          { id: "attendees", label: "Attendees" },
          { id: "certificates", label: "Certificates" },
          { id: "analytics", label: "Analytics" },
        ]}
      />

      {/* ── TAB 1: ALL EVENTS ── */}
      {activeTab === "all" && (
        <AdminCard className="p-5">
          <h2 className="text-[20px] font-bold text-[#010318]">Branch events</h2>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search events"
                aria-label="Search events"
                className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <AdminSelect
              size="sm"
              variant="accent"
              ariaLabel="Filter events by status"
              value={eventStatusFilter}
              onValueChange={setEventStatusFilter}
              options={[
                { value: "all", label: "All statuses" },
                { value: "published", label: "Published" },
                { value: "draft", label: "Draft" },
                { value: "completed", label: "Completed" },
                { value: "cancelled", label: "Cancelled" },
              ]}
              className="w-auto min-w-[145px]"
            />

            {access.isAdmin && (
              <AdminLinkButton href="/admin/events/new" variant="primary">
                Create event
              </AdminLinkButton>
            )}
          </div>

          <div className="mt-4">
            {filteredEvents.length === 0 ? (
              <AdminEmptyState
                title="No events match your filters"
                description="Create a new event or clear the search filter."
                action={
                  access.isAdmin ? (
                    <AdminLinkButton href="/admin/events/new" variant="primary">
                      Create event
                    </AdminLinkButton>
                  ) : undefined
                }
              />
            ) : (
              <AdminTableContainer ariaLabel="Branch events list">
                <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Event</th>
                      <th className="w-32 px-3 font-medium">Status</th>
                      <th className="w-48 px-3 font-medium">Attendance</th>
                      <th className="w-64 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {filteredEvents.map((ev) => {
                      const badge = getEventStatusBadge(ev.status);
                      const stat = statsMap.get(ev.id);
                      const regCount = stat?.total_registrations ?? 0;
                      const attCount = stat?.attended ?? 0;
                      const certReady = Math.max(
                        0,
                        attCount - (stat?.certificates_uploaded ?? 0)
                      );

                      let attendanceText = "Not open";
                      if (ev.status === "published") {
                        attendanceText = `${attCount} / ${ev.capacity ?? regCount} checked in`;
                      } else if (ev.status === "completed") {
                        attendanceText =
                          certReady > 0
                            ? `${certReady} certificates ready`
                            : `${stat?.certificates_uploaded ?? 0} certificates issued`;
                      } else if (ev.status === "cancelled") {
                        attendanceText = "Attendance closed";
                      }

                      return (
                        <tr key={ev.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {ev.title}
                            </p>
                            <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                              {formatCategoryLabel(ev.category)} ·{" "}
                              {formatAdminDate(ev.starts_at)}
                            </p>
                          </td>
                          <td className="px-3">
                            <AdminBadge tone={badge.tone}>
                              {badge.label}
                            </AdminBadge>
                          </td>
                          <td className="px-3 font-medium text-[#010318]">
                            {attendanceText}
                          </td>
                          <td className="px-4">
                            <div className="flex flex-wrap items-center gap-2">
                              {ev.status === "published" && (
                                <AdminButton
                                  variant="secondary"
                                  onClick={() => {
                                    setSelectedEventId(ev.id);
                                    setActiveTab("attendees");
                                  }}
                                >
                                  Attendees
                                </AdminButton>
                              )}
                              {ev.status === "completed" && (
                                <AdminButton
                                  variant="secondary"
                                  onClick={() => {
                                    setSelectedEventId(ev.id);
                                    setActiveTab("certificates");
                                  }}
                                >
                                  Issue PDFs
                                </AdminButton>
                              )}
                              {access.isAdmin && ev.status !== "cancelled" && (
                                <AdminLinkButton
                                  href={`/admin/events/${ev.id}/edit`}
                                  variant="secondary"
                                >
                                  Edit event
                                </AdminLinkButton>
                              )}
                              {access.isAdmin && ev.status === "draft" && (
                                <AdminButton
                                  variant="primary"
                                  disabled={busyEventId === ev.id}
                                  onClick={() =>
                                    handleQuickEventStatus(ev.id, "published")
                                  }
                                >
                                  {busyEventId === ev.id
                                    ? "Publishing..."
                                    : "Publish"}
                                </AdminButton>
                              )}
                              {(!access.isAdmin || ev.status === "cancelled") && (
                                <Link
                                  href={`/events/${ev.slug}`}
                                  target="_blank"
                                  className="inline-flex h-[34px] items-center rounded-[6px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#0917a9] hover:bg-[#f8fafc]"
                                >
                                  View event
                                </Link>
                              )}
                              {access.isAdmin && ev.status === "cancelled" && (
                                <AdminButton
                                  variant="danger"
                                  onClick={() => setPendingDeleteEvent(ev)}
                                >
                                  Delete
                                </AdminButton>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}
          </div>

          <p className="mt-3 text-[12px] font-medium text-[#595959]">
            {filteredEvents.length} event
            {filteredEvents.length === 1 ? "" : "s"} across all statuses
          </p>
        </AdminCard>
      )}

      {/* ── TAB 2: ATTENDEES & CHECK-IN ── */}
      {activeTab === "attendees" && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold text-[#010318]">
              Registration and attendance
            </h2>
            <AdminSelect
              size="sm"
              ariaLabel="Select event for attendance"
              value={selectedEventId}
              onValueChange={setSelectedEventId}
              placeholder="No events available"
              disabled={events.length === 0}
              options={events.map((ev) => ({
                value: ev.id,
                label: `${ev.title} (${ev.status})`,
              }))}
              className="min-w-[240px] sm:w-[280px]"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={attendeeSearch}
                onChange={(e) => setAttendeeSearch(e.target.value)}
                placeholder="Search by name or email"
                aria-label="Search attendees"
                className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <AdminSelect
              size="sm"
              variant="accent"
              ariaLabel="Filter by attendance state"
              value={attendanceFilter}
              onValueChange={(next) =>
                setAttendanceFilter(
                  next as "all" | "checked_in" | "not_checked_in"
                )
              }
              options={[
                { value: "all", label: "All attendance states" },
                { value: "checked_in", label: "Checked in" },
                { value: "not_checked_in", label: "Not checked in" },
              ]}
              className="w-auto min-w-[185px]"
            />
          </div>

          <div className="mt-4">
            {loadingRegs ? (
              <div className="py-10 text-center text-[13px] font-medium text-[#595959]">
                Loading attendees...
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <AdminEmptyState
                title="No attendees found"
                description="Registrations for the selected event will appear here for check-in."
              />
            ) : (
              <AdminTableContainer ariaLabel="Event attendees list">
                <table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Attendee</th>
                      <th className="px-3 font-medium">Certificate Name</th>
                      <th className="px-3 font-medium">Phone &amp; National ID</th>
                      <th className="w-32 px-3 font-medium">Registration</th>
                      <th className="w-36 px-3 font-medium">Attendance</th>
                      <th className="w-48 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {filteredRegistrations.map((reg) => {
                      const checkedIn = isRegistrationCheckedIn(reg);
                      const attendeePhone = reg.phone || reg.profiles?.phone || "—";
                      return (
                        <tr key={reg.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {reg.profiles?.full_name ?? "Attendee"}
                            </p>
                            <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                              {reg.profiles?.email ?? "—"}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-[#010318]">
                            {reg.certificate_name || reg.profiles?.full_name || "—"}
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-medium text-[#010318]">
                              {attendeePhone}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#595959]">
                              {reg.national_id ? `ID: ${reg.national_id}` : "No National ID"}
                            </p>
                          </td>
                          <td className="px-3 font-medium capitalize text-[#010318]">
                            {reg.status === "registered"
                              ? "Confirmed"
                              : reg.status}
                          </td>
                          <td className="px-3">
                            <AdminBadge tone={checkedIn ? "success" : "warning"}>
                              {checkedIn ? "Checked in" : "Not checked in"}
                            </AdminBadge>
                          </td>
                          <td className="px-4">
                            <div className="flex items-center gap-2">
                              <AdminButton
                                variant={checkedIn ? "secondary" : "primary"}
                                disabled={busyRegId === reg.id}
                                onClick={() => handleToggleCheckIn(reg)}
                              >
                                {busyRegId === reg.id
                                  ? "Saving..."
                                  : checkedIn
                                    ? "Check out"
                                    : "Check in"}
                              </AdminButton>
                              <AdminButton
                                variant="secondary"
                                onClick={() => {
                                  setManagingReg(reg);
                                  setManageStatus(
                                    reg.status as RegistrationStatus
                                  );
                                }}
                              >
                                Manage
                              </AdminButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}
          </div>
        </AdminCard>
      )}

      {/* ── TAB 3: CERTIFICATES ── */}
      {activeTab === "certificates" && (
        <div className="flex flex-col gap-4">
          <AdminCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[20px] font-bold text-[#010318]">
                Issue an attendee certificate
              </h2>
              <AdminSelect
                size="sm"
                ariaLabel="Select event for certificates"
                value={selectedEventId}
                onValueChange={setSelectedEventId}
                placeholder="No events available"
                disabled={events.length === 0}
                options={events.map((ev) => ({
                  value: ev.id,
                  label: `${ev.title} (${ev.status})`,
                }))}
                className="min-w-[240px] sm:w-[280px]"
              />
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="cert-recipient"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  Recipient
                </label>
                <AdminSelect
                  id="cert-recipient"
                  size="md"
                  value={certRecipientId}
                  onValueChange={setCertRecipientId}
                  disabled={registrations.length === 0}
                  placeholder="No registered attendees for this event"
                  options={registrations.map((r) => ({
                    value: r.user_id,
                    label: `${r.profiles?.full_name ?? "Attendee"} (${r.profiles?.email ?? r.user_id})${isRegistrationCheckedIn(r) ? " · Checked in" : ""}`,
                  }))}
                  className="mt-1.5"
                />
              </div>

              <div>
                <label
                  htmlFor="cert-file"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  Certificate PDF
                </label>
                <label
                  htmlFor="cert-file"
                  className="mt-1.5 flex h-[44px] w-full cursor-pointer items-center justify-between rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] transition-colors hover:border-[#0917a9]"
                >
                  <span className="flex items-center gap-2 truncate">
                    <FileText
                      className="h-4 w-4 shrink-0 text-[#0917a9]"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">
                      {certFile
                        ? `${certFile.name} (${(certFile.size / 1024 / 1024).toFixed(2)} MB)`
                        : "Choose a PDF certificate file (max 10 MB)..."}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0917a9]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Browse
                  </span>
                </label>
                <input
                  id="cert-file"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file && file.size > 10 * 1024 * 1024) {
                      toast({
                        variant: "error",
                        title: "File too large",
                        description: "Certificate PDFs must be 10 MB or smaller.",
                      });
                      return;
                    }
                    setCertFile(file);
                  }}
                />
              </div>

              <div>
                <span className="block text-[13px] font-semibold text-[#010318]">
                  Delivery
                </span>
                <div className="mt-1.5 flex h-[40px] items-center rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[13px] font-medium text-[#595959]">
                  In-app notification with a link to Certificates
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <AdminButton
                  variant="secondary"
                  onClick={() => setCertFile(null)}
                >
                  Cancel
                </AdminButton>
                <AdminButton
                  variant="primary"
                  disabled={!certRecipientId || !certFile || isIssuingCert}
                  onClick={() => setConfirmIssueOpen(true)}
                >
                  Issue certificate
                </AdminButton>
              </div>
            </div>
          </AdminCard>

          {/* Issued certificates table */}
          <AdminCard className="p-5">
            <h2 className="text-[18px] font-bold text-[#010318]">
              Issued certificates ({certificates.length})
            </h2>

            <div className="mt-3">
              {loadingCerts ? (
                <p className="py-6 text-center text-[13px] font-medium text-[#595959]">
                  Loading certificates...
                </p>
              ) : certificates.length === 0 ? (
                <AdminEmptyState
                  title="No certificates issued yet"
                  description="Upload a PDF above to issue a certificate for an attendee."
                />
              ) : (
                <AdminTableContainer ariaLabel="Issued event certificates">
                  <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                        <th className="px-4 font-medium">Recipient</th>
                        <th className="w-36 px-3 font-medium">Issued</th>
                        <th className="w-44 px-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {certificates.map((cert) => (
                        <tr key={cert.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {cert.recipient?.full_name ?? "Recipient"}
                            </p>
                            <p className="text-[12px] text-[#595959]">
                              {cert.recipient?.email ?? cert.user_id}
                            </p>
                          </td>
                          <td className="px-3 font-medium text-[#595959] whitespace-nowrap">
                            {formatAdminDate(cert.issued_at)}
                          </td>
                          <td className="px-4">
                            <div className="flex items-center gap-2">
                              <AdminButton
                                variant="secondary"
                                onClick={() =>
                                  handleDownloadCertificate(cert.file_url)
                                }
                              >
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                PDF
                              </AdminButton>
                              <AdminButton
                                variant="danger"
                                onClick={() => setPendingDeleteCert(cert)}
                              >
                                Delete
                              </AdminButton>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </AdminTableContainer>
              )}
            </div>
          </AdminCard>
        </div>
      )}

      {/* ── TAB 4: EVENT ANALYTICS ── */}
      {activeTab === "analytics" && (
        <AdminCard className="p-5">
          <h2 className="text-[20px] font-bold text-[#010318]">
            Event performance
          </h2>

          <div className="mt-4">
            {events.length === 0 ? (
              <AdminEmptyState
                title="No events to analyze"
                description="Event registration and attendance metrics will appear here."
              />
            ) : (
              <AdminTableContainer ariaLabel="Event performance analytics">
                <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Event</th>
                      <th className="w-28 px-3 font-medium">Registered</th>
                      <th className="w-28 px-3 font-medium">Checked in</th>
                      <th className="w-28 px-3 font-medium">Check-in %</th>
                      <th className="w-36 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {events.map((ev) => {
                      const stat = statsMap.get(ev.id);
                      const registered = stat?.total_registrations ?? 0;
                      const attended = stat?.attended ?? 0;
                      const rate =
                        registered > 0
                          ? Math.round((attended / registered) * 100)
                          : 0;

                      return (
                        <tr key={ev.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {ev.title}
                            </p>
                            <p className="mt-0.5 text-[12px] font-medium capitalize text-[#595959]">
                              {ev.status}
                            </p>
                          </td>
                          <td className="px-3 font-semibold text-[#010318]">
                            {registered}
                          </td>
                          <td className="px-3 font-semibold text-[#010318]">
                            {attended}
                          </td>
                          <td className="px-3 font-medium text-[#595959]">
                            {rate}%
                          </td>
                          <td className="px-4">
                            <AdminButton
                              variant="secondary"
                              onClick={() => setAnalyticsEvent(ev)}
                            >
                              View analytics
                            </AdminButton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}
          </div>
        </AdminCard>
      )}

      {/* Manage Registration Modal */}
      <AdminModal
        open={Boolean(managingReg)}
        onClose={() => setManagingReg(null)}
        title="Manage registration"
        description={
          managingReg
            ? `${managingReg.profiles?.full_name ?? "Attendee"} · ${managingReg.profiles?.email ?? ""}`
            : undefined
        }
        maxWidthClass="max-w-md"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPendingRemoveReg(managingReg)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove registration
            </button>
            <div className="flex items-center gap-2">
              <AdminButton
                variant="secondary"
                onClick={() => setManagingReg(null)}
              >
                Cancel
              </AdminButton>
              <AdminButton
                variant="primary"
                disabled={Boolean(busyRegId)}
                onClick={handleSaveRegStatus}
              >
                Save status
              </AdminButton>
            </div>
          </div>
        }
      >
        <div>
          <label
            htmlFor="manage-reg-status"
            className="block text-[13px] font-semibold text-[#010318]"
          >
            Registration status
          </label>
          <AdminSelect
            id="manage-reg-status"
            size="md"
            value={manageStatus}
            onValueChange={(next) =>
              setManageStatus(next as RegistrationStatus)
            }
            options={[
              { value: "registered", label: "Confirmed (registered)" },
              { value: "waitlisted", label: "Waitlisted" },
              { value: "cancelled", label: "Cancelled" },
            ]}
            className="mt-1.5"
          />
        </div>
      </AdminModal>

      {/* Confirm Registration Removal */}
      <AdminConfirmDialog
        open={Boolean(pendingRemoveReg)}
        onClose={() => setPendingRemoveReg(null)}
        onConfirm={handleConfirmRemoveRegistration}
        title="Confirm registration removal"
        description={
          pendingRemoveReg
            ? `Remove ${pendingRemoveReg.profiles?.full_name ?? "this attendee"} from ${selectedEvent?.title ?? "this event"}? Their attendance entry will also be removed.`
            : ""
        }
        confirmLabel="Remove registration"
        variant="danger"
        isLoading={isRemovingReg}
      />

      {/* Confirm Certificate Issuance */}
      <AdminConfirmDialog
        open={confirmIssueOpen}
        onClose={() => setConfirmIssueOpen(false)}
        onConfirm={handleConfirmIssueCertificate}
        title="Confirm certificate issuance"
        description={`Upload "${certFile?.name ?? "PDF"}" and issue a certificate to ${selectedRecipient?.profiles?.full_name ?? "the selected attendee"} for ${selectedEvent?.title ?? "this event"}? They will automatically receive an in-app notification.`}
        confirmLabel="Issue certificate"
        variant="primary"
        isLoading={isIssuingCert}
      />

      {/* Confirm Event Delete */}
      <AdminConfirmDialog
        open={Boolean(pendingDeleteEvent)}
        onClose={() => setPendingDeleteEvent(null)}
        onConfirm={handleConfirmDeleteEvent}
        title="Delete event"
        description={
          pendingDeleteEvent
            ? `Permanently delete "${pendingDeleteEvent.title}" along with its schedules, speakers, and registrations?`
            : ""
        }
        confirmLabel="Delete event"
        variant="danger"
        isLoading={isDeletingEvent}
      />

      {/* Confirm Certificate Delete */}
      <AdminConfirmDialog
        open={Boolean(pendingDeleteCert)}
        onClose={() => setPendingDeleteCert(null)}
        onConfirm={handleDeleteCertificate}
        title="Delete certificate"
        description={`Remove the issued certificate record for ${pendingDeleteCert?.recipient?.full_name ?? "this recipient"}?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeletingCert}
      />

      {/* Event Analytics Detail Modal */}
      <AdminModal
        open={Boolean(analyticsEvent)}
        onClose={() => setAnalyticsEvent(null)}
        title={analyticsEvent?.title ?? "Event analytics"}
        description={
          analyticsEvent
            ? `${formatCategoryLabel(analyticsEvent.category)} · ${formatAdminDate(analyticsEvent.starts_at)}`
            : undefined
        }
        footer={
          <>
            {analyticsEvent && (
              <AdminButton
                variant="primary"
                onClick={() => {
                  setSelectedEventId(analyticsEvent.id);
                  setAnalyticsEvent(null);
                  setActiveTab("attendees");
                }}
              >
                Open Attendees
              </AdminButton>
            )}
            <AdminButton
              variant="secondary"
              onClick={() => setAnalyticsEvent(null)}
            >
              Close
            </AdminButton>
          </>
        }
      >
        {analyticsEvent && (() => {
          const stat = statsMap.get(analyticsEvent.id);
          const registered = stat?.total_registrations ?? 0;
          const attended = stat?.attended ?? 0;
          const certs = stat?.certificates_uploaded ?? 0;
          const capacity = analyticsEvent.capacity;
          const checkInPct =
            registered > 0 ? Math.round((attended / registered) * 100) : 0;
          const fillPct =
            capacity && capacity > 0
              ? Math.min(100, Math.round((registered / capacity) * 100))
              : null;

          return (
            <div className="space-y-4 text-[13px]">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3">
                  <p className="text-[#595959]">Registered</p>
                  <p className="mt-0.5 text-[24px] font-bold text-[#010318]">
                    {registered}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3">
                  <p className="text-[#595959]">Checked in</p>
                  <p className="mt-0.5 text-[24px] font-bold text-[#0f592a]">
                    {attended}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3">
                  <p className="text-[#595959]">Certificates</p>
                  <p className="mt-0.5 text-[24px] font-bold text-[#0917a9]">
                    {certs}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex justify-between font-medium">
                  <span className="text-[#595959]">Attendance rate</span>
                  <span className="text-[#010318]">{checkInPct}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e7e9fe]">
                  <div
                    className="h-full rounded-full bg-[#0917a9]"
                    style={{ width: `${checkInPct}%` }}
                  />
                </div>
              </div>

              {fillPct !== null && (
                <div>
                  <div className="flex justify-between font-medium">
                    <span className="text-[#595959]">
                      Seat capacity ({registered} / {capacity})
                    </span>
                    <span className="text-[#010318]">{fillPct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#e7e9fe]">
                    <div
                      className="h-full rounded-full bg-[#0f592a]"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </AdminModal>
    </>
  );
}
