"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Waves, User } from "lucide-react";

const LINKS = [
    { href: "/", label: "The cabana" },
    { href: "/activities", label: "Safaris & activities" },
];

export function PublicHeader() {
    const pathname = usePathname();
    return (
        <header className="bg-brand text-white">
            <div className="mx-auto flex h-22 max-w-6xl items-center justify-between px-6">
                <Link href="/" className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full border border-white/70">
                        <Waves size={20} />
                    </span>
                    <span>
                        <span className="block font-bold leading-tight">River Front Heaven</span>
                        <span className="block text-sm text-white/70">Sri Lanka</span>
                    </span>
                </Link>

                <nav className="flex items-center gap-6 text-sm">
                    {LINKS.map(({ href, label }) => (
                        <Link
                            key={href}
                            href={href}
                            className={`hidden pb-1 sm:inline ${pathname === href ? "border-b-2 border-accent font-semibold" : "text-white/90 hover:text-white"}`}
                        >
                            {label}
                        </Link>
                    ))}
                    <Link href="/guest/login" className="flex items-center gap-2 rounded-xl border border-white/60 px-4 py-2.5 font-medium hover:bg-white/10">
                        <User size={16} /> Guest login
                    </Link>
                </nav>
            </div>
        </header>
    );
}