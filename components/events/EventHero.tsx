'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  Lock,
  MapPin,
  Share2,
  Video,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import EventRegistrationModal, {
  type EventRegistrationFormValues,
} from '@/components/events/EventRegistrationModal';
import NotificationsBell, {
  notifyBellRefresh,
} from '@/components/layout/NotificationsBell';
import MarkdownContent from '@/components/ui/MarkdownContent';
import { useToast } from '@/hooks/useToast';
import { getCurrentUser } from '@/services/auth.service';
import { updateMyProfile } from '@/services/profiles.service';
import {
  cancelMyEventRegistration,
  getEventMeetingLink,
  getMyEventRegistrations,
  registerForEvent,
  type EventDetails,
} from '@/services/events.service';
import type { EventMeetingLink } from '@/types/database.types';

type EventHeroProps = {
  event: EventDetails;
  routeId: string;
  userId: string | null;
  userProfile: { fullName: string; phone: string | null } | null;
  registration: { id: string; status: string; attended: boolean | null } | null;
  initialMeetingLink?: EventMeetingLink | null;
  registrationError: string | null;
  closesAt: number;
  isRegistrationClosed: boolean;
};

const COVER_FALLBACK = '/event/EventCover.jpg';
const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'Africa/Cairo' });
const TIME_FORMAT = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'Africa/Cairo' });

function isSafeImageSrc(src: string | null | undefined): src is string {
  return Boolean(src && /^(https?:\/\/|\/(?!\/))/.test(src.trim()));
}

function getSafeHttpUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

