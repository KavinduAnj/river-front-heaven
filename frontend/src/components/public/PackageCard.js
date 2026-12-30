"use client";

import {
    Users,
    Check,
    Circle,
    CircleCheck,
} from "lucide-react";

function StayCard({
    title,
    capacity,
    price,
    inclusions,
    selected,
    onSelect,
    groupName,
}) {
    return (
        <label
            className={`flex h-full min-h-[260px] cursor-pointer flex-col rounded-2xl border bg-white p-6 shadow-sm transition focus-within:ring-2 focus-within:ring-brand sm:p-7 ${
                selected
                    ? "border-2 border-brand"
                    : "border-line hover:border-brand"
            }`}
        >
            <input
                type="radio"
                name={groupName}
                checked={selected}
                onChange={onSelect}
                className="sr-only"
            />

            <span className="flex items-center justify-between gap-3">
                <span className="text-lg font-bold text-ink">
                    {title}
                </span>

                {selected ? (
                    <span className="flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                        <CircleCheck size={18} />
                        Selected
                    </span>
                ) : (
                    <Circle
                        size={20}
                        className="text-gray-300"
                    />
                )}
            </span>

            <span className="mt-2 flex items-center gap-2 text-xs text-muted">
                <Users size={15} />
                {capacity}
            </span>

            <span className="mt-5 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-brand">
                    LKR {price}
                </span>

                <span className="text-xs text-muted">
                    / night
                </span>
            </span>

            <span className="mt-5 block space-y-3">
                {inclusions.map((item, index) => (
                    <span
                        key={index}
                        className="flex items-center gap-3 text-sm text-muted"
                    >
                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-green-100 text-green-700">
                            <Check size={13} />
                        </span>

                        {item}
                    </span>
                ))}
            </span>
        </label>
    );
}

export function PackageCard({ pkg, selected, onSelect }) {
    const maxGuests =
        Number(pkg.maxAdults) + Number(pkg.maxChildren ?? 0);

    return (
        <StayCard
            title={pkg.name}
            capacity={`Up to ${maxGuests} guests`}
            price={Number(pkg.pricePerNight).toLocaleString()}
            inclusions={pkg.inclusions ?? []}
            selected={selected}
            onSelect={() => onSelect(pkg.id)}
            groupName="stay-package"
        />
    );
}

export function PackagePreviewCard({
    title,
    capacity,
    inclusions,
    selected,
    onSelect,
}) {
    return (
        <StayCard
            title={title}
            capacity={capacity}
            price="[price]"
            inclusions={inclusions}
            selected={selected}
            onSelect={onSelect}
            groupName="preview-stay-package"
        />
    );
}