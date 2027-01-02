"use client";

import {
    useEffect,
    useState,
    useSyncExternalStore,
} from "react";

import {
    ChevronLeft,
    ChevronRight,
    Check,
    Phone,
    Info,
    CircleAlert,
} from "lucide-react";

import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";

const DAYS = [
    "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat",
];

function subscribe(callback) {
    const timer = setInterval(callback, 60000);
    return () => clearInterval(timer);
}

function getToday() {
    return new Date().toISOString().slice(0, 10);
}

function getServerDate() {
    return "";
}

function formatDate(value) {
    if (!value) return "";

    return new Date(`${value}T00:00:00Z`)
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            timeZone: "UTC",
        });
}

function shiftMonth(month, step) {
    const [year, number] = month.split("-").map(Number);

    return new Date(
        Date.UTC(year, number - 1 + step, 1)
    ).toISOString().slice(0, 7);
}

function getCalendarDays(month) {
    if (!month) return [];

    const [year, number] = month.split("-").map(Number);

    const firstDay = new Date(
        Date.UTC(year, number - 1, 1)
    ).getUTCDay();

    const totalDays = new Date(
        Date.UTC(year, number, 0)
    ).getUTCDate();

    return [
        ...Array(firstDay).fill(null),

        ...Array.from(
            { length: totalDays },
            (_, index) =>
                `${month}-${String(index + 1).padStart(2, "0")}`
        ),
    ];
}