const EventHero = ({
  event,
  routeId,
  userId,
  userProfile,
  registration,
  initialMeetingLink = null,
  registrationError,
  closesAt,
  isRegistrationClosed,
}: EventHeroProps) => {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const actionLock = useRef(false);
  const [actionError, setActionError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [fetchedMeetingLink, setFetchedMeetingLink] =
    useState<EventMeetingLink | null>(null);
  const [optimisticRegistered, setOptimisticRegistered] = useState(false);
  const [optimisticCancelledId, setOptimisticCancelledId] = useState<
    string | null
  >(null);
  const [copiedMeeting, setCopiedMeeting] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [failedCover, setFailedCover] = useState<string | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const [expiredAt, setExpiredAt] = useState<number | null>(null);
  const isClosed = isRegistrationClosed || expiredAt === closesAt || !Number.isFinite(closesAt);
  const cover = event.cover_image_url?.trim() || COVER_FALLBACK;
  const isValidCover = isSafeImageSrc(cover);
  const coverSrc = !isValidCover || failedCover === cover ? COVER_FALLBACK : cover;
  // A staff-cancelled row is not an active registration: it must not show a
  // confirmation or offer cancellation again. Fall through to Register Now;
  // the database remains the arbiter (any rejection is shown, not hidden).
  const activeRegistration =
    registration?.status === 'cancelled' ||
    (registration && registration.id === optimisticCancelledId)
      ? null
      : registration;
  const isUserRegistered = Boolean(activeRegistration) || optimisticRegistered;
  const meetingLink = isUserRegistered
    ? (fetchedMeetingLink ?? initialMeetingLink)
    : null;
  const isOnlineEvent =
    Boolean(event.is_online) ||
    Boolean(meetingLink) ||
    /online|zoom|meet\.google|teams\.microsoft|webinar/i.test(
      event.location ?? ''
    );
  const mapUrl = isOnlineEvent ? null : getSafeHttpUrl(event.location_map_url);
  const safeMeetingUrl = getSafeHttpUrl(meetingLink?.meeting_url);
  const schedules = event.event_schedules ?? [];
  const speakers = event.event_speakers ?? [];
  const start = new Date(event.starts_at);
  const end = event.ends_at ? new Date(event.ends_at) : null;
  const isAttended = activeRegistration?.attended === true;
  const canCancel = activeRegistration?.attended === false;
  const buttonLabel = isPending ? 'Please wait…'
    : registrationError ? 'Registration Unavailable'
    : activeRegistration ? (canCancel ? 'Cancel Registration' : 'Registered')
    : optimisticRegistered ? 'Registered'
    : isClosed ? 'Registration Closed' : 'Register Now';

  useEffect(() => {
    if (isRegistrationClosed || !Number.isFinite(closesAt)) return;
    let timer: ReturnType<typeof setTimeout>;
    function checkDeadline() {
      const remaining = closesAt - Date.now();
      if (remaining < 0) setExpiredAt(closesAt);
      else timer = setTimeout(checkDeadline, Math.min(remaining + 1, 2147483647));
    }
    timer = setTimeout(checkDeadline, Math.max(0, Math.min(closesAt - Date.now() + 1, 2147483647)));
    return () => clearTimeout(timer);
  }, [closesAt, isRegistrationClosed]);

  useEffect(() => {
    if (!shareMessage) return;
    const timer = setTimeout(() => setShareMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [shareMessage]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: event.title, url });
          setShareMessage('Shared');
          return;
        } catch (error) {
          if (error instanceof Error && error.name === 'AbortError') return;
        }
      }
      await navigator.clipboard.writeText(url);
      setShareMessage('Link copied');
    } catch {
      setShareMessage('Unable to share link');
    }
  };

  const handleRegistration = () => {
    if (actionLock.current || isPending || registrationError || isAttended) return;
    if (activeRegistration ? !canCancel : isClosed || closesAt < Date.now()) return;
    if (!userId) {
      router.push('/login?next=' + encodeURIComponent('/events/' + encodeURIComponent(routeId)));
      return;
    }

    if (!activeRegistration) {
      setActionError('');
      setModalError('');
      setModalOpen(true);
      return;
    }

    actionLock.current = true;
    setActionError('');
    startTransition(async () => {
      try {
        const auth = await getCurrentUser();
        if (auth.error || auth.data?.id !== userId) {
          setActionError('Your session changed. Please try again.');
        } else {
          const result = await cancelMyEventRegistration(activeRegistration.id);
          if (result.error) setActionError(result.error.message);
          else {
            // RLS can reject a DELETE without returning an error (zero affected rows).
            const latest = await getMyEventRegistrations();
            if (latest.error) setActionError('Unable to confirm cancellation. Please refresh.');
            else if (latest.data.some((item) => item.id === activeRegistration.id)) {
              setActionError('Registration could not be cancelled.');
            } else {
              setOptimisticCancelledId(activeRegistration.id);
              setOptimisticRegistered(false);
              setFetchedMeetingLink(null);
              toast({
                variant: 'info',
                title: 'Registration cancelled',
                description: `You are no longer registered for ${event.title}.`,
              });
            }
          }
        }
      } catch {
        setActionError('Unable to update registration. Please try again.');
      } finally {
        startTransition(() => router.refresh());
        actionLock.current = false;
      }
    });
  };

  const handleSubmitRegistrationModal = (values: EventRegistrationFormValues) => {
    if (actionLock.current || isPending || !userId || isClosed || closesAt < Date.now()) {
      return;
    }

    actionLock.current = true;
    setModalError('');
    setActionError('');

    startTransition(async () => {
      try {
        const auth = await getCurrentUser();
        if (auth.error || auth.data?.id !== userId) {
          setModalError('Your session changed. Please refresh and try again.');
          return;
        }

        const result = await registerForEvent(event.id, {
          phone: values.phone,
          nationalId: values.nationalId,
          certificateName: values.certificateName,
        });

        if (result.error) {
          setModalError(result.error.message);
          return;
        }

        // Persist phone to profile if the user didn't have one saved yet.
        if (!userProfile?.phone?.trim() && values.phone.trim()) {
          void updateMyProfile({ phone: values.phone.trim() });
        }

        // Immediately unlock the online meeting link & refresh live notifications bell
        setOptimisticCancelledId(null);
        setOptimisticRegistered(true);
        let unlockedLink: EventMeetingLink | null = null;
        if (isOnlineEvent) {
          const linkRes = await getEventMeetingLink(event.id);
          if (!linkRes.error && linkRes.data) {
            unlockedLink = linkRes.data;
            setFetchedMeetingLink(linkRes.data);
          }
        }
        notifyBellRefresh();

        setModalOpen(false);
        toast({
          variant: 'success',
          title: "You're registered!",
          description: unlockedLink
            ? 'Your online meeting link is now unlocked and sent to your notifications.'
            : isOnlineEvent
              ? `Your spot for ${event.title} is confirmed. The meeting link will appear in your notifications once published.`
              : `Your spot for ${event.title} is confirmed.`,
        });
        startTransition(() => router.refresh());
      } catch {
        setModalError('Unable to complete registration. Please try again.');
      } finally {
        actionLock.current = false;
      }
    });
  };

  return (
    <div className="-mt-24 min-h-screen bg-gradient-to-b from-[#030B22] via-[#020818] to-[#02040A] pb-16 text-white sm:pb-20">
      <div className="mx-auto w-full">
        <section className="relative overflow-hidden border-b border-white/10 bg-[#020818]">
          <Image
            src={coverSrc}
            alt={event.title + ' cover'}
            unoptimized={coverSrc !== COVER_FALLBACK}
            onError={() => setFailedCover(cover)}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#030B22]/75 via-[#020818]/60 to-[#030B22]" />

          <div className="relative z-10 mx-auto flex min-h-[300px] max-w-6xl flex-col justify-between px-4 pb-10 pt-24 sm:min-h-[380px] sm:px-8 sm:pb-14 sm:pt-28 lg:px-12">
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/events"
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#060f28]/60 px-3.5 py-2 text-xs font-medium text-white/90 backdrop-blur-md transition hover:border-white/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Events
              </Link>

              <div className="flex items-center gap-2.5">
                {userId && (
                  <NotificationsBell
                    userId={userId}
                    buttonSizeClass="h-10 w-10"
                    surfaceClass="border-white/25 bg-[#060f28]/60 hover:border-white/40 hover:bg-white/15"
                  />
                )}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Share event"
                    onClick={handleShare}
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-[#060f28]/60 text-white/90 backdrop-blur-md transition hover:border-white/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {shareMessage && (
                    <span
                      role="status"
                      className="absolute right-0 top-full mt-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#060f28]/90 px-2.5 py-1 text-xs text-white shadow-lg backdrop-blur-md"
                    >
                      {shareMessage}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-10 max-w-3xl sm:mt-16">
              <p className="mb-3 inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-primary-yellow">
                <span className="h-px w-6 bg-primary-yellow" aria-hidden="true" />
                {event.category.charAt(0).toUpperCase() + event.category.slice(1)}
              </p>
              <h1 className="text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {event.title}
              </h1>
            </div>
          </div>
        </section>

        <div className="relative z-20 mx-auto -mt-4 grid max-w-6xl gap-6 px-4 sm:-mt-8 sm:gap-8 sm:px-8 lg:grid-cols-[1.45fr_0.85fr] lg:gap-10 lg:px-12">
          <div className="min-w-0 space-y-6 sm:space-y-8">
            {/*  Event Details   */}
            <article className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur-md sm:p-7">
              <h2 className="border-l-2 border-primary-blue pl-3 text-base font-semibold text-white sm:text-lg">
                About Event
              </h2>
              <MarkdownContent
                content={event.description}
                fallback="No description available."
                tone="dark"
                className="mt-4"
              />
            </article>
            {/*  Schedule */}
            {schedules.length > 0 && (
              <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:border-0 sm:bg-transparent sm:p-0">
                <h2 className="border-l-2 border-primary-yellow pl-3 text-lg font-semibold sm:text-xl">
                  Event Schedule
                </h2>
                <div className="mt-5 space-y-3 sm:mt-6 sm:space-y-4">
                  {schedules.map((item, index) => {
                    const isFirst = index === 0;
                    return (
                      <article
                        key={item.id}
                        className="group relative rounded-xl p-2 transition hover:bg-white/5"
                      >
                        {index !== schedules.length - 1 && (
                          <span
                            className={`absolute left-5 top-8 h-[calc(100%)] w-px transition ${isFirst
                              ? 'bg-primary-yellow/40 '
                              : 'bg-primary-blue/25 group-hover:bg-primary-blue/40'
                              }`}
                          />
                        )}
                        <div className="flex items-start gap-3 pl-9 pb-3 sm:gap-4 sm:pl-10 sm:pb-4">
                          <span
                            className={`absolute left-2 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border transition ${isFirst
                              ? 'border-primary-yellow bg-primary-yellow/10 animate-pulse motion-reduce:animate-none'
                              : 'border-primary-blue/60 bg-gradient-secondary group-hover:border-primary-blue/80'
                              }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full transition ${isFirst
                                ? 'bg-primary-yellow'
                                : 'bg-primary-blue group-hover:bg-primary-blue/80'
                                }`}
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide transition ${isFirst
                                ? 'text-primary-yellow'
                                : 'text-blue-300 group-hover:text-blue-200'
                                }`}
                            >
                              <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {item.time_label}
                            </p>
                            <div>
                              <h3 className="mt-1.5 text-sm font-semibold text-white sm:mt-2 sm:text-base">
                                {item.title}
                              </h3>
                              {item.details && (
                                <p className="mt-1 text-xs leading-relaxed text-white/60 transition group-hover:text-white/75 sm:text-sm">
                                  {item.details}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
            {/* Speakers */}
            {speakers.length > 0 && (
              <section>
                <h2 className="border-l-2 border-primary-yellow pl-3 text-lg font-semibold sm:text-xl">
                  Speakers
                </h2>
                <div className="mt-4 grid gap-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-4">
                  {speakers.map((speaker) => {
                    const avatarSrc =
                      isSafeImageSrc(speaker.avatar_url) && !failedAvatars[speaker.id]
                        ? speaker.avatar_url.trim()
                        : null;
                    const linkedinUrl = getSafeHttpUrl(speaker.linkedin_url);
                    const cardContent = (
                      <div className="flex items-center gap-4 text-left sm:flex-col sm:text-center">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-blue/20 text-sm font-bold text-white sm:mx-auto">
                          {avatarSrc ? (
                            <Image
                              src={avatarSrc}
                              alt={speaker.name}
                              width={56}
                              height={56}
                              unoptimized={avatarSrc.startsWith('http')}
                              onError={() =>
                                setFailedAvatars((prev) => ({ ...prev, [speaker.id]: true }))
                              }
                              className="h-full w-full object-cover object-center transition group-hover:scale-105"
                            />
                          ) : (
                            <span>{getInitials(speaker.name)}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-white sm:mt-3 sm:text-base">
                            {speaker.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-white/65 transition group-hover:text-white/80 sm:mt-1 sm:text-sm">
                            {speaker.role}
                          </p>
                          {speaker.bio && (
                            <p className="mt-1.5 text-xs leading-relaxed text-white/50 line-clamp-2 sm:mt-2">
                              {speaker.bio}
                            </p>
                          )}
                        </div>
                      </div>
                    );

                    return (
                      <article
                        key={speaker.id}
                        className="group rounded-2xl border border-white/12 bg-white/[0.04] p-4 backdrop-blur-md transition hover:border-primary-blue/50 hover:bg-white/[0.07] sm:px-5 sm:py-6"
                      >
                        {linkedinUrl ? (
                          <a
                            href={linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block"
                          >
                            {cardContent}
                          </a>
                        ) : (
                          cardContent
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
          {/* // Sidebar — shown first on mobile so Date/Time/Location + Register CTA are immediately accessible // */}
          <aside className="order-first h-fit rounded-2xl border border-white/12 bg-[#060f28]/90 p-5 shadow-xl backdrop-blur-md sm:p-6 lg:sticky lg:top-28 lg:order-last">
            <div className="space-y-4 sm:space-y-6">
              <div className="flex items-center gap-3.5 sm:items-start sm:gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] sm:h-12 sm:w-12">
                  <CalendarDays className="h-5 w-5 text-blue-400" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-white/55 sm:text-sm">Date</p>
                  <p className="mt-0.5 text-sm font-medium leading-snug text-white sm:text-base">
                    {DATE_FORMAT.format(start)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 sm:items-start sm:gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] sm:h-12 sm:w-12">
                  <Clock3 className="h-5 w-5 text-blue-400" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-white/55 sm:text-sm">Time</p>
                  <p className="mt-0.5 text-sm font-medium leading-snug text-white sm:text-base">
                    {TIME_FORMAT.format(start)}{end && ' – ' + TIME_FORMAT.format(end)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 sm:items-start sm:gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] sm:h-12 sm:w-12">
                  {isOnlineEvent ? (
                    <Video className="h-5 w-5 text-primary-yellow" aria-hidden="true" />
                  ) : (
                    <MapPin className="h-5 w-5 text-blue-400" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-white/55 sm:text-sm">
                    {isOnlineEvent ? 'Format' : 'Location'}
                  </p>
                  <p className="mt-0.5 text-sm font-medium leading-snug text-white sm:text-base">
                    {isOnlineEvent
                      ? event.location && !/^https?:\/\//i.test(event.location.trim())
                        ? event.location
                        : 'Online Event'
                      : event.location || 'To be announced'}
                  </p>
                </div>
              </div>
            </div>

            {/* Protected Online Meeting Access (only unlocked after registration) */}
            {isOnlineEvent && (
              <div className="mt-5 rounded-xl border border-white/12 bg-white/[0.04] p-4 sm:mt-6">
                {isUserRegistered ? (
                  safeMeetingUrl ? (
                    <div className="space-y-3">
                      <div className="border-l-2 border-emerald-400 pl-3">
                        <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
                          {meetingLink?.meeting_platform?.trim() ||
                            'Online Meeting Link Unlocked'}
                        </p>
                        <p className="mt-0.5 text-xs text-white/70">
                          Also saved in your Notifications bell for quick access.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={safeMeetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-blue-cta px-4 py-2 text-xs font-semibold text-white shadow-md shadow-primary-blue/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue sm:text-sm"
                        >
                          <Video className="h-4 w-4" aria-hidden="true" />
                          Join Meeting
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(safeMeetingUrl);
                              setCopiedMeeting(true);
                              if (copyTimerRef.current) {
                                clearTimeout(copyTimerRef.current);
                              }
                              copyTimerRef.current = setTimeout(
                                () => setCopiedMeeting(false),
                                2000
                              );
                            } catch {
                              toast({
                                variant: 'error',
                                title: "Couldn't copy link",
                              });
                            }
                          }}
                          aria-label="Copy meeting link"
                          className="inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white/85 transition hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                        >
                          {copiedMeeting ? (
                            <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <Copy className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {meetingLink?.meeting_notes?.trim() && (
                        <p className="border-t border-white/10 pt-2.5 text-xs leading-relaxed text-white/75">
                          {meetingLink.meeting_notes.trim()}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="border-l-2 border-primary-yellow/80 pl-3">
                      <p className="text-xs font-semibold text-primary-yellow">
                        Meeting link coming soon
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-white/65">
                        You&apos;re registered! The meeting link will unlock here
                        and arrive in your Notifications as soon as organizers
                        publish it.
                      </p>
                    </div>
                  )
                ) : (
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary-yellow/35 bg-primary-yellow/10 text-primary-yellow"
                    >
                      <Lock className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">
                        Meeting link locked
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-white/60">
                        Register below to unlock the private online meeting link
                        and receive it in your notifications.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {mapUrl && (
              <div className="mt-5 flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:mt-6 sm:h-28">
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/15 bg-black/50 px-5 py-2 text-sm font-medium text-white transition hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                >
                  <MapPin className="h-4 w-4 text-blue-400" aria-hidden="true" />
                  View on Google Maps
                  <ExternalLink className="h-3.5 w-3.5 text-white/70" aria-hidden="true" />
                </a>
              </div>
            )}

            <div className="mt-5 border-t border-white/10 pt-5 sm:mt-6">
              <div className="flex items-baseline justify-between">
                <p className="text-sm text-white/65">Registration</p>
                <p className="text-base font-bold text-white">Free</p>
              </div>

              <div className="relative mt-4">
                {activeRegistration && !isAttended && (
                  <p role="status" className="mb-2.5 text-center text-sm font-medium text-emerald-300">
                    {activeRegistration.status === 'registered' ? 'Registered ✓'
                      : activeRegistration.status === 'waitlisted' ? 'Waitlisted' : 'Registration ' + activeRegistration.status}
                  </p>
                )}
                {isAttended ? (
                  <p role="status" className="w-full rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-semibold sm:text-base">
                    Attended ✓
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleRegistration}
                    disabled={isPending || !!registrationError || (activeRegistration ? !canCancel : isClosed)}
                    aria-busy={isPending}
                    className="min-h-[48px] w-full cursor-pointer rounded-xl bg-gradient-yellow-cta px-4 py-3 text-sm font-semibold text-black transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                  >
                    {buttonLabel}
                  </button>
                )}
                {(registrationError || actionError) && (
                  <p role="alert" className="mt-2.5 text-sm text-red-300">
                    {registrationError || actionError}
                  </p>
                )}
                {activeRegistration && activeRegistration.attended === null && (
                  <p className="mt-2 text-sm text-white/70">Attendance unavailable. Refresh before cancelling.</p>
                )}
              </div>

              <p className="mt-4 text-center text-xs text-white/45 sm:mt-5 sm:text-sm">
                {event.capacity === null ? 'Unlimited spots' : `Capacity: ${event.capacity} spots`}
              </p>
            </div>
          </aside>
        </div>
      </div>

      <EventRegistrationModal
        key={modalOpen ? 'open' : 'closed'}
        open={modalOpen}
        eventTitle={event.title}
        existingPhone={userProfile?.phone ?? null}
        defaultCertificateName={userProfile?.fullName ?? ''}
        isSubmitting={isPending}
        submitError={modalError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitRegistrationModal}
      />
    </div>
  );
};

export default EventHero;
