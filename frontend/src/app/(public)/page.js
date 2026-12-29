"use client";

import { useState } from "react";
import { useApi } from "@/lib/useApi";
import { CabanaHero } from "@/components/public/CabanaHero";
import { PackageList } from "@/components/public/PackageList";
import { AvailabilitySearch } from "@/components/public/AvailabilitySearch";

export default function Home() {
    const cabana = useApi("/public/cabana");

    const packageRequest = useApi("/public/packages");

    const packages = packageRequest.data?.data ?? [];

    const [selectedId, setSelectedId] = useState(null);

    const selectedPackage =
        packages.find((pkg) => pkg.id === selectedId) ??
        packages[0] ??
        null;

    return (
        <>
            <CabanaHero
                cabana={cabana.data}
                error={cabana.error}
            />

            <PackageList
                packages={packages}
                selectedId={selectedPackage?.id}
                onSelect={setSelectedId}
                loading={
                    !packageRequest.data &&
                    !packageRequest.error
                }
                error={packageRequest.error}
            />

            <AvailabilitySearch
                selectedPackage={selectedPackage}
            />
        </>
    );
}