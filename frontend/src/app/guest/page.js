"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
    BedDouble,
    CalendarDays,
    CircleAlert,
    Info,
    LogOut,
    Receipt,
    Users,
    Waves,
} from "lucide-react";

import {
    clearGuestToken,
    getGuestToken,
    guestApi,
} from "@/lib/api";

import { GuestOrdering } from "@/components/guest/GuestOrdering";

function formatStayDate(value) {
    if (!value) return "--";

    const d = new Date(value);

    if (Number.isNaN(d.getTime())) {
        return String(value).slice(0, 10);
    }

    return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export default function GuestStayPage() {
    const router = useRouter();

    const [stay, setStay] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!getGuestToken()) {
            router.replace("/guest/login");
            return;
        }

        let cancelled = false;

        guestApi("/guest/stay")
            .then((data) => {
                if (!cancelled) {
                    setStay(data);
                    setLoading(false);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err.message ||
                        "Could not load your stay details."
                    );

                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [router]);

    function handleSignOut() {
        clearGuestToken();
        router.replace("/guest/login");
    }

    if (loading) {
        return (
            <div className="grid min-h-screen place-items-center bg-surface text-sm text-muted">
                Loading your stay...
            </div>
        );
    }

    const totalGuests = stay
        ? (stay.adults || 0) + (stay.children || 0)
        : 0;

    return (
        <div className="min-h-screen bg-surface">

            {/* Guest Portal Header */}
            <header className="bg-brand text-white">

                <div className="mx-auto flex h-20 max-w-4xl items-center justify-between px-6">

                    <Link
                        href="/guest"
                        className="flex items-center gap-3"
                    >
                        <span className="grid size-10 place-items-center rounded-full border border-white/70">
                            <Waves size={20} />
                        </span>

                        <span>
                            <span className="block font-bold leading-tight">
                                River Front Heaven
                            </span>

                            <span className="block text-xs text-white/75">
                                Guest Portal
                            </span>
                        </span>
                    </Link>

                    {/* Sign Out */}
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/50 px-4 py-2 text-sm font-medium transition hover:bg-white/10 cursor-pointer"
                    >
                        <LogOut size={16} />
                        Sign out
                    </button>

                </div>

            </header>

            {/* Main Content */}
            <main className="mx-auto max-w-4xl px-6 py-10">

                {error ? (

                    /* Error State */
                    <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">

                        <CircleAlert
                            size={20}
                            className="shrink-0"
                        />

                        <span>{error}</span>

                    </div>

                ) : (

                    <>

                        {/* Active Stay Details */}
                        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs sm:p-8">

                            <div className="flex flex-wrap items-start justify-between gap-4">

                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
                                        Active stay
                                    </p>

                                    <h1 className="mt-1.5 text-2xl font-extrabold text-ink sm:text-3xl">
                                        Welcome to The River Cabana
                                    </h1>
                                </div>

                                <span className="rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-bold text-brand-dark">
                                    Ref: {stay?.reference}
                                </span>

                            </div>

                            {/* Temporary Password Notice */}
                            {stay?.mustChangePassword && (

                                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">

                                    <Info
                                        size={18}
                                        className="mt-0.5 shrink-0 text-amber-700"
                                    />

                                    <span>
                                        You are signed in with a temporary
                                        check-in password. Please ask
                                        reception if you would like a new one.
                                    </span>

                                </div>

                            )}

                            {/* Reservation Information */}
                            <div className="mt-6 grid gap-4 sm:grid-cols-3">

                                {/* Package */}
                                <div className="rounded-xl border border-line bg-surface/60 p-4">

                                    <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">

                                        <BedDouble
                                            size={14}
                                            className="text-brand"
                                        />

                                        Package

                                    </p>

                                    <p className="mt-1.5 text-base font-bold text-ink">
                                        {stay?.package || "--"}
                                    </p>

                                </div>

                                {/* Stay Dates */}
                                <div className="rounded-xl border border-line bg-surface/60 p-4">

                                    <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">

                                        <CalendarDays
                                            size={14}
                                            className="text-brand"
                                        />

                                        Dates

                                    </p>

                                    <p className="mt-1.5 text-sm font-bold text-ink">

                                        {formatStayDate(
                                            stay?.checkInDate
                                        )}

                                        {" – "}

                                        {formatStayDate(
                                            stay?.checkOutDate
                                        )}

                                    </p>

                                </div>

                                {/* Number of Guests */}
                                <div className="rounded-xl border border-line bg-surface/60 p-4">

                                    <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">

                                        <Users
                                            size={14}
                                            className="text-brand"
                                        />

                                        Guests

                                    </p>

                                    <p className="mt-1.5 text-base font-bold text-ink">

                                        {totalGuests} (
                                        {stay?.adults ?? 0} adults

                                        {stay?.children
                                            ? `, ${stay.children} children`
                                            : ""}

                                        )

                                    </p>

                                </div>

                            </div>

                        </div>

                        {/* Guest Services */}
                        <div className="mt-8 space-y-6">

                            <Link
                                href="/guest/bill"
                                className="group block rounded-2xl border border-line bg-white p-6 transition hover:border-brand/40 hover:shadow-xs"
                            >
                                <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                                    <Receipt size={20} />
                                </span>
                                <h2 className="mt-4 text-base font-bold text-ink group-hover:text-brand">
                                    Running bill
                                </h2>
                                <p className="mt-1 text-sm text-muted">
                                    View your itemized stay charges, orders, payments, and live balance due.
                                </p>
                                <span className="mt-3 inline-block text-xs font-bold text-brand group-hover:underline">
                                    View running bill &rarr;
                                </span>
                            </Link>
                        </div>

                    </>

                )}

            </main>

        </div>
    );
}