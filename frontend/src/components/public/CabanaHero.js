"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Images, CalendarCheck } from "lucide-react";

// The big photo, the cabana's name and description, its facilities and the "Check availability" button.
// cabana is null until the API answers.
export function CabanaHero({ cabana }) {
    const photos = cabana?.photoUrls ?? [];
    const [current, setCurrent] = useState(0);
    const go = (step) => setCurrent((current + step + photos.length) % photos.length);

    return (
        <section>
            <div className="mx-auto max-w-6xl px-6 pt-6">
                <div className="relative h-[420px] overflow-hidden rounded-2xl bg-brand-soft">
                    {photos.length === 0 ? (
                        <div className="grid size-full place-items-center text-muted">Photos coming soon</div>
                    ) : (
                        // A plain <img> because the photos are links to any website (next/image needs each site listed)
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photos[current]} alt={cabana.name} className="size-full object-cover" />
                    )}

                    {photos.length > 1 && (
                        <>
                            <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-sm text-white">
                                <Images size={14} /> {current + 1}/{photos.length}
                            </span>
                            <div className="absolute bottom-4 right-4 flex gap-2">
                                <button onClick={() => go(-1)} aria-label="Previous photo" className="grid size-10 place-items-center rounded-full bg-white/90 hover:bg-white">
                                    <ChevronLeft size={20} />
                                </button>
                                <button onClick={() => go(1)} aria-label="Next photo" className="grid size-10 place-items-center rounded-full bg-white/90 hover:bg-white">
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                    <p className="text-xs font-semibold tracking-widest text-brand">ONE PRIVATE CABANA · RIVERSIDE SRI LANKA</p>
                    <h1 className="mt-3 min-h-14 text-5xl font-extrabold">{cabana?.name}</h1>
                    <p className="mt-4 max-w-xl text-muted">{cabana?.description}</p>
                </div>

                <div className="flex flex-col items-start gap-4 md:items-end">
                    <div className="flex flex-wrap gap-2 md:justify-end">
                        {(cabana?.facilities ?? []).map((f) => (
                            <span key={f} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium">{f}</span>
                        ))}
                    </div>
                    <a href="#availability" className="flex items-center gap-2 rounded-xl bg-accent px-5 py-3 font-bold hover:bg-accent-dark">
                        <CalendarCheck size={18} /> Check availability
                    </a>
                </div>
            </div>
        </section>
    );
}