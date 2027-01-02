"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
    Home,
    UtensilsCrossed,
    ClipboardList,
    Receipt,
    ArrowUpRight,
    Compass,
    CalendarDays,
    BedDouble,
    Users,
    LogOut,
    CircleAlert,
    Info,
} from "lucide-react";

import {
    clearGuestToken,
    getGuestToken,
    guestApi,
} from "@/lib/api";

import { GuestOrdering } from "@/components/guest/GuestOrdering";
import {
    connectGuestSocket,
    disconnectGuestSocket,
} from "@/lib/socket";
import { Logo } from "@/components/Logo";

function formatStayDate(value) {
    if (!value) return "--";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value).slice(0, 10);
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function ServiceCard({
    icon: Icon,
    title,
    description,
    onClick,
    href,
}) {
    const className =
        "group block w-full rounded-2xl border border-line bg-white p-6 text-left shadow-sm transition hover:border-brand hover:shadow-md cursor-pointer";

    const content = (
        <>
            <div className="flex items-start justify-between">
                <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Icon size={24} />
                </span>

                <ArrowUpRight
                    size={20}
                    className="text-muted transition group-hover:text-brand"
                />
            </div>

            <h2 className="mt-6 text-lg font-bold text-ink">
                {title}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-muted">
                {description}
            </p>
        </>
    );

    if (href) {
        return (
            <Link href={href} className={className}>
                {content}
            </Link>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            className={className}
        >
            {content}
        </button>
    );
}

export default function GuestStayPage() {
    const router = useRouter();

    const [stay, setStay] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("home");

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


    // Listen for real-time reservation updates.
    useEffect(() => {
        if (!getGuestToken()) return;

        const socket = connectGuestSocket();
        if (!socket) return;

        const handleReservationUpdate = async () => {
            try {
                // Refresh the guest's stay details after a reservation update.
                const data = await guestApi("/guest/stay");
                setStay(data);
            } catch (err) {
                if (err.status !== 401) {
                    setError(
                        err.message || "Could not refresh your stay details."
                    );
                }
            }
        };

        socket.on("guest:reservation-updated", handleReservationUpdate);

        return () => {
            socket.off("guest:reservation-updated", handleReservationUpdate);
            disconnectGuestSocket();
        };
    }, []);


    function handleSignOut() {
        clearGuestToken();
        router.replace("/guest/login");
    }

    const navigation = [
        {
            id: "home",
            label: "Home",
            icon: Home,
        },
        {
            id: "menu",
            label: "Menu",
            icon: UtensilsCrossed,
        },
        {
            id: "orders",
            label: "Orders",
            icon: ClipboardList,
        },
        {
            id: "bill",
            label: "Bill",
            icon: Receipt,
        },
    ];

    const orderingVisible = [
        "menu",
        "cart",
        "orders",
    ].includes(activeTab);

    const totalGuests =
        Number(stay?.adults || 0) +
        Number(stay?.children || 0);

    if (loading) {
        return (
            <div className="grid min-h-screen place-items-center bg-surface text-sm text-muted">
                Loading your stay...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface">

            {/* Header */}
            <header className="bg-brand text-white">
                <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">

                    <Link
                        href="/guest"
                        className="flex items-center gap-3"
                    >
                        <Logo className="size-11 rounded-full border border-white/70" />

                        <span>
                            <span className="block font-bold leading-tight sm:text-lg">
                                River Front Heaven
                            </span>

                            <span className="block text-xs text-white/75">
                                Sri Lanka
                            </span>
                        </span>
                    </Link>

                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex items-center gap-2 rounded-xl border border-white/40 px-3 py-2 text-sm font-medium transition hover:bg-white/10 cursor-pointer"
                    >
                        <LogOut size={16} />
                        Sign out
                    </button>

                </div>
            </header>

            {/* Navigation */}
            <nav
                aria-label="Guest navigation"
                className="border-b border-line bg-white"
            >
                <div className="mx-auto grid max-w-7xl grid-cols-4 gap-1 px-3 py-3 sm:flex sm:gap-3 sm:px-8">

                    {navigation.map((item) => {
                        const Icon = item.icon;

                        const selected =
                            activeTab === item.id ||
                            (item.id === "menu" &&
                                activeTab === "cart");

                        return (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() =>
                                    setActiveTab(item.id)
                                }
                                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold transition sm:px-6 sm:text-sm cursor-pointer ${selected
                                        ? "bg-brand-soft text-brand"
                                        : "text-muted hover:bg-surface"
                                    }`}
                            >
                                <Icon size={17} />
                                {item.label}
                            </button>
                        );
                    })}

                </div>
            </nav>

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">

                {error ? (
                    <div
                        role="alert"
                        className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
                    >
                        <CircleAlert
                            size={20}
                            className="shrink-0"
                        />
                        {error}
                    </div>
                ) : (
                    <>
                        {/* Home Dashboard */}
                        {activeTab === "home" && (
                            <>
                                <div className="mb-8">
                                    <p className="text-sm font-semibold text-brand">
                                        The River Cabana
                                    </p>

                                    <h1 className="mt-2 text-3xl font-extrabold text-ink sm:text-4xl">
                                        Welcome to River Front Heaven
                                    </h1>

                                    <p className="mt-3 text-sm text-muted">
                                        Everything you need for a comfortable stay.
                                    </p>
                                </div>

                                {stay?.mustChangePassword && (
                                    <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                        <Info
                                            size={18}
                                            className="shrink-0"
                                        />

                                        <p>
                                            You are signed in with a temporary
                                            check-in password. Please ask
                                            reception if you would like a new one.
                                        </p>
                                    </div>
                                )}

                                <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">

                                    {/* Service Cards */}
                                    <div className="grid gap-5 sm:grid-cols-2">

                                        <ServiceCard
                                            icon={UtensilsCrossed}
                                            title="Order food and drinks"
                                            description="Browse our menu and enjoy dining during your stay."
                                            onClick={() =>
                                                setActiveTab("menu")
                                            }
                                        />

                                        <ServiceCard
                                            icon={Compass}
                                            title="Activities and safaris"
                                            description="Discover outdoor activities and exciting experiences."
                                            href="/activities"
                                        />

                                        <ServiceCard
                                            icon={ClipboardList}
                                            title="My orders"
                                            description="View your orders and track their current status."
                                            onClick={() =>
                                                setActiveTab("orders")
                                            }
                                        />

                                        <ServiceCard
                                            icon={Receipt}
                                            title="My bill"
                                            description="View your stay charges and billing information."
                                            onClick={() =>
                                                setActiveTab("bill")
                                            }
                                        />

                                    </div>

                                    {/* Right Sidebar */}
                                    <aside className="space-y-5">

                                        {/* Running Bill */}
                                        <div className="rounded-2xl bg-brand p-6 text-white shadow-sm">

                                            <div className="flex items-center gap-2">
                                                <Receipt size={20} />
                                                <h2 className="font-semibold">
                                                    Running bill
                                                </h2>
                                            </div>

                                            <p className="mt-5 text-sm text-white/75">
                                                Current total
                                            </p>

                                            <p className="mt-2 text-3xl font-extrabold">
                                                LKR --
                                            </p>

                                            <p className="mt-3 text-xs text-white/75">
                                                Live billing information is not yet connected.
                                            </p>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveTab("bill")
                                                }
                                                className="mt-5 w-full rounded-xl border border-white/40 px-4 py-3 text-sm font-semibold transition hover:bg-white/10 cursor-pointer"
                                            >
                                                View bill details
                                            </button>

                                        </div>

                                        {/* Stay Details */}
                                        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">

                                            <h2 className="text-lg font-bold text-ink">
                                                Your stay
                                            </h2>

                                            <div className="mt-5 space-y-5">

                                                <div className="flex gap-3">
                                                    <CalendarDays
                                                        size={20}
                                                        className="shrink-0 text-brand"
                                                    />
                                                    <div>
                                                        <p className="text-xs text-muted">
                                                            Check-in
                                                        </p>
                                                        <p className="mt-1 font-semibold text-ink">
                                                            {formatStayDate(
                                                                stay?.checkInDate
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex gap-3">
                                                    <CalendarDays
                                                        size={20}
                                                        className="shrink-0 text-brand"
                                                    />
                                                    <div>
                                                        <p className="text-xs text-muted">
                                                            Check-out
                                                        </p>
                                                        <p className="mt-1 font-semibold text-ink">
                                                            {formatStayDate(
                                                                stay?.checkOutDate
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex gap-3">
                                                    <BedDouble
                                                        size={20}
                                                        className="shrink-0 text-brand"
                                                    />
                                                    <div>
                                                        <p className="text-xs text-muted">
                                                            Package
                                                        </p>
                                                        <p className="mt-1 font-semibold text-ink">
                                                            {stay?.package || "--"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex gap-3">
                                                    <Users
                                                        size={20}
                                                        className="shrink-0 text-brand"
                                                    />
                                                    <div>
                                                        <p className="text-xs text-muted">
                                                            Guests
                                                        </p>
                                                        <p className="mt-1 font-semibold text-ink">
                                                            {totalGuests} guests
                                                        </p>
                                                    </div>
                                                </div>

                                            </div>

                                            <div className="mt-5 border-t border-line pt-4 text-xs text-muted">
                                                Booking reference

                                                <p className="mt-1 text-sm font-bold text-brand">
                                                    {stay?.reference || "--"}
                                                </p>
                                            </div>

                                        </div>
                                    </aside>

                                </div>
                            </>
                        )}

                        {/* Ordering - keep mounted to preserve cart */}
                        <div hidden={!orderingVisible}>
                            <GuestOrdering
                                activeTab={activeTab}
                                setActiveTab={setActiveTab}
                            />
                        </div>

                        {/* Billing */}
                        {activeTab === "bill" && (
                            <div className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">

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


                        )}

                    </>
                )}

            </main>

            <footer className="mt-8 border-t border-line bg-white px-4 py-6 text-center text-xs text-muted">
                River Front Heaven · Guest Portal
            </footer>

        </div>
    );
}
