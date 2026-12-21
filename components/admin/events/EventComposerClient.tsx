"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Globe, Plus, Trash2, Upload } from "lucide-react";
import {
  createEvent,
  createEventSchedule,
  createEventSpeaker,
  deleteEventSchedule,
  deleteEventSpeaker,
  updateEvent,
} from "@/services/events.service";
import { uploadSiteMedia } from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  AppRole,
  Committee,
  EventCategory,
  EventRow,
  EventSchedule,
  EventSpeaker,
  EventStatus,
} from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminPageHeader,
  AdminSelect,
} from "@/components/admin/ui/AdminPrimitives";

interface ScheduleDraft {
  tempId: string;
  time_label: string;
  title: string;
  details: string;
}

interface SpeakerDraft {
  tempId: string;
  name: string;
  role: string;
  bio: string;
  avatar_url: string;
  linkedin_url: string;
  uploading?: boolean;
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toTimeInput(iso: string | null | undefined, fallback: string): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function EventComposerClient({
  role,
  committees = [],
  existingEvent,
  existingSchedules = [],
  existingSpeakers = [],
}: {
  role: AppRole | null;
  committees?: Committee[];
  existingEvent?: EventRow | null;
  existingSchedules?: EventSchedule[];
  existingSpeakers?: EventSpeaker[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEditing = Boolean(existingEvent);

  // Event details
  const [title, setTitle] = useState(existingEvent?.title ?? "");
  const [slug, setSlug] = useState(existingEvent?.slug ?? "");
  const [slugEditedManually, setSlugEditedManually] = useState(
    Boolean(existingEvent?.slug)
  );
  const [category, setCategory] = useState<EventCategory>(
    (existingEvent?.category as EventCategory) ?? "workshop"
  );
  const [committeeId, setCommitteeId] = useState(
    existingEvent?.committee_id ?? ""
  );
  const [locationMode, setLocationMode] = useState<"offline" | "online">(
    existingEvent?.location && /online|zoom|meet/i.test(existingEvent.location)
      ? "online"
      : "offline"
  );
  const [location, setLocation] = useState(existingEvent?.location ?? "");
  const [locationMapUrl, setLocationMapUrl] = useState(
    existingEvent?.location_map_url ?? ""
  );
  const [capacity, setCapacity] = useState(
    existingEvent?.capacity ? String(existingEvent.capacity) : ""
  );
  const [coverImageUrl, setCoverImageUrl] = useState(
    existingEvent?.cover_image_url ?? ""
  );
  const [uploadingCover, setUploadingCover] = useState(false);

  // Date & time
  const [eventDate, setEventDate] = useState(
    toDateInput(existingEvent?.starts_at)
  );
  const [startTime, setStartTime] = useState(
    toTimeInput(existingEvent?.starts_at, "10:00")
  );
  const [endTime, setEndTime] = useState(
    toTimeInput(existingEvent?.ends_at, "14:00")
  );
  const [deadlineDate, setDeadlineDate] = useState(
    toDateInput(existingEvent?.registration_deadline)
  );
  const [deadlineTime, setDeadlineTime] = useState(
    toTimeInput(existingEvent?.registration_deadline, "23:59")
  );

  // Description
  const [description, setDescription] = useState(
    existingEvent?.description ?? ""
  );

  // Schedules
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(
    existingSchedules.map((s) => ({
      tempId: s.id,
      time_label: s.time_label,
      title: s.title,
      details: s.details ?? "",
    }))
  );

  // Speakers
  const [speakers, setSpeakers] = useState<SpeakerDraft[]>(
    existingSpeakers.length > 0
      ? existingSpeakers.map((sp) => ({
          tempId: sp.id,
          name: sp.name,
          role: sp.role,
          bio: sp.bio ?? "",
          avatar_url: sp.avatar_url ?? "",
          linkedin_url: sp.linkedin_url ?? "",
        }))
      : [
          {
            tempId: "speaker-initial",
            name: "",
            role: "",
            bio: "",
            avatar_url: "",
            linkedin_url: "",
          },
        ]
  );

  const [isSaving, setIsSaving] = useState(false);

  const handleCoverUpload = async (file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Image too large",
        description: "Cover images must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingCover(true);
    try {
      const res = await uploadSiteMedia("events", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Cover upload failed",
          description: res.error.message,
        });
        return;
      }
      setCoverImageUrl(res.data.publicUrl);
      toast({
        variant: "success",
        title: "Cover image uploaded",
      });
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSpeakerPhotoUpload = async (tempId: string, file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Photo too large",
        description: "Speaker photos must be 5 MB or smaller.",
      });
      return;
    }

    setSpeakers((prev) =>
      prev.map((s) => (s.tempId === tempId ? { ...s, uploading: true } : s))
    );
    try {
      const res = await uploadSiteMedia("speakers", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Photo upload failed",
          description: res.error.message,
        });
        return;
      }
      setSpeakers((prev) =>
        prev.map((s) =>
          s.tempId === tempId
            ? { ...s, avatar_url: res.data.publicUrl, uploading: false }
            : s
        )
      );
    } finally {
      setSpeakers((prev) =>
        prev.map((s) => (s.tempId === tempId ? { ...s, uploading: false } : s))
      );
    }
  };

  const handleSave = async (targetStatus: EventStatus) => {
    if (isSaving) return;

    const cleanTitle = title.trim();
    const cleanSlug = (slug.trim() || slugifyTitle(cleanTitle)).toLowerCase();
    if (!cleanTitle || !cleanSlug || !eventDate || !startTime) {
      toast({
        variant: "error",
        title: "Missing required fields",
        description:
          "Please fill in the event title, schedule date, and start time.",
      });
      return;
    }

    const cleanMapUrl = locationMapUrl.trim();
    if (cleanMapUrl && !/^https?:\/\//i.test(cleanMapUrl)) {
      toast({
        variant: "error",
        title: "Invalid Google Maps URL",
        description: "Maps link must start with https:// or http://.",
      });
      return;
    }

    const startsAtIso = new Date(
      `${eventDate}T${startTime}:00+02:00`
    ).toISOString();
    const endsAtIso = endTime
      ? new Date(`${eventDate}T${endTime}:00+02:00`).toISOString()
      : null;
    const deadlineIso = deadlineDate
      ? new Date(
          `${deadlineDate}T${deadlineTime || "23:59"}:00+02:00`
        ).toISOString()
      : null;
    const parsedCapacity = capacity.trim() ? Number(capacity) : null;

    setIsSaving(true);
    try {
      const payload: Parameters<typeof createEvent>[0] = {
        title: cleanTitle,
        slug: cleanSlug,
        category,
        location: location.trim() || (locationMode === "online" ? "Online" : null),
        location_map_url: cleanMapUrl || null,
        capacity:
          parsedCapacity && !Number.isNaN(parsedCapacity) && parsedCapacity > 0
            ? parsedCapacity
            : null,
        cover_image_url: coverImageUrl.trim() || null,
        starts_at: startsAtIso,
        ends_at: endsAtIso,
        registration_deadline: deadlineIso,
        description: description.trim() || null,
        status: targetStatus,
      };

      // Only send committee_id when selected or when updating an event that already
      // exposes the column, so saving branch-wide events stays safe prior to migration.
      if (committeeId || (existingEvent && "committee_id" in existingEvent)) {
        payload.committee_id = committeeId || null;
      }

      const saveRes =
        isEditing && existingEvent
          ? await updateEvent(existingEvent.id, payload)
          : await createEvent(payload);

      if (saveRes.error) {
        toast({
          variant: "error",
          title: isEditing ? "Couldn't update event" : "Couldn't create event",
          description: saveRes.error.message,
        });
        return;
      }

      const eventId = saveRes.data.id;

      // Sync schedules (replace existing rows cleanly)
      if (isEditing && existingSchedules.length > 0) {
        await Promise.all(
          existingSchedules.map((s) => deleteEventSchedule(s.id))
        );
      }
      const validSchedules = schedules.filter(
        (s) => s.time_label.trim() && s.title.trim()
      );
      for (let i = 0; i < validSchedules.length; i += 1) {
        const s = validSchedules[i];
        await createEventSchedule({
          event_id: eventId,
          time_label: s.time_label.trim(),
          title: s.title.trim(),
          details: s.details.trim() || null,
          sort_order: i + 1,
        });
      }

      // Sync speakers
      if (isEditing && existingSpeakers.length > 0) {
        await Promise.all(
          existingSpeakers.map((sp) => deleteEventSpeaker(sp.id))
        );
      }
      const validSpeakers = speakers.filter((sp) => sp.name.trim());
      for (let i = 0; i < validSpeakers.length; i += 1) {
        const sp = validSpeakers[i];
        const cleanLinkedin = sp.linkedin_url.trim();
        await createEventSpeaker({
          event_id: eventId,
          name: sp.name.trim(),
          role: sp.role.trim() || "Speaker",
          bio: sp.bio.trim() || null,
          avatar_url: sp.avatar_url.trim() || null,
          linkedin_url:
            cleanLinkedin && /^https?:\/\//i.test(cleanLinkedin)
              ? cleanLinkedin
              : null,
          sort_order: i + 1,
        });
      }

      toast({
        variant: "success",
        title:
          targetStatus === "published"
            ? isEditing
              ? "Event updated and published"
              : "Event published"
            : isEditing
              ? "Event draft saved"
              : "Event saved as draft",
        description: saveRes.data.title,
      });
      router.push("/admin/events");
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={isEditing ? "Edit Event" : "Create New Event"}
        subtitle="Add the information visitors will see on the public event page."
        backHref="/admin/events"
        backLabel="Events Hub"
        role={role}
        rightSlot={
          <span className="hidden text-[12px] font-medium text-[#595959] sm:inline">
            * Required fields
          </span>
        }
      />

      {/* Section 1: Event details */}
      <AdminCard className="p-5">
        <h2 className="text-[18px] font-bold text-[#010318]">Event details</h2>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Cover image upload */}
          <div>
            <span className="block text-[13px] font-semibold text-[#010318]">
              Cover image
            </span>
            <label
              htmlFor="event-cover-file"
              className="mt-1.5 flex h-[210px] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[10px] border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-4 text-center transition-colors hover:border-[#0917a9]"
            >
              {coverImageUrl ? (
                <div className="relative h-full w-full">
                  <Image
                    src={coverImageUrl}
                    alt="Event cover preview"
                    fill
                    unoptimized
                    className="rounded-[6px] object-cover"
                  />
                </div>
              ) : (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e7e9fe] text-[#0917a9]">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-[13px] font-medium text-[#010318]">
                    {uploadingCover ? (
                      "Uploading image..."
                    ) : (
                      <>
                        Drag and drop or{" "}
                        <span className="font-semibold text-[#0917a9]">
                          Browse files
                        </span>
                      </>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#595959]">
                    JPG, PNG, or WebP · 16:9 recommended
                  </p>
                </>
              )}
            </label>
            <input
              id="event-cover-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) =>
                void handleCoverUpload(e.target.files?.[0] ?? null)
              }
            />
            {coverImageUrl && (
              <button
                type="button"
                onClick={() => setCoverImageUrl("")}
                className="mt-1.5 cursor-pointer text-[12px] font-medium text-[#991b1b] hover:underline"
              >
                Remove cover image
              </button>
            )}
          </div>

          {/* Right fields */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="event-title"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  Event title *
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!slugEditedManually) {
                      setSlug(slugifyTitle(nextTitle));
                    }
                  }}
                  placeholder="Enter event title"
                  className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="event-slug"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  URL slug *
                </label>
                <input
                  id="event-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="auto-generated-from-title"
                  className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-semibold text-[#010318]">
                Category *
              </span>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    { value: "workshop", label: "Workshop" },
                    { value: "competition", label: "Hackathon / Competition" },
                    { value: "event", label: "Event / Session" },
                  ] as const
                ).map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex h-[40px] cursor-pointer items-center gap-2.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors ${
                      category === opt.value
                        ? "border-[#0917a9] bg-[#e7e9fe]/50 text-[#0917a9]"
                        : "border-[#e2e8f0] bg-white text-[#010318] hover:bg-[#f8fafc]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="event-category"
                      value={opt.value}
                      checked={category === opt.value}
                      onChange={() => setCategory(opt.value)}
                      className="accent-[#0917a9]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <AdminSelect
                id="event-committee"
                label="Organizing committee"
                size="md"
                value={committeeId}
                onValueChange={setCommitteeId}
                options={[
                  { value: "", label: "Branch-wide (All committees)" },
                  ...committees.map((c) => ({
                    value: c.id,
                    label:
                      c.full_name &&
                      c.full_name.trim().toLowerCase() !==
                        c.name.trim().toLowerCase()
                        ? `${c.name} — ${c.full_name}`
                        : c.name,
                  })),
                ]}
                helperText="Optional. Used to filter events by committee on the public Events page."
              />
            </div>

            <div>
              <span className="block text-[13px] font-semibold text-[#010318]">
                Location *
              </span>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[160px_minmax(0,1fr)]">
                <AdminSelect
                  size="md"
                  ariaLabel="Event format"
                  value={locationMode}
                  onValueChange={(next) =>
                    setLocationMode(next as "offline" | "online")
                  }
                  options={[
                    { value: "offline", label: "Offline" },
                    { value: "online", label: "Online" },
                  ]}
                />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter a venue address or meeting link"
                  aria-label="Venue address or meeting link"
                  className="h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
              <div>
                <label
                  htmlFor="event-map-url"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  Google Maps link{" "}
                  <span className="font-normal text-[#595959]">Optional</span>
                </label>
                <input
                  id="event-map-url"
                  type="url"
                  value={locationMapUrl}
                  onChange={(e) => setLocationMapUrl(e.target.value)}
                  placeholder="https://maps.google.com/?q=..."
                  className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="event-capacity"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  Seat capacity{" "}
                  <span className="font-normal text-[#595959]">Optional</span>
                </label>
                <input
                  id="event-capacity"
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="Unlimited"
                  className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Section 2: Date & time */}
      <AdminCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-bold text-[#010318]">Date &amp; time</h2>
          <AdminBadge tone="primary" className="gap-1.5">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            Cairo time (UTC+02:00)
          </AdminBadge>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <span className="block text-[13px] font-semibold text-[#010318]">
              Event schedule *
            </span>
            <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="date"
                required
                aria-label="Event date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="h-[40px] rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
              <input
                type="time"
                required
                aria-label="Start time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-[40px] rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
              <input
                type="time"
                aria-label="End time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-[40px] rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-[13px] font-semibold text-[#010318]">
              Registration deadline
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              <input
                type="date"
                aria-label="Registration deadline date"
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="h-[40px] rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
              <input
                type="time"
                aria-label="Registration deadline time"
                value={deadlineTime}
                onChange={(e) => setDeadlineTime(e.target.value)}
                className="h-[40px] rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>
          </div>
        </div>
      </AdminCard>

      {/* Section 3: Description */}
      <AdminCard className="p-5">
        <label
          htmlFor="event-description"
          className="block text-[18px] font-bold text-[#010318]"
        >
          Description *
        </label>
        <textarea
          id="event-description"
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what attendees will learn or do at the event."
          className="mt-3 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-3 text-[13px] leading-relaxed text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
        />
      </AdminCard>

      {/* Section 4: Event Schedule (Agenda) */}
      <AdminCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-[#010318]">
              Event agenda
            </h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Add timeline sessions displayed on the public event details page.
            </p>
          </div>
          <AdminButton
            variant="secondary"
            onClick={() =>
              setSchedules((prev) => [
                ...prev,
                {
                  tempId: `sched-${Date.now()}`,
                  time_label: "",
                  title: "",
                  details: "",
                },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add session
          </AdminButton>
        </div>

        {schedules.length > 0 && (
          <div className="mt-4 space-y-3">
            {schedules.map((item) => (
              <div
                key={item.tempId}
                className="grid grid-cols-1 gap-2.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3 md:grid-cols-[140px_1fr_1.2fr_auto]"
              >
                <input
                  type="text"
                  value={item.time_label}
                  onChange={(e) =>
                    setSchedules((prev) =>
                      prev.map((s) =>
                        s.tempId === item.tempId
                          ? { ...s, time_label: e.target.value }
                          : s
                      )
                    )
                  }
                  placeholder="Start time"
                  aria-label="Session time"
                  className="h-[38px] rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318]"
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    setSchedules((prev) =>
                      prev.map((s) =>
                        s.tempId === item.tempId
                          ? { ...s, title: e.target.value }
                          : s
                      )
                    )
                  }
                  placeholder="Session title"
                  aria-label="Session title"
                  className="h-[38px] rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318]"
                />
                <input
                  type="text"
                  value={item.details}
                  onChange={(e) =>
                    setSchedules((prev) =>
                      prev.map((s) =>
                        s.tempId === item.tempId
                          ? { ...s, details: e.target.value }
                          : s
                      )
                    )
                  }
                  placeholder="Short description (optional)"
                  aria-label="Session details"
                  className="h-[38px] rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318]"
                />
                <button
                  type="button"
                  aria-label="Remove session"
                  onClick={() =>
                    setSchedules((prev) =>
                      prev.filter((s) => s.tempId !== item.tempId)
                    )
                  }
                  className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[7px] border border-[#e2e8f0] bg-white text-[#991b1b] hover:bg-[#fef2f2]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </AdminCard>

      {/* Section 5: Speakers */}
      <AdminCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-[#010318]">Speakers</h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Add a name, role, and photo for each speaker.
            </p>
          </div>
          <AdminButton
            variant="secondary"
            onClick={() =>
              setSpeakers((prev) => [
                ...prev,
                {
                  tempId: `sp-${Date.now()}`,
                  name: "",
                  role: "",
                  bio: "",
                  avatar_url: "",
                  linkedin_url: "",
                },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add speaker
          </AdminButton>
        </div>

        <div className="mt-4 space-y-3">
          {speakers.map((sp) => (
            <div
              key={sp.tempId}
              className="grid grid-cols-1 gap-3 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3 md:grid-cols-[1fr_1fr_200px_auto]"
            >
              <div>
                <label className="block text-[12px] font-semibold text-[#010318]">
                  Speaker name
                </label>
                <input
                  type="text"
                  value={sp.name}
                  onChange={(e) =>
                    setSpeakers((prev) =>
                      prev.map((item) =>
                        item.tempId === sp.tempId
                          ? { ...item, name: e.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="Enter full name"
                  className="mt-1 h-[38px] w-full rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#010318]">
                  Role / Title
                </label>
                <input
                  type="text"
                  value={sp.role}
                  onChange={(e) =>
                    setSpeakers((prev) =>
                      prev.map((item) =>
                        item.tempId === sp.tempId
                          ? { ...item, role: e.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="Enter role or title"
                  className="mt-1 h-[38px] w-full rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <span className="block text-[12px] font-semibold text-[#010318]">
                  Speaker photo
                </span>
                <label className="mt-1 flex h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-[7px] border border-dashed border-[#cbd5e1] bg-white px-3 text-[12px] font-semibold text-[#0917a9] hover:border-[#0917a9]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {sp.uploading
                    ? "Uploading..."
                    : sp.avatar_url
                      ? "Photo uploaded"
                      : "Upload photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      void handleSpeakerPhotoUpload(
                        sp.tempId,
                        e.target.files?.[0] ?? null
                      )
                    }
                  />
                </label>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  aria-label="Remove speaker"
                  onClick={() =>
                    setSpeakers((prev) =>
                      prev.filter((item) => item.tempId !== sp.tempId)
                    )
                  }
                  className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[7px] border border-[#e2e8f0] bg-white text-[#991b1b] hover:bg-[#fef2f2]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </AdminCard>

      {/* Bottom Publish Action Bar */}
      <AdminCard className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <p className="text-[14px] font-bold text-[#010318]">
            Publish to the public event page
          </p>
          <p className="text-[12px] font-medium text-[#595959]">
            Visitors can see your event as soon as it&apos;s published.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEditing && existingEvent?.status === "published" && (
            <AdminButton
              variant="secondary"
              disabled={isSaving}
              onClick={() => handleSave("completed")}
            >
              Mark Completed
            </AdminButton>
          )}
          <AdminButton
            variant="secondary"
            disabled={isSaving}
            onClick={() => handleSave("draft")}
          >
            {isSaving ? "Saving..." : "Draft"}
          </AdminButton>
          <AdminButton
            variant="primary"
            disabled={isSaving}
            onClick={() => handleSave("published")}
          >
            {isSaving
              ? "Saving..."
              : isEditing
                ? "Save & Publish"
                : "Publish Event"}
          </AdminButton>
        </div>
      </AdminCard>
    </>
  );
}
