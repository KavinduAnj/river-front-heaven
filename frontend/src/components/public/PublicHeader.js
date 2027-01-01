"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Waves, User, Menu, X } from "lucide-react";

const LINKS = [
    { href: "/", label: "The cabana" },
    { href: "/activities", label: "Safaris & activities" },
];

export function PublicHeader() {
    const pathname = usePathname();
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <header className="bg-brand text-white">
            <div className="mx-auto flex h-20 max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
                <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className="flex shrink-0 items-center gap-3"
                >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/70">
                        <Waves size={20} />
                    </span>
                    <span>
                        <span className="block font-bold leading-tight">River Front Heaven</span>
                        <span className="block text-sm text-white/70">Sri Lanka</span>
                    </span>
                </Link>

                <nav className="hidden items-center gap-7 text-sm sm:flex">
                    {LINKS.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            className={`whitespace-nowrap pb-1 transition ${pathname === href ? "border-b-2 border-accent font-semibold text-white" : "text-white/90 hover:text-white"}`}
                        >
                            {label}
                        </Link>
                    ))}
                    <Link
                        href="/guest/login"
                        className="flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/60 px-4 py-2.5 font-medium transition hover:bg-white/10"
                    >
                        <User size={16} /> Guest login
                    </Link>
                </nav>

                <button
                    type="button"
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                    aria-controls="public-mobile-nav"
                    onClick={() => setMenuOpen((open) => !open)}
                    className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/60 text-white transition hover:bg-white/10 sm:hidden"
                >
                    {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            {menuOpen && (
                <nav
                    id="public-mobile-nav"
                    className="border-t border-white/15 bg-brand px-4 py-4 sm:hidden"
                >
                    <div className="mx-auto flex max-w-[1180px] flex-col gap-2 text-sm">
                        {LINKS.map(({ href, label }) => (
                            <Link
                                key={href}
                                href={href}
                                onClick={() => setMenuOpen(false)}
                                className={`rounded-xl px-3 py-2.5 transition ${pathname === href ? "bg-white/10 font-semibold text-white" : "text-white/90 hover:bg-white/10 hover:text-white"}`}
                            >
                                {label}
                            </Link>
                        ))}
                        <Link
                            href="/guest/login"
                            onClick={() => setMenuOpen(false)}
                            className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-white/60 px-4 py-2.5 font-medium text-white transition hover:bg-white/10"
                        >
                            <User size={16} /> Guest login
                        </Link>
                    </div>
                </nav>
            )}
        </header>
    );
}