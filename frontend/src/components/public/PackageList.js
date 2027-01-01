"use client";

import { useState } from "react";

import {
    PackageCard,
    PackagePreviewCard,
} from "@/components/public/PackageCard";

export function PackageList({
    packages = [],
    selectedId,
    onSelect,
    loading,
    error,
}) {
    const [previewSelection, setPreviewSelection] =
        useState("couple");

    return (
        <section
            id="packages"
            className="bg-white py-16"
        >
            <div className="mx-auto max-w-[1180px] px-4 sm:px-6">

                <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                            STAY YOUR WAY
                        </p>

                        <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink">
                            Choose your stay
                        </h2>

                        <p className="mt-2.5 text-sm text-muted">
                            The same private cabana, arranged
                            for the people travelling with you.
                        </p>
                    </div>

                    <p className="max-w-xs text-sm text-muted md:text-right">
                        Select a package to preview
                        availability and indicative pricing.
                    </p>
                </div>

                {loading || error ? (
                    <>
                        <fieldset className="grid items-stretch gap-6 md:grid-cols-2">
                            <legend className="sr-only">
                                Preview stay packages
                            </legend>

                            <PackagePreviewCard
                                title="Couple package"
                                capacity="Up to 2 guests"
                                inclusions={[
                                    "[Inclusion] for two guests",
                                    "Daily riverfront breakfast",
                                    "One [inclusion] experience",
                                ]}
                                selected={
                                    previewSelection === "couple"
                                }
                                onSelect={() =>
                                    setPreviewSelection("couple")
                                }
                            />

                            <PackagePreviewCard
                                title="Family package"
                                capacity="Up to [n] guests"
                                inclusions={[
                                    "[Inclusion] for the family",
                                    "Daily riverfront breakfast",
                                    "[Inclusion] for younger guests",
                                ]}
                                selected={
                                    previewSelection === "family"
                                }
                                onSelect={() =>
                                    setPreviewSelection("family")
                                }
                            />
                        </fieldset>

                        <p
                            role="status"
                            className="mt-4 text-xs text-muted"
                        >
                            {loading
                                ? "Loading package details..."
                                : "Design preview only. Live package details are currently unavailable."}
                        </p>
                    </>
                ) : packages.length === 0 ? (
                    <p className="text-sm text-muted">
                        No stay packages are currently available.
                    </p>
                ) : (
                    <fieldset className="grid items-stretch gap-6 md:grid-cols-2">
                        <legend className="sr-only">
                            Choose your stay package
                        </legend>

                        {packages.map((pkg) => (
                            <PackageCard
                                key={pkg.id}
                                pkg={pkg}
                                selected={selectedId === pkg.id}
                                onSelect={onSelect}
                            />
                        ))}
                    </fieldset>
                )}

            </div>
        </section>
    );
}