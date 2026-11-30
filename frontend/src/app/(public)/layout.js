"use client";
import { Suspense } from "react";
import { useApi } from "@/lib/useApi";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { CallBar } from "@/components/public/CallBar";

// The frame around every public page: header, footer and the "Call to book" bar
export default function PublicLayout({ children }) {
    const { data } = useApi("/public/contact");
    const phone = data?.phone ?? null;

    return (
        <>
            <Suspense fallback={null}>
                <PublicHeader />
            </Suspense>
            <main className="min-h-[60vh]">{children}</main>
            <PublicFooter phone={phone} />
            <div className="h-16" /> {/* room for the fixed call bar, so it never hides the footer */}
            <CallBar phone={phone} />
        </>
    );
}