"use client";

import { useState } from "react";

import {
    ChevronLeft,
    ChevronRight,
    Images,
    CalendarCheck,
    Snowflake,
    ShowerHead,
    Waves,
    Wifi,
    Check,
} from "lucide-react";

function getFacilityIcon(facility) {
    const name = facility.toLowerCase();

    if (name === "ac" || name.includes("air condition")) {
        return Snowflake;
    }

    if (name.includes("water")) {
        return ShowerHead;
    }

    if (name.includes("river")) {
        return Waves;
    }

    if (name.includes("wi-fi") || name.includes("wifi")) {
        return Wifi;
    }

    return Check;
}

export function CabanaHero({ cabana, error }) {
    const [current, setCurrent] = useState(0);
    const [failedSrc, setFailedSrc] = useState(null);

    const apiPhotos = cabana?.photoUrls ?? [];
    const previewPhoto = apiPhotos.length === 0;

    const photos = previewPhoto
        ? ["/images/cabana-preview.jpg"]
        : apiPhotos;

    const index = current % photos.length;
    const photo = photos[index];

    const name = cabana?.name ?? "The River Cabana";

    const description =
        cabana?.description ??
        "Wake to birdsong and the quiet current. Our only cabana pairs complete privacy with a shaded veranda, generous interiors, and an unhurried view of the river.";

    const facilities = cabana
        ? cabana.facilities ?? []
        : ["AC", "Hot water", "River view", "Wi-Fi"];

    function go(step) {
        setCurrent(
            (previous) =>
                (previous + step + photos.length) %
                photos.length
        );
    }

    function scrollToAvailability(event) {
        const section = document.getElementById("availability");
        if (section) {
            event.preventDefault();
            section.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }

    return (
        <section className="bg-surface">

            {/* Photo Gallery */}
            <div className="mx-auto max-w-[1180px] px-4 pt-6 sm:px-6">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-soft shadow-lg sm:aspect-[2.38/1]">

                    {failedSrc === photo ? (
                        <div className="grid size-full place-items-center text-muted">
                            Photo currently unavailable
                        </div>
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={photo}
                            alt={
                                previewPhoto
                                    ? "Cabana design preview"
                                    : name
                            }
                            onError={() => setFailedSrc(photo)}
                            className="size-full object-cover"
                        />
                    )}

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

                    {/* Photo Counter */}
                    <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-brand-dark/90 px-3 py-2 text-xs font-semibold text-white">
                        <Images size={15} />

                        {previewPhoto
                            ? "Design preview"
                            : `${index + 1}/${photos.length}`}
                    </div>

                    {/* Photo Caption */}
                    <div className="absolute bottom-5 left-5 right-28 text-white">
                        <p className="truncate text-sm font-medium">
                            {previewPhoto
                                ? "Cabana design preview"
                                : name}
                        </p>

                        <div className="mt-2 flex gap-1.5">
                            {photos.map((_, photoIndex) => (
                                <button
                                    key={photoIndex}
                                    type="button"
                                    onClick={() =>
                                        setCurrent(photoIndex)
                                    }
                                    aria-label={`View photo ${photoIndex + 1}`}
                                    aria-pressed={
                                        index === photoIndex
                                    }
                                    className={`h-1.5 rounded-full transition-all ${
                                        index === photoIndex
                                            ? "w-7 bg-white"
                                            : "w-2 bg-white/50"
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Gallery Navigation */}
                    {photos.length > 1 && (
                        <div className="absolute bottom-5 right-5 flex gap-3">
                            <button
                                type="button"
                                onClick={() => go(-1)}
                                aria-label="Previous photo"
                                className="grid size-10 place-items-center rounded-full bg-white text-brand transition hover:bg-brand-soft"
                            >
                                <ChevronLeft size={20} />
                            </button>

                            <button
                                type="button"
                                onClick={() => go(1)}
                                aria-label="Next photo"
                                className="grid size-10 place-items-center rounded-full bg-white text-brand transition hover:bg-brand-soft"
                            >
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Cabana Details */}
            <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] md:items-center md:gap-12">

                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                        ONE PRIVATE CABANA · RIVERSIDE SRI LANKA
                    </p>

                    <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                        {name}
                    </h1>

                    <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                        {description}
                    </p>

                    {!cabana && (
                        <p className="mt-3 text-xs text-muted">
                            {error
                                ? "Design preview. Live cabana details are currently unavailable."
                                : "Loading cabana details..."}
                        </p>
                    )}
                </div>

                <div className="flex flex-col items-start gap-5 md:w-full md:items-end">

                    {/* Facilities */}
                    <div className="flex flex-wrap gap-2 md:justify-end">
                        {facilities.map((facility) => {
                            const Icon =
                                getFacilityIcon(facility);

                            return (
                                <span
                                    key={facility}
                                    className="flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink shadow-xs"
                                >
                                    <Icon
                                        size={15}
                                        className="text-brand"
                                    />

                                    {facility}
                                </span>
                            );
                        })}
                    </div>

                    {/* Check Availability */}
                    <a
                        href="#availability"
                        onClick={scrollToAvailability}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-ink shadow-xs transition hover:bg-accent-dark sm:w-auto"
                    >
                        <CalendarCheck size={18} />
                        Check availability
                    </a>
                </div>
            </div>
        </section>
    );
}