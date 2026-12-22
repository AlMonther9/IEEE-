'use client';

import { useState, useEffect, useMemo } from 'react';
import EventCard from '@/components/events/EventCard';
import HeroBackdrop from '@/components/ui/HeroBackdrop';
import FilterBar, {
    type CategoryFilter,
    type CommitteeFilter,
    type EventStatusFilter,
} from '@/components/events/FilterBar';
import { getCommittees } from '@/services/committees.service';
import { getPublishedEvents } from '@/services/events.service';
import type { Committee, EventRow } from '@/types/database.types';

const EVENTS_PER_PAGE = 8;

export default function EventsPage() {
    const [events, setEvents] = useState<EventRow[]>([]);
    const [committees, setCommittees] = useState<Committee[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    // Current time for Upcoming/Past derivation; set after load (post-hydration,
    // never during render) and refreshed by the timer effect below.
    const [now, setNow] = useState<number | null>(null);

    const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCommittee, setSelectedCommittee] =
        useState<CommitteeFilter>('All');
    const [selectedStatus, setSelectedStatus] = useState<EventStatusFilter>('All');
    const [visibleCount, setVisibleCount] = useState(EVENTS_PER_PAGE);

    useEffect(() => {
        let cancelled = false;

        async function loadEvents() {
            setIsLoading(true);
            setErrorMessage(null);
            const [eventsResult, committeesResult] = await Promise.all([
                getPublishedEvents(),
                getCommittees(),
            ]);
            // Ignore stale responses after unmount / superseded load.
            if (cancelled) return;
            if (!committeesResult.error) {
                setCommittees(committeesResult.data ?? []);
            }
            if (eventsResult.error) {
                setErrorMessage(
                    eventsResult.error.message || 'Failed to load events.'
                );
                setEvents([]);
            } else {
                setEvents(eventsResult.data ?? []);
                setNow(Date.now());
            }
            setIsLoading(false);
        }

        void loadEvents();

        return () => {
            cancelled = true;
        };
    }, [reloadKey]);

    // Refresh Upcoming/Past classification as time passes while the page stays
    // open: schedule a single timeout at the next event end boundary
    // (ends_at ?? starts_at), then reschedule. Cleaned up on unmount/reload.
    useEffect(() => {
        if (events.length === 0) return;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let cancelled = false;

        const schedule = () => {
            const current = Date.now();
            let next = Infinity;
            for (const event of events) {
                const endTime = Date.parse(event.ends_at ?? event.starts_at);
                if (!Number.isNaN(endTime) && endTime >= current) {
                    next = Math.min(next, endTime);
                }
            }
            if (next !== Infinity) {
                // +1ms so the tick lands just past the boundary (endTime >= now
                // is still Upcoming at the exact boundary instant). Clamp to
                // 32-bit signed max (~24.8 days) to prevent setTimeout overflow.
                const MAX_TIMEOUT_MS = 2_147_483_647;
                const delay = Math.min(Math.max(0, next - current) + 1, MAX_TIMEOUT_MS);
                timer = setTimeout(() => {
                    if (cancelled) return;
                    setNow(Date.now());
                    schedule();
                }, delay);
            }
        };

        schedule();

        return () => {
            cancelled = true;
            if (timer !== undefined) clearTimeout(timer);
        };
    }, [events]);

    const committeeNameById = useMemo(() => {
        const map = new Map<string, string>();
        for (const committee of committees) {
            map.set(committee.id, committee.name);
        }
        return map;
    }, [committees]);

    const filteredEvents = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return events.filter((event) => {
            if (activeCategory !== 'All' && event.category !== activeCategory)
                return false;
            if (
                selectedCommittee !== 'All' &&
                event.committee_id !== selectedCommittee
            )
                return false;
            if (selectedStatus !== 'All') {
                if (now === null) return false;
                const endTime = Date.parse(event.ends_at ?? event.starts_at);
                if (Number.isNaN(endTime)) return false;
                const isUpcoming = endTime >= now;
                if (selectedStatus === 'Upcoming' && !isUpcoming) return false;
                if (selectedStatus === 'Past' && isUpcoming) return false;
            }
            if (query && !event.title.toLowerCase().includes(query))
                return false;
            return true;
        });
    }, [
        events,
        activeCategory,
        selectedCommittee,
        selectedStatus,
        searchQuery,
        now,
    ]);

    const visibleEvents = filteredEvents.slice(0, visibleCount);
    const hasMore = visibleCount < filteredEvents.length;

    const handleLoadMore = () => {
        setVisibleCount((prev) => prev + EVENTS_PER_PAGE);
    };

    return (
        <div className="-mt-24 min-h-screen bg-gradient-main">
            {/* Hero Section */}
            <section className="relative flex min-h-[60vh] flex-col items-center justify-center overflow-hidden px-4 pt-24 pb-16 text-center sm:min-h-[68vh]">
                <HeroBackdrop fadeTo="#030b22" />
                <div className="relative z-10 mx-auto max-w-3xl">
                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold leading-tight bg-gradient-events-title bg-clip-text text-transparent">
                        Events &amp; Activities
                    </h1>
                    <p className="mt-4 max-w-[650px] text-base leading-7 text-white/60">
                        Join our workshops, competitions, and technical sessions to level up
                        your skills and connect with the community.
                    </p>
                </div>
            </section>

            {/* Content Section */}
            <section className="relative z-10 max-w-500 -mt-10 mx-auto px-4 sm:px-6 lg:px-8">
                {/* Filter Bar */}
                <FilterBar
                    activeCategory={activeCategory}
                    onCategoryChange={(cat) => {
                        setActiveCategory(cat);
                        setVisibleCount(EVENTS_PER_PAGE);
                    }}
                    searchQuery={searchQuery}
                    onSearchChange={(q) => {
                        setSearchQuery(q);
                        setVisibleCount(EVENTS_PER_PAGE);
                    }}
                    committees={committees}
                    selectedCommittee={selectedCommittee}
                    onCommitteeChange={(committeeId) => {
                        setSelectedCommittee(committeeId);
                        setVisibleCount(EVENTS_PER_PAGE);
                    }}
                    selectedStatus={selectedStatus}
                    onStatusChange={(s) => {
                        setSelectedStatus(s);
                        setVisibleCount(EVENTS_PER_PAGE);
                    }}
                />

                {/* Loading State */}
                {isLoading && (
                    <div aria-live="polite" aria-busy="true">
                        <p className="sr-only">Loading events…</p>
                        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                            {Array.from({ length: EVENTS_PER_PAGE }).map((_, idx) => (
                                <div
                                    key={idx}
                                    className="flex flex-col bg-events-card rounded-xl overflow-hidden animate-pulse"
                                >
                                    <div className="h-[175px] w-full bg-white/10" />
                                    <div className="flex flex-col gap-4 p-5">
                                        <div className="h-6 w-3/4 rounded bg-white/10" />
                                        <div className="h-4 w-1/2 rounded bg-white/10" />
                                        <div className="h-4 w-2/3 rounded bg-white/10" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Error State */}
                {!isLoading && errorMessage && (
                    <div
                        role="alert"
                        className="mt-10 flex flex-col items-center justify-center py-20 text-center text-white/60"
                    >
                        <p className="text-lg text-white/80">
                            Failed to load events.
                        </p>
                        <p className="mt-2 max-w-md text-sm">{errorMessage}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                            className="mt-6 px-6 py-3 border border-white rounded-lg text-white text-sm font-medium bg-transparent hover:bg-white/10 transition-colors cursor-pointer"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {!isLoading && !errorMessage && (
                    <>
                        {/* Event Cards Grid */}
                        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                            {visibleEvents.map((event) => (
                                <EventCard
                                    key={event.id}
                                    event={event}
                                    committeeName={
                                        event.committee_id
                                            ? committeeNameById.get(
                                                  event.committee_id
                                              ) ?? null
                                            : null
                                    }
                                />
                            ))}
                        </div>

                        {/* Empty State */}
                        {filteredEvents.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-20 text-white/50">
                                <p className="text-lg">
                                    {events.length === 0
                                        ? 'No events available yet.'
                                        : 'No events found matching your filters.'}
                                </p>
                            </div>
                        )}

                        {/* Load More Button */}
                        {hasMore && (
                            <div className="flex justify-center mt-14 mb-16">
                                <button
                                    onClick={handleLoadMore}
                                    className="px-6 py-4 border border-white rounded-lg text-white text-base font-medium bg-transparent hover:bg-white/10 transition-colors cursor-pointer"
                                >
                                    Load More Events
                                </button>
                            </div>
                        )}

                        {/* Bottom spacing when no Load More */}
                        {!hasMore && filteredEvents.length > 0 && <div className="pb-16" />}
                    </>
                )}
            </section>
        </div>
    );
}
