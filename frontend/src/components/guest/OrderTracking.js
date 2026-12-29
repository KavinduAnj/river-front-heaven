"use client";

import {
    ClipboardList,
    Clock,
    ChefHat,
    PackageCheck,
    CheckCircle2,
    XCircle,
    RefreshCw,
    LoaderCircle,
    CircleAlert,
} from "lucide-react";

const STATUS_STEPS = [
    {
        value: "PLACED",
        label: "Order Placed",
        icon: ClipboardList,
    },
    {
        value: "PREPARING",
        label: "Preparing",
        icon: ChefHat,
    },
    {
        value: "READY",
        label: "Ready",
        icon: PackageCheck,
    },
    {
        value: "DELIVERED",
        label: "Delivered",
        icon: CheckCircle2,
    },
];

function formatPrice(value) {
    if (value == null || !Number.isFinite(Number(value))) {
        return "—";
    }

    return `LKR ${Number(value).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-LK", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function OrderStatus({ status }) {
    if (status === "CANCELLED") {
        return (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                <XCircle size={20} />
                Order Cancelled
            </div>
        );
    }

    const currentStep = STATUS_STEPS.findIndex(
        (step) => step.value === status
    );

    return (
        <div className="grid grid-cols-4 gap-2">

            {STATUS_STEPS.map((step, index) => {
                const Icon = step.icon;
                const completed = index <= currentStep;
                const current = index === currentStep;

                return (
                    <div
                        key={step.value}
                        className="flex flex-col items-center text-center"
                        aria-current={current ? "step" : undefined}
                    >
                        <div
                            className={`grid size-10 place-items-center rounded-full ${
                                completed
                                    ? "bg-brand text-white"
                                    : "bg-gray-100 text-gray-400"
                            } ${
                                current
                                    ? "ring-4 ring-brand/15"
                                    : ""
                            }`}
                        >
                            <Icon size={18} />
                        </div>

                        <p
                            className={`mt-2 text-xs font-medium ${
                                completed
                                    ? "text-brand"
                                    : "text-muted"
                            }`}
                        >
                            {step.label}
                        </p>
                    </div>
                );
            })}

        </div>
    );
}

export function OrderTracking({
    orders = [],
    loading = false,
    error = "",
    onRefresh,
}) {
    return (
        <section className="space-y-5">

            {/* Section heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                    <h2 className="text-2xl font-extrabold text-ink">
                        My Orders
                    </h2>

                    <p className="mt-2 text-sm text-muted">
                        View your orders and track their progress.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading || !onRefresh}
                    className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-brand disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>

            </div>

            {/* Loading state */}
            {loading ? (
                <div
                    role="status"
                    className="rounded-2xl border border-line bg-white p-12 text-center"
                >
                    <LoaderCircle
                        size={32}
                        className="mx-auto animate-spin text-brand"
                    />

                    <p className="mt-3 text-sm text-muted">
                        Loading your orders...
                    </p>
                </div>

            ) : error ? (

                /* Error state */
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700"
                >
                    <CircleAlert
                        size={20}
                        className="shrink-0"
                    />

                    <div>
                        <h3 className="font-bold">
                            Unable to load orders
                        </h3>

                        <p className="mt-1 text-sm">
                            {error}
                        </p>
                    </div>
                </div>

            ) : orders.length === 0 ? (

                /* Empty state */
                <div className="rounded-2xl border border-line bg-white p-12 text-center">

                    <ClipboardList
                        size={48}
                        className="mx-auto text-brand/40"
                    />

                    <h3 className="mt-4 font-bold text-ink">
                        No orders yet
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        Your food and beverage orders will appear here.
                    </p>

                </div>

            ) : (

                /* Order history */
                <div className="space-y-5">

                    {orders.map((order) => (
                        <article
                            key={order.id}
                            className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"
                        >

                            {/* Order heading */}
                            <div className="flex flex-wrap items-start justify-between gap-3">

                                <div>
                                    <h3 className="text-lg font-bold text-ink">
                                        Order #{order.id}
                                    </h3>

                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                                        <Clock size={14} />
                                        {formatDate(order.createdAt)}
                                    </p>
                                </div>

                                <span
                                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                                        order.status === "CANCELLED"
                                            ? "bg-red-100 text-red-700"
                                            : order.status === "DELIVERED"
                                                ? "bg-emerald-100 text-emerald-700"
                                                : "bg-brand-soft text-brand-dark"
                                    }`}
                                >
                                    {order.status || "Unknown"}
                                </span>

                            </div>

                            {/* Status tracker */}
                            <div className="my-6 rounded-xl bg-surface p-4">
                                <OrderStatus status={order.status} />
                            </div>

                            {/* Ordered items */}
                            <div className="space-y-3">

                                <h4 className="text-sm font-bold text-ink">
                                    Ordered Items
                                </h4>

                                {(order.items || []).map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-start justify-between gap-3 border-b border-line pb-3"
                                    >

                                        <div className="min-w-0">

                                            <p className="break-words text-sm font-semibold text-ink">
                                                {item.menuItem?.name ||
                                                    item.name ||
                                                    "Menu item"}
                                            </p>

                                            {item.customization && (
                                                <p className="mt-1 break-words text-xs text-muted">
                                                    {item.customization}
                                                </p>
                                            )}

                                        </div>

                                        <span className="shrink-0 text-sm font-semibold text-brand">
                                            × {item.quantity}
                                        </span>

                                    </div>
                                ))}

                            </div>

                            {/* Special notes */}
                            {order.specialNotes && (
                                <div className="mt-4 rounded-xl bg-brand-soft p-3">

                                    <p className="text-xs font-bold text-brand">
                                        Special Requests
                                    </p>

                                    <p className="mt-1 break-words text-sm text-ink">
                                        {order.specialNotes}
                                    </p>

                                </div>
                            )}

                            {/* Order total */}
                            <div className="mt-5 flex items-center justify-between border-t border-line pt-4">

                                <span className="font-bold text-ink">
                                    Order Total
                                </span>

                                <span className="text-lg font-extrabold text-brand">
                                    {formatPrice(order.totalCost)}
                                </span>

                            </div>

                        </article>
                    ))}

                </div>

            )}

        </section>
    );
}