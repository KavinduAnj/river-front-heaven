
"use client";

import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { api } from "@/lib/api";

export function AvailabilitySearch() {
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSearch(event) {
        event.preventDefault();

        const today = new Date().toISOString().slice(0, 10);

        setError("");
        setResult(null);

        if (!from || !to) {
            setError("Please select both dates.");
            return;
        }

        if (from < today) {
            setError("Check-in date cannot be in the past.");
            return;
        }

        if (to <= from) {
            setError("Check-out must be after check-in.");
            return;
        }

        setLoading(true);

        try {
            const params = new URLSearchParams({ from, to });

            const data = await api(
                `/public/availability?${params}`
            );

            setResult(data);
        } catch (err) {
            setError(
                err.message || "Unable to check availability."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <section
            id="availability"
            className="scroll-mt-6 bg-brand-soft py-12"
        >
            <div className="mx-auto max-w-6xl px-6">

                <div className="mb-8 text-center">
                    <p className="text-xs font-semibold tracking-widest text-brand">
                        PLAN YOUR STAY
                    </p>

                    <h2 className="mt-3 text-3xl font-extrabold">
                        Check Availability
                    </h2>

                    <p className="mt-3 text-muted">
                        Select your preferred dates to check
                        cabana availability.
                    </p>
                </div>

                <form
                    onSubmit={handleSearch}
                    className="grid gap-4 rounded-2xl border border-line bg-white p-6 md:grid-cols-3 md:items-end"
                >
                    <div>
                        <label
                            htmlFor="check-in"
                            className="mb-2 block font-medium"
                        >
                            Check-in Date
                        </label>

                        <input
                            id="check-in"
                            type="date"
                            value={from}
                            disabled={loading}
                            required
                            onChange={(e) => {
                                setFrom(e.target.value);
                                setResult(null);
                                setError("");
                            }}
                            className="w-full rounded-xl border border-line px-4 py-3"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="check-out"
                            className="mb-2 block font-medium"
                        >
                            Check-out Date
                        </label>

                        <input
                            id="check-out"
                            type="date"
                            min={from || undefined}
                            value={to}
                            disabled={loading}
                            required
                            onChange={(e) => {
                                setTo(e.target.value);
                                setResult(null);
                                setError("");
                            }}
                            className="w-full rounded-xl border border-line px-4 py-3"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                        <CalendarCheck size={20} />

                        {loading
                            ? "Checking..."
                            : "Check Availability"}
                    </button>
                </form>

                {error && (
                    <div
                        role="alert"
                        className="mt-5 rounded-xl bg-red-100 p-4 text-red-700"
                    >
                        {error}
                    </div>
                )}

                {result && (
                    <div
                        aria-live="polite"
                        className="mt-6 rounded-2xl border border-line bg-white p-6"
                    >
                        <h3
                            className={`text-xl font-bold ${
                                result.available
                                    ? "text-green-700"
                                    : "text-red-700"
                            }`}
                        >
                            {result.available
                                ? "Cabana is available!"
                                : "Cabana is unavailable"}
                        </h3>

                        <p className="mt-2 text-muted">
                            Number of nights: {result.nights}
                        </p>

                        {result.available && (
                            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                {result.packages.map((pkg) => (
                                    <div
                                        key={pkg.id}
                                        className="rounded-xl border border-line p-5"
                                    >
                                        <h4 className="text-lg font-bold">
                                            {pkg.name}
                                        </h4>

                                        <p className="mt-2 text-muted">
                                            LKR{" "}
                                            {Number(
                                                pkg.pricePerNight
                                            ).toLocaleString()}{" "}
                                            / night
                                        </p>

                                        <p className="mt-3 text-xl font-bold text-brand">
                                            Total: LKR{" "}
                                            {Number(
                                                pkg.total
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {result.available &&
                            result.packages.length === 0 && (
                                <p className="mt-4 text-muted">
                                    No active stay packages.
                                    Please contact the hotel.
                                </p>
                            )}

                        <p className="mt-5 text-sm text-muted">
                            {result.notice}
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}
