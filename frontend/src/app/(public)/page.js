"use client";
import { useApi } from "@/lib/useApi";
import { CabanaHero } from "@/components/public/CabanaHero";

export default function Home() {
    const cabana = useApi("/public/cabana");

    return (
        <>
            {cabana.error && (
                <p className="mx-auto mt-6 max-w-6xl px-6 text-red-700">We could not load the details. Please call the hotel.</p>
            )}
            <CabanaHero cabana={cabana.data} />
        </>
    );
}