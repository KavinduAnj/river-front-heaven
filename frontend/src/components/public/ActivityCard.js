"use client";

import { useState } from "react";
import { Binoculars, Clock, Compass, Users } from "lucide-react";

export function formatActivityPrice(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num)) return "LKR —";
    return `LKR ${num.toLocaleString("en-LK", { maximumFractionDigits: 0 })}`;
}

export function formatActivityDuration(minutes) {
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins <= 0) return "Flexible duration";
    if (mins >= 1440) {
        const days = Math.round(mins / 1440);
        const nights = Math.max(0, days - 1);
        return nights > 0 ? `${days} days · ${nights} ${nights === 1 ? "night" : "nights"}` : `${days} ${days === 1 ? "day" : "days"}`;
    }
    if (mins === 240) return "Half day";
    if (mins < 60) return `${mins} mins`;
    const hours = mins / 60;
    const formatted = Number.isInteger(hours) ? hours : Number(hours.toFixed(1));
    return `${formatted} ${hours === 1 ? "hour" : "hours"}`;
}

export function getActivityTypeLabel(type) {
    if (type === "SAFARI") return "Safari";
    if (type === "OUTDOOR_ACTIVITY") return "Outdoor activity";
    return type ? type.replace(/_/g, " ") : "Experience";
}

export function ActivityCard({ activity, wide = false }) {
    const [imgFailed, setImgFailed] = useState(false);
    const photoUrl = activity.photoUrls?.find(Boolean) ?? null;
    const showPhoto = Boolean(photoUrl && !imgFailed);
    const typeLabel = getActivityTypeLabel(activity.type);
    const FallbackIcon = activity.type === "SAFARI" ? Binoculars : Compass;

    return (
        <article
            className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xs transition hover:border-brand/40 sm:flex-row ${
                wide ? "md:col-span-2" : ""
            }`}
        >
            <div
                className={`relative aspect-[4/3] shrink-0 overflow-hidden bg-gradient-to-br from-brand-soft via-[#cbe4df] to-[#a7d2ca] sm:aspect-auto ${
                    wide ? "sm:w-[44%] md:min-h-[250px]" : "sm:w-[42%] md:min-h-[230px]"
                }`}
            >
                {showPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={photoUrl}
                        alt={activity.name}
                        onError={() => setImgFailed(true)}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <div className="flex h-full min-h-[190px] w-full flex-col items-center justify-center gap-2 text-brand/75">
                        <span className="grid size-12 place-items-center rounded-full bg-white/70">
                            <FallbackIcon size={24} />
                        </span>
                        <span className="text-xs font-medium text-brand-dark/70">Photo coming soon</span>
                    </div>
                )}

                <span className="absolute bottom-3 left-3 rounded-full bg-brand-dark/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {typeLabel}
                </span>
            </div>

            <div className="flex flex-1 flex-col p-6">
                <h3 className="text-xl font-bold tracking-tight text-ink">{activity.name}</h3>

                <p className="mt-1 text-xs text-muted">
                    <span className="text-sm font-bold text-brand-dark">
                        {formatActivityPrice(activity.pricePerPerson)}
                    </span>{" "}
                    per person
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-medium text-ink">
                        <Clock size={13} className="text-brand" />
                        {formatActivityDuration(activity.durationMinutes)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-medium text-ink">
                        <Users size={13} className="text-brand" />
                        Max {activity.maxParticipants} {activity.maxParticipants === 1 ? "guest" : "guests"}
                    </span>
                </div>

                {activity.description && (
                    <p className="mt-4 text-sm leading-relaxed text-muted">{activity.description}</p>
                )}
            </div>
        </article>
    );
}

