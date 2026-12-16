'use client';

import Image from 'next/image';
import { ArrowLeft, CalendarDays, Clock3, MapPin, Share2 } from 'lucide-react';
import { scheduleData, speakers } from '@/data/eventScheduleData';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { getCurrentUser } from '@/services/auth.service';
import { cancelMyEventRegistration, getMyEventRegistrations, registerForEvent } from '@/services/events.service';
import type { EventRow } from '@/types/database.types';

type EventHeroProps = {
  event: EventRow;
  routeId: string;
  userId: string | null;
  registration: { id: string; status: string; attended: boolean | null } | null;
  registrationError: string | null;
  closesAt: number;
  isRegistrationClosed: boolean;
};

const COVER_FALLBACK = '/event/EventCover.jpg';
const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'Africa/Cairo' });
const TIME_FORMAT = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'Africa/Cairo' });

const EventHero = ({
  event, routeId, userId, registration, registrationError, closesAt, isRegistrationClosed,
}: EventHeroProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const actionLock = useRef(false);
  const [actionError, setActionError] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [failedCover, setFailedCover] = useState<string | null>(null);
  const [expiredAt, setExpiredAt] = useState<number | null>(null);
  const isClosed = isRegistrationClosed || expiredAt === closesAt || !Number.isFinite(closesAt);
  const cover = event.cover_image_url?.trim() || COVER_FALLBACK;
  const isValidCover = /^(https?:\/\/|\/(?!\/))/.test(cover);
  const coverSrc = !isValidCover || failedCover === cover ? COVER_FALLBACK : cover;
  const start = new Date(event.starts_at);
  const end = event.ends_at ? new Date(event.ends_at) : null;
  // A staff-cancelled row is not an active registration: it must not show a
  // confirmation or offer cancellation again. Fall through to Register Now;
  // the database remains the arbiter (any rejection is shown, not hidden).
  const activeRegistration = registration?.status === 'cancelled' ? null : registration;
  const isAttended = activeRegistration?.attended === true;
  const canCancel = activeRegistration?.attended === false;
  const buttonLabel = isPending ? 'Please wait…'
    : registrationError ? 'Registration Unavailable'
    : activeRegistration ? (canCancel ? 'Cancel Registration' : 'Registered')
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
    actionLock.current = true;
    setActionError('');
    startTransition(async () => {
      try {
        const auth = await getCurrentUser();
        if (auth.error || auth.data?.id !== userId) {
          setActionError('Your session changed. Please try again.');
        } else if (activeRegistration) {
          const result = await cancelMyEventRegistration(activeRegistration.id);
          if (result.error) setActionError(result.error.message);
          else {
            // RLS can reject a DELETE without returning an error (zero affected rows).
            const latest = await getMyEventRegistrations();
            if (latest.error) setActionError('Unable to confirm cancellation. Please refresh.');
            else if (latest.data.some((item) => item.id === activeRegistration.id)) {
              setActionError('Registration could not be cancelled.');
            }
          }
        } else if (closesAt >= Date.now()) {
          const result = await registerForEvent(event.id);
          if (result.error) setActionError(result.error.message);
        }
      } catch {
        setActionError('Unable to update registration. Please try again.');
      } finally {
        startTransition(() => router.refresh());
        actionLock.current = false;
      }
    });
  };

  return (
    <div className="-mt-24 min-h-screen pb-20 bg-gradient-main text-white">
      <div className="mx-auto w-full">
        <section className="relative overflow-hidden border border-primary-blue/30 bg-black/20">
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
          <div className="absolute inset-0 bg-linear-to-b from-primary-blue/20 via-black/45 to-black/90" />

          <div className="relative z-10 min-h-95 px-5 pb-14 pt-6 sm:px-8 lg:px-28">
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => router.back()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/40 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 backdrop-blur-sm transition hover:bg-white/20"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Share event"
                  onClick={handleShare}
                  className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 p-2 text-white/90 backdrop-blur-sm transition hover:bg-white/20"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <span role="status" className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs text-white">
                  {shareMessage}
                </span>
              </div>
            </div>

            <div className="mt-20 max-w-2xl">
              <p className="inline-flex mb-6 rounded-full bg-primary-blue px-4 py-2 font-semibold text-xs tracking-wide text-white">
                {event.category.charAt(0).toUpperCase() + event.category.slice(1)}
              </p>
              <h1 className=" text-5xl font-bold ">
                {event.title}
              </h1>
            </div>
          </div>
        </section>

        <div className="relative z-20 px-24 -mt-10 grid gap-8 lg:grid-cols-[1.4fr_0.8fr] lg:gap-10">
          <div className="space-y-8">
            {/*  Event Details   */}
            <article className="rounded-2xl border border-primary-blue/30 bg-white/5 p-6 backdrop-blur-md sm:p-7">
              <h2 className="text-lg font-semibold">About Event</h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75 max-w-2xl sm:text-base">
                {event.description || 'No description available.'}
              </p>
            </article>
            {/*  Schedule */}
            <section>
              <h2 className="border-l-2 border-primary-yellow pl-3 text-xl font-semibold">
                Event Schedule
              </h2>
              <div className="mt-6  space-y-4">
                {scheduleData.map((item, index) => (
                  <article
                    key={item.title}
                    className="group relative rounded-lg p-2 transition hover:bg-white/5"
                  >
                    {index !== scheduleData.length - 1 && (
                      <span
                        className={`absolute left-5 top-8 h-[calc(100%)] w-px transition ${item.isActive
                          ? 'bg-primary-yellow/40 '
                          : 'bg-primary-blue/25 group-hover:bg-primary-blue/40'
                          }`}
                      />
                    )}
                    <div className="flex items-start gap-4 pl-10 pb-4">
                      <span
                        className={`absolute left-2 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full border transition ${item.isActive
                          ? 'border-primary-yellow bg-primary-yellow/10 animate-pulse'
                          : 'border-primary-blue/60 bg-gradient-secondary group-hover:border-primary-blue/80'
                          }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full transition ${item.isActive
                            ? 'bg-primary-yellow'
                            : 'bg-primary-blue group-hover:bg-primary-blue/80'
                            }`}
                        />
                      </span>
                      <div className="flex-1">
                        <p
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide transition ${item.isActive
                            ? 'text-primary-yellow'
                            : 'text-primary-blue/95 group-hover:text-primary-blue'
                            }`}
                        >
                          <Clock3 className="h-3.5 w-3.5" />
                          {item.time}
                        </p>
                        <div>
                          <h3 className="mt-2 font-semibold text-white  transition">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-white/55 group-hover:text-white/70 transition">
                            {item.details}
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
            {/* Speakers */}
            <section>
              <h2 className="border-l-2 border-primary-yellow pl-3 text-xl font-semibold">
                Speakers
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {speakers.map((speaker) => (
                  <article
                    key={speaker.name}
                    className="group rounded-2xl border border-primary-blue/25 bg-white/5 px-4 py-6 text-center backdrop-blur-md transition hover:border-primary-blue/50 hover:bg-white/10"
                  >
                    <div className="mx-auto h-14 w-14 overflow-hidden rounded-full">
                      <Image
                        src={speaker.image}
                        alt={speaker.name}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover object-center transition group-hover:scale-110"
                      />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold sm:text-base ">
                      {speaker.name}
                    </h3>
                    <p className="mt-1 text-xs text-white/60 transition group-hover:text-white/80 sm:text-sm">
                      {speaker.role}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>
          {/* // Sidebar //  */}
          <aside className="h-fit sticky top-20 rounded-2xl border border-primary-blue/20 bg-gradient-secondary/85 p-6 backdrop-blur-md lg:mt-16">
            <div className="space-y-7">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/5">
                  <CalendarDays className="h-6 w-6 text-primary-blue" />
                </div>
                <div>
                  <p className="text-white/55">Date</p>
                  <p className="font-medium leading-tight">{DATE_FORMAT.format(start)}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/5">
                  <Clock3 className="h-6 w-6 text-primary-blue" />
                </div>
                <div>
                  <p className="text-white/55">Time</p>
                  <p className="font-medium leading-tight">
                    {TIME_FORMAT.format(start)}{end && ' – ' + TIME_FORMAT.format(end)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/5">
                  <MapPin className="h-6 w-6 text-primary-blue" />
                </div>
                <div>
                  <p className="text-white/55">Location</p>
                  <p className="font-medium leading-tight">
                    {event.location || 'To be announced'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 flex h-36 items-center justify-center rounded-2xl bg-white/5">
              <button
                type="button"
                className="rounded-full bg-black/60 px-6 py-2 text-sm font-medium text-white transition hover:bg-black/75"
              >
                View Map
              </button>
            </div>

            <div className="mt-6 border-t border-primary-blue/20 pt-5">
              <div className="flex items-end justify-between">
                <p className="text-white/65">Registration</p>
                <p className=" font-bold text-white">Free</p>
              </div>

              <div className="relative mt-4">
                {activeRegistration && !isAttended && (
                  <p role="status" className="mb-2 text-center text-sm text-white/80">
                    {activeRegistration.status === 'registered' ? 'Registered ✓'
                      : activeRegistration.status === 'waitlisted' ? 'Waitlisted' : 'Registration ' + activeRegistration.status}
                  </p>
                )}
                {isAttended ? (
                  <p role="status" className="w-full rounded-xl bg-white/10 px-4 py-3 text-center font-semibold">
                    Attended ✓
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleRegistration}
                    disabled={isPending || !!registrationError || (activeRegistration ? !canCancel : isClosed)}
                    aria-busy={isPending}
                    className="w-full rounded-xl bg-gradient-yellow-cta px-4 py-3 font-semibold text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {buttonLabel}
                  </button>
                )}
                {(registrationError || actionError) && (
                  <p role="alert" className="mt-2 text-sm text-red-300">
                    {registrationError || actionError}
                  </p>
                )}
                {activeRegistration && activeRegistration.attended === null && (
                  <p className="mt-2 text-sm text-white/70">Attendance unavailable. Refresh before cancelling.</p>
                )}
              </div>

              <p className="mt-5 text-center text-white/40">
                {event.capacity === null ? 'Unlimited spots' : `Capacity: ${event.capacity} spots`}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default EventHero;
