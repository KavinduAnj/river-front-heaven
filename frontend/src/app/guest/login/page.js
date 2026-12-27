"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CircleAlert, Eye, EyeOff, KeyRound, Waves } from "lucide-react";
import { guestApi, setGuestToken } from "@/lib/api";

export default function GuestLoginPage() {
    const router = useRouter();
    const [reference, setReference] = useState("");
    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function onSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const data = await guestApi("/auth/guest/login", {
                method: "POST",
                body: { reference: reference.trim().toUpperCase(), password },
            });
            setGuestToken(data.token);
            router.replace("/guest");
        } catch (err) {
            if (!err.status) {
                setError("Cannot reach the server. Please make sure the backend is running.");
            } else if (err.status === 401) {
                setError("Incorrect booking reference or password");
            } else {
                setError(err.message);
            }
            setLoading(false);
        }
    }

    const inputClass = `h-14 w-full rounded-xl border px-4 outline-none focus:ring-2 focus:ring-brand/30 ${
        error ? "border-red-600" : "border-line"
    }`;

    return (
        <div className="min-h-screen bg-surface p-4">
            <div
                className="relative flex min-h-[calc(100vh-2rem)] flex-col items-center justify-center rounded-3xl p-6 text-white"
                style={{ backgroundImage: "linear-gradient(135deg, #0b4f5c, #0a3640)" }}
            >
                <div className="absolute left-8 top-8 flex items-center gap-2 text-sm font-medium tracking-wide">
                    <KeyRound size={18} /> GUEST PORTAL
                </div>
                <Link
                    href="/"
                    className="absolute right-8 top-8 inline-flex items-center gap-1.5 text-sm text-white/80 transition hover:text-white"
                >
                    <ArrowLeft size={16} /> Back to home
                </Link>

                <form
                    onSubmit={onSubmit}
                    className="w-full max-w-[480px] rounded-2xl bg-white p-8 text-ink shadow-xl sm:p-10"
                >
                    <div className="flex items-center justify-center gap-3">
                        <span className="grid size-10 place-items-center rounded-full bg-brand text-white">
                            <Waves size={20} />
                        </span>
                        <div>
                            <div className="font-bold leading-tight">River Front Heaven</div>
                            <div className="text-sm text-muted">Sri Lanka</div>
                        </div>
                    </div>

                    <h1 className="mt-6 text-center text-3xl font-extrabold">Guest sign in</h1>
                    <p className="mt-2 text-center text-muted">
                        Enter your booking reference and the password provided at check-in.
                    </p>

                    <label htmlFor="reference" className="mt-6 block text-sm font-semibold">
                        Booking reference
                    </label>
                    <input
                        id="reference"
                        className={`${inputClass} mt-2 uppercase`}
                        placeholder="e.g. RFH-1024"
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        autoComplete="username"
                        required
                    />

                    <label htmlFor="password" className="mt-4 block text-sm font-semibold">
                        Portal password
                    </label>
                    <div className="relative mt-2">
                        <input
                            id="password"
                            className={`${inputClass} pr-12`}
                            type={show ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShow(!show)}
                            aria-label={show ? "Hide password" : "Show password"}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-brand cursor-pointer"
                        >
                            {show ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-5 h-14 w-full rounded-xl bg-accent font-bold text-ink transition hover:bg-accent-dark disabled:opacity-60 cursor-pointer"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>

                    {error && (
                        <div
                            role="alert"
                            className="mt-4 flex items-center gap-2 rounded-xl bg-red-100 p-4 text-sm text-red-800"
                        >
                            <CircleAlert size={18} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
                        Need help signing in? Please ask reception.
                    </p>
                </form>

                <div className="mt-6 rounded-xl bg-white/15 px-4 py-3 text-sm">
                    Active from check-in until check-out for current guests.
                </div>
            </div>
        </div>
    );
}

