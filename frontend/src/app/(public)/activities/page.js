"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Leaf } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { ActivityCard, getActivityTypeLabel } from "@/components/public/ActivityCard";

export default function ActivitiesPage() {
    const { data, error } = useApi("/public/activities");
    const [activeFilter, setActiveFilter] = useState("ALL");

    const activities = useMemo(() => data?.data ?? null, [data]);

    const filters = useMemo(() => {
        const base = [
            { value: "ALL", label: "All" },
            { value: "SAFARI", label: "Safari" },
            { value: "OUTDOOR_ACTIVITY", label: "Outdoor activity" },
        ];
        if (!activities) return base;
        const extraTypes = [...new Set(activities.map((a) => a.type))].filter(
            (t) => t && t !== "SAFARI" && t !== "OUTDOOR_ACTIVITY"
        );
        return [
            ...base,
            ...extraTypes.map((t) => ({ value: t, label: getActivityTypeLabel(t) })),
        ];
    }, [activities]);

    const filtered = useMemo(() => {
        if (!activities) return null;
        if (activeFilter === "ALL") return activities;
        return activities.filter((a) => a.type === activeFilter);
    }, [activities, activeFilter]);

    const countSummary = useMemo(() => {
        if (!filtered) return "";
        if (activeFilter === "ALL") {
            return `Showing all ${filtered.length} ${filtered.length === 1 ? "activity" : "activities"}`;
        }
        const label = getActivityTypeLabel(activeFilter).toLowerCase();
        return `Showing ${filtered.length} ${label}`;
    }, [filtered, activeFilter]);

    return (
        <>
            <div className="border-b border-line/70 bg-surface">
                <div className="mx-auto flex max-w-[1180px] items-center gap-2 px-4 py-4 text-xs text-muted sm:px-6">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 font-semibold text-ink transition hover:text-brand"
                    >
                        <ArrowLeft size={14} />
                        Back to home
                    </Link>
                    <span className="text-line">/</span>
                    <span>Activities</span>
                </div>
            </div>

            <section className="border-b border-line/70 bg-surface py-12">
                <div className="mx-auto flex max-w-[1180px] flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-xl">
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
                            Explore close to nature
                        </p>
                        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                            Safaris &amp; activities
                        </h1>
                        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                            Discover the river, wildlife and village landscapes around your stay with relaxed, locally guided experiences.
                        </p>
                    </div>

                    <div className="flex flex-col items-start gap-3 lg:items-end">
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                            <Leaf size={14} className="text-brand" />
                            <span>
                                {activities ? `${activities.length} ${activities.length === 1 ? "experience" : "experiences"} · ` : ""}
                                Local guides · Small groups
                            </span>
                        </p>

                        <div className="flex flex-wrap gap-2">
                            {filters.map((filter) => {
                                const isActive = activeFilter === filter.value;
                                return (
                                    <button
                                        key={filter.value}
                                        type="button"
                                        onClick={() => setActiveFilter(filter.value)}
                                        aria-pressed={isActive}
                                        className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                                            isActive
                                                ? "bg-brand text-white shadow-xs"
                                                : "border border-line bg-white text-ink hover:border-brand/50"
                                        }`}
                                    >
                                        {filter.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-white py-12">
                <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                                Choose an experience
                            </h2>
                            <p className="mt-1 text-sm text-muted">
                                All experiences are arranged directly with the hotel and paced around your stay.
                            </p>
                        </div>

                        {filtered && (
                            <p className="text-xs font-semibold text-brand">{countSummary}</p>
                        )}
                    </div>

                    {error ? (
                        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
                            Unable to load activities right now. Please try again later or call the hotel.
                        </div>
                    ) : !filtered ? (
                        <div className="mt-8 grid gap-6 md:grid-cols-2">
                            {[0, 1].map((n) => (
                                <div
                                    key={n}
                                    className="h-56 animate-pulse rounded-2xl border border-line bg-surface"
                                />
                            ))}
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="mt-8 rounded-2xl border border-line bg-surface/60 p-10 text-center">
                            <p className="text-sm font-medium text-ink">
                                No experiences found for this category.
                            </p>
                            {activeFilter !== "ALL" && (
                                <button
                                    type="button"
                                    onClick={() => setActiveFilter("ALL")}
                                    className="mt-4 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark cursor-pointer"
                                >
                                    Show all activities
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="mt-8 grid gap-6 md:grid-cols-2">
                            {filtered.map((activity, idx) => (
                                <ActivityCard
                                    key={activity.id}
                                    activity={activity}
                                    wide={filtered.length > 1 && filtered.length % 2 === 1 && idx === filtered.length - 1}
                                />
                            ))}
                        </div>
                    )}

                    <div className="mt-8 flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5 text-xs text-muted">
                        <Info size={16} className="shrink-0 text-brand" />
                        <span>
                            Prices are per person. Call us to confirm availability, final rates and the best start time for your stay.
                        </span>
                    </div>
                </div>
            </section>
        </>
    );
}
