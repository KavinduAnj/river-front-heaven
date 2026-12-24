
"use client";

import { useApi } from "@/lib/useApi";
import { PackageCard } from "@/components/public/PackageCard";
import { Users } from "lucide-react";

function PackagePlaceholder() {
    return (
        <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            <div className="bg-brand p-5 text-white">
                <h3 className="text-2xl font-bold">
                    Package details
                </h3>

                <p className="mt-2 text-3xl font-bold">
                    LKR —
                </p>

                <p className="text-sm text-white/80">
                    per night
                </p>
            </div>

            <div className="space-y-4 p-6">

                <div className="h-3 rounded bg-gray-200" />

                <div className="h-3 w-3/4 rounded bg-gray-200" />

                <div className="flex items-center gap-2 text-gray-500">
                    <Users size={18} />
                    Guest capacity —
                </div>

                <div className="space-y-3 border-t pt-4">
                    <h4 className="font-semibold">
                        Package Inclusions
                    </h4>

                    <div className="h-3 rounded bg-gray-200" />
                    <div className="h-3 w-4/5 rounded bg-gray-200" />
                    <div className="h-3 w-3/4 rounded bg-gray-200" />
                </div>

                <button
                    type="button"
                    disabled
                    className="w-full cursor-not-allowed rounded-xl bg-gray-200 px-4 py-3 font-semibold text-gray-500"
                >
                    Currently unavailable
                </button>

            </div>
        </article>
    );
}

export function PackageList() {
    const { data, error } = useApi("/public/packages");

    const packages = data?.data ?? [];

    return (
        <section
            id="packages"
            className="mx-auto max-w-6xl px-6 py-12"
        >
            <div className="mb-8 text-center">

                <p className="text-xs font-semibold tracking-widest text-brand">
                    STAY WITH US
                </p>

                <h2 className="mt-3 text-3xl font-extrabold">
                    Explore Our Stay Packages
                </h2>

                <p className="mt-3 text-muted">
                    Choose the perfect package for your riverside getaway.
                </p>

            </div>

            {error && (
                <p role="alert" className="mb-6 text-center text-muted">
                    Package details are currently unavailable.
                </p>
            )}

            {!data && !error && (
                <p role="status" className="mb-6 text-center text-muted">
                    Loading packages...
                </p>
            )}

            {error || !data ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((id) => (
                        <PackagePlaceholder key={id} />
                    ))}
                </div>
            ) : packages.length === 0 ? (
                <p className="text-center text-muted">
                    No stay packages are currently available.
                </p>
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {packages.map((pkg) => (
                        <PackageCard key={pkg.id} pkg={pkg} />
                    ))}
                </div>
            )}
        </section>
    );
}