export function AvailabilitySearch({
    selectedPackage,
    previewPackageName,
}) {
    const today = useSyncExternalStore(
        subscribe,
        getToday,
        getServerDate
    );

    const [monthOverride, setMonthOverride] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [calendars, setCalendars] = useState({});
    const [check, setCheck] = useState(null);
    const [rangeError, setRangeError] = useState("");

    const contact = useApi("/public/contact");

    const phone = contact.data?.phone;
    const callHref = phone
        ? `tel:${phone.replace(/[^\d+]/g, "")}`
        : null;

    const month = monthOverride || today.slice(0, 7);

    const calendar = calendars[month];

    const days = getCalendarDays(month);

    const bookedNights = new Set(
        Object.values(calendars).flatMap(
            (item) => item.bookedNights ?? []
        )
    );

    const monthName = month
        ? new Date(`${month}-01T00:00:00Z`)
            .toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
            })
        : "Calendar";

    const nights =
        from && to
            ? Math.round(
                (new Date(to) - new Date(from)) / 86400000
            )
            : 0;

    const packageName =
        selectedPackage?.name ??
        previewPackageName ??
        "No package selected";

    const rangeKey = from && to ? `${from}/${to}` : "";

    const result =
        check?.key === rangeKey
            ? check.data
            : null;

    const searchError =
        check?.key === rangeKey
            ? check.error
            : "";

    const checking = Boolean(
        from && to && check?.key !== rangeKey
    );

    const quote = selectedPackage
        ? result?.packages?.find(
            (pkg) =>
                String(pkg.id) === String(selectedPackage.id)
        )
        : null;

    // Load booked nights for the displayed month.
    useEffect(() => {
        if (!month) return;

        let cancelled = false;

        api(`/public/calendar?month=${month}`)
            .then((data) => {
                if (!cancelled) {
                    setCalendars((previous) => ({
                        ...previous,
                        [month]: {
                            bookedNights:
                                data.bookedNights ?? [],
                        },
                    }));
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setCalendars((previous) => ({
                        ...previous,
                        [month]: {
                            bookedNights: [],
                            error: true,
                        },
                    }));
                }
            });

        return () => {
            cancelled = true;
        };
    }, [month]);

    // Confirm the selected date range with the backend.
    useEffect(() => {
        if (!from || !to) return;

        let cancelled = false;
        const key = `${from}/${to}`;

        const params = new URLSearchParams({ from, to });

        api(`/public/availability?${params}`)
            .then((data) => {
                if (!cancelled) {
                    setCheck({
                        key,
                        data,
                        error: "",
                    });
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setCheck({
                        key,
                        data: null,
                        error:
                            "Live availability could not be confirmed. Please contact the hotel.",
                    });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [from, to]);

    function selectDay(day) {
        setRangeError("");

        if (!from || to || day <= from) {
            if (bookedNights.has(day)) return;

            setCheck(null);
            setFrom(day);
            setTo("");
            return;
        }

        const hasBookedNight = [...bookedNights].some(
            (night) => night >= from && night < day
        );

        if (hasBookedNight) {
            setRangeError(
                "Your selected range contains a booked night."
            );
            return;
        }

        setCheck(null);
        setTo(day);
    }

    const available = result?.available === true;
    const unavailable = result?.available === false;

    let statusMessage =
        "Select your arrival and departure dates.";

    if (from && !to) {
        statusMessage = "Select your departure date.";
    }

    if (checking) {
        statusMessage = "Checking availability...";
    }

    if (available) {
        statusMessage =
            `Available ${formatDate(from)} – ${formatDate(to)}` +
            ` · ${nights} ${nights === 1 ? "night" : "nights"}` +
            (quote
                ? ` · ${quote.name} · LKR ${Number(quote.total).toLocaleString()}`
                : " · Package price not confirmed");
    }

    if (unavailable) {
        statusMessage =
            "The cabana is unavailable for your selected dates.";
    }

    if (searchError) {
        statusMessage = searchError;
    }

    if (rangeError) {
        statusMessage = rangeError;
    }

    return (
        <section
            id="availability"
            className="scroll-mt-6 bg-surface py-16"
        >
            <div className="mx-auto max-w-[1180px] px-4 sm:px-6">

                {/* Section Heading */}
                <div className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                        PLAN YOUR ESCAPE
                    </p>

                    <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink">
                        Check availability
                    </h2>

                    <p className="mt-2.5 text-sm text-muted">
                        Choose any free arrival and departure
                        dates. Booked nights are unavailable.
                    </p>
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2.35fr)_minmax(290px,1fr)]">

                    {/* Calendar */}
                    <div className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">

                        {/* Month Navigation */}
                        <div className="mb-6 grid grid-cols-[auto_1fr_auto] items-center gap-3">
                            <button
                                type="button"
                                aria-label="Previous month"
                                disabled={
                                    !month ||
                                    month <= today.slice(0, 7)
                                }
                                onClick={() =>
                                    setMonthOverride(
                                        shiftMonth(month, -1)
                                    )
                                }
                                className="grid size-9 place-items-center rounded-full border border-line text-brand transition hover:bg-brand-soft disabled:opacity-40"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <h3 className="text-center text-lg font-bold text-ink">
                                {monthName}
                            </h3>

                            <button
                                type="button"
                                aria-label="Next month"
                                disabled={!month}
                                onClick={() =>
                                    setMonthOverride(
                                        shiftMonth(month, 1)
                                    )
                                }
                                className="grid size-9 place-items-center rounded-full border border-line text-brand transition hover:bg-brand-soft disabled:opacity-40"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>

                        {/* Weekdays */}
                        <div className="mb-3 grid grid-cols-7 gap-1">
                            {DAYS.map((day) => (
                                <div
                                    key={day}
                                    className="py-2 text-center text-xs font-medium text-muted"
                                >
                                    {day}
                                </div>
                            ))}
                        </div>

                        {/* Calendar Days */}
                        <div className="grid grid-cols-7 gap-1">
                            {days.map((day, index) => {
                                if (!day) {
                                    return (
                                        <div
                                            key={`empty-${index}`}
                                            className="h-11 sm:h-14"
                                        />
                                    );
                                }

                                const isBooked =
                                    bookedNights.has(day);

                                const isPast = day < today;

                                const canCheckout =
                                    from && !to && day > from;

                                const disabled =
                                    isPast ||
                                    (isBooked && !canCheckout);

                                const isEndpoint =
                                    day === from || day === to;

                                const isBetween =
                                    from &&
                                    to &&
                                    day > from &&
                                    day < to;

                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        disabled={disabled}
                                        aria-label={
                                            `${formatDate(day)}` +
                                            (isBooked
                                                ? ", booked night"
                                                : "")
                                        }
                                        aria-pressed={
                                            Boolean(
                                                isEndpoint ||
                                                isBetween
                                            )
                                        }
                                        onClick={() =>
                                            selectDay(day)
                                        }
                                        className={`h-11 rounded-lg text-sm font-medium transition sm:h-14 ${
                                            isEndpoint
                                                ? "bg-brand font-bold text-white"
                                                : isBetween
                                                    ? "bg-brand-soft text-brand"
                                                    : disabled
                                                        ? "cursor-not-allowed text-gray-300 line-through"
                                                        : isBooked
                                                            ? "text-gray-400 line-through"
                                                            : "text-ink hover:bg-brand-soft"
                                        }`}
                                    >
                                        {Number(
                                            day.slice(-2)
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {(!calendar || calendar.error) && (
                            <p
                                role="status"
                                className="mt-4 text-xs text-muted"
                            >
                                {calendar?.error
                                    ? "Calendar preview only. Live booked dates could not be loaded."
                                    : "Loading booked dates..."}
                            </p>
                        )}
                    </div>

                    {/* Selection Summary */}
                    <aside className="rounded-2xl bg-brand p-6 text-white shadow-sm sm:p-7">

                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/65">
                            YOUR SELECTION
                        </p>

                        <h3 className="mt-3 text-xl font-bold">
                            {from && to
                                ? `${formatDate(from)} – ${formatDate(to)}`
                                : from
                                    ? `${formatDate(from)} – ...`
                                    : "Select your dates"}
                        </h3>

                        <p className="mt-2 text-sm text-white/75">
                            {nights}{" "}
                            {nights === 1 ? "night" : "nights"}
                            {" · "}
                            {packageName}
                        </p>

                        {quote && (
                            <p className="mt-4 text-xl font-bold">
                                LKR{" "}
                                {Number(
                                    quote.total
                                ).toLocaleString()}
                            </p>
                        )}

                        <div className="my-6 border-t border-white/20" />

                        <h4 className="text-sm font-semibold">
                            Calendar guide
                        </h4>

                        <div className="mt-4 space-y-3.5 text-xs text-white/85">

                            <div className="flex items-center gap-3">
                                <span className="size-4 shrink-0 rounded-md bg-white ring-1 ring-white/50" />
                                Free to select
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="size-4 shrink-0 rounded-md bg-brand-soft ring-1 ring-white/60" />
                                Your chosen range
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="size-4 shrink-0 rounded-md bg-gray-300 ring-1 ring-white/50" />
                                Booked – unavailable
                            </div>

                        </div>

                        <p className="mt-6 text-xs leading-relaxed text-white/70">
                            Rates are shown for your selected
                            package. Final confirmation is by phone.
                        </p>

                    </aside>
                </div>

                {/* Availability Result */}
                <div
                    aria-live="polite"
                    className={`mt-6 flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                        unavailable || rangeError
                            ? "border-red-200 bg-red-50 text-red-800"
                            : available
                                ? "border-green-200 bg-green-50 text-green-800"
                                : "border-line bg-white text-brand"
                    }`}
                >
                    <div className="flex items-center gap-3">

                        <span
                            className={`grid size-10 shrink-0 place-items-center rounded-full ${
                                available
                                    ? "bg-green-800 text-white"
                                    : "bg-brand-soft text-brand"
                            }`}
                        >
                            {available ? (
                                <Check size={20} />
                            ) : unavailable || rangeError ? (
                                <CircleAlert size={20} />
                            ) : (
                                <Info size={20} />
                            )}
                        </span>

                        <p className="text-sm font-medium">
                            {statusMessage}
                        </p>

                    </div>

                    {callHref ? (
                        <a
                            href={callHref}
                            className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-brand bg-white px-5 py-3 text-sm font-semibold text-brand hover:bg-brand-soft"
                        >
                            <Phone size={16} />
                            Call to book
                        </a>
                    ) : (
                        <button
                            type="button"
                            disabled
                            title="Hotel phone number unavailable"
                            className="flex shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-muted opacity-60"
                        >
                            <Phone size={16} />
                            Call to book
                        </button>
                    )}

                </div>

            </div>
        </section>
    );
}