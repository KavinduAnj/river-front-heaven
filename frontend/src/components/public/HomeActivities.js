"use client";

import { useState } from "react";
import Link from "next/link";
import { Binoculars, Clock, Compass, Info } from "lucide-react";
import {
    formatActivityDuration,
    formatActivityPrice,
    getActivityTypeLabel,
} from "@/components/public/ActivityCard";

function HomeActivityTile({ activity }) {
    const [imgFailed, setImgFailed] = useState(false);
    const photoUrl = activity.photoUrls?.find(Boolean) ?? null;
    const showPhoto = Boolean(photoUrl && !imgFailed);
    const typeLabel = getActivityTypeLabel(activity.type);
    const FallbackIcon = activity.type === "SAFARI" ? Binoculars : Compass;

    return (
        <Link
            href="/activities"
            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:border-brand/50"
        >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-brand-soft via-[#cbe4df] to-[#a7d2ca]">
                {showPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={photoUrl}
                        alt={activity.name}
                        onError={() => setImgFailed(true)}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand/75">
                        <span className="grid size-12 place-items-center rounded-full bg-white/70">
                            <FallbackIcon size={24} />
                        </span>
                        <span className="text-xs font-medium text-brand-dark/70">
                            Photo coming soon
                        </span>
                    </div>
                )}

                <span className="absolute left-3 top-3 rounded-full bg-brand-dark/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {typeLabel}
                </span>
            </div>

            <div className="flex flex-1 flex-col p-5">
                <h3 className="text-base font-bold tracking-tight text-ink">
                    {activity.name}
                </h3>

                <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-muted">
                        <Clock size={14} className="shrink-0 text-muted" />
                        {formatActivityDuration(activity.durationMinutes)}
                    </span>

                    <span className="font-bold text-brand">
                        {formatActivityPrice(activity.pricePerPerson)}
                    </span>
                </div>
            </div>
        </Link>
    );
}

export function HomeActivities({ activities = [], loading, error }) {
    const visible = activities.slice(0, 3);
    const gridCols =
        visible.length === 1
            ? "grid-cols-1"
            : visible.length === 2
                ? "sm:grid-cols-2"
                : "sm:grid-cols-2 lg:grid-cols-3";

    return (
        <section id="activities" className="bg-white py-16">
            <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
                <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                            BEYOND THE CABANA
                        </p>

                        <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink">
                            Safaris and activities
                        </h2>

                        <p className="mt-2.5 text-sm text-muted">
                            Small, locally guided experiences shaped by the river, wetlands, and wildlife.
                        </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-medium text-muted md:justify-end">
                        <span className="inline-flex items-center gap-1.5">
                            <Compass size={14} className="text-brand" />
                            Local guides · Small groups
                        </span>
                        {activities.length > 3 && (
                            <Link
                                href="/activities"
                                className="font-semibold text-brand hover:underline"
                            >
                                View all
                            </Link>
                        )}
                    </div>
                </div>

                {error ? (
                    <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
                        Unable to load activities right now. Please try again later or call the hotel.
                    </div>
                ) : loading ? (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {[0, 1, 2].map((item) => (
                            <div
                                key={item}
                                className="h-72 animate-pulse rounded-2xl border border-line bg-surface"
                            />
                        ))}
                    </div>
                ) : visible.length === 0 ? (
                    <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
                        No safaris or activities are currently listed.
                    </div>
                ) : (
                    <div className={`grid gap-6 ${gridCols}`}>
                        {visible.map((activity) => (
                            <HomeActivityTile
                                key={activity.id}
                                activity={activity}
                            />
                        ))}
                    </div>
                )}

                <p className="mt-6 flex items-center gap-2 text-xs text-muted">
                    <Info size={15} className="shrink-0 text-muted" />
                    <span>
                        Availability is indicative. Please call the hotel to confirm.
                    </span>
                </p>
            </div>
        </section>
    );
}
