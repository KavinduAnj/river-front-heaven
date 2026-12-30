"use client";

import { Suspense } from "react";
import { useApi } from "@/lib/useApi";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { CallBar } from "@/components/public/CallBar";

export default function PublicLayout({ children }) {
    const { data } = useApi("/public/contact");

    const phone = data?.phone ?? null;
    const whatsapp = data?.whatsapp ?? null;

    return (
        <>
            <Suspense fallback={null}>
                <PublicHeader />
            </Suspense>

            <main className="min-h-[60vh]">
                {children}
            </main>

            <PublicFooter phone={phone} />

            <div className="h-[68px] sm:h-16" />

            <CallBar
                phone={phone}
                whatsapp={whatsapp}
            />
        </>
    );
}