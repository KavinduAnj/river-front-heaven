"use client";

import { useState } from "react";

import {
    Search,
    UtensilsCrossed,
    LoaderCircle,
    CircleAlert,
    RefreshCw,
} from "lucide-react";

import { MenuItemCard } from "./MenuItemCard";

const CATEGORY_ORDER = [
    "breakfast",
    "mains",
    "snacks",
    "drinks",
    "desserts",
];

export function GuestMenu({
    items = [],
    loading = false,
    error = "",
    onAdd,
    onRetry,
    cartItems = [],
}) {
    const [selectedCategory, setSelectedCategory] =
        useState(null);

    const [search, setSearch] = useState("");

    const categories = Array.from(
        new Set(
            items
                .map((item) => item.category?.name)
                .filter(Boolean)
        )
    ).sort((a, b) => {
        const first = CATEGORY_ORDER.indexOf(a.toLowerCase());
        const second = CATEGORY_ORDER.indexOf(b.toLowerCase());

        return (
            (first === -1 ? 99 : first) -
            (second === -1 ? 99 : second)
        );
    });

    const activeCategory =
        selectedCategory === "all" ||
        categories.includes(selectedCategory)
            ? selectedCategory
            : categories.find(
                (category) =>
                    category.toLowerCase() === "mains"
            ) ?? categories[0] ?? "all";

    const query = search.trim().toLowerCase();

    const filteredItems = items.filter((item) => {
        const matchesCategory =
            activeCategory === "all" ||
            item.category?.name === activeCategory;

        const matchesSearch =
            !query ||
            item.name?.toLowerCase().includes(query) ||
            item.description?.toLowerCase().includes(query) ||
            item.category?.name?.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;
    });

    const tabs = [
        { value: "all", label: "All items" },
        ...categories.map((category) => ({
            value: category,
            label: category,
        })),
    ];

    return (
        <section className="space-y-7">

            {/* Heading */}
            <div>
                <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                    Food &amp; beverages
                </h2>

                <p className="mt-3 text-sm text-muted sm:text-base">
                    Fresh local flavours, made for your stay.
                </p>
            </div>

            {/* Category Navigation */}
            <nav
                aria-label="Menu categories"
                className="overflow-x-auto border-b border-line bg-white"
            >
                <div className="flex min-w-max">

                    {tabs.map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            aria-pressed={
                                activeCategory === tab.value
                            }
                            onClick={() =>
                                setSelectedCategory(tab.value)
                            }
                            className={`shrink-0 border-b-2 px-5 py-4 text-sm transition sm:px-8 ${
                                activeCategory === tab.value
                                    ? "border-brand font-bold text-brand"
                                    : "border-transparent font-medium text-muted hover:text-brand"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}

                </div>
            </nav>

            {/* Search */}
            <div className="relative max-w-sm">
                <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                    type="search"
                    aria-label="Search menu items"
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                    placeholder="Search food and drinks..."
                    className="h-11 w-full rounded-xl border border-line bg-white pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                />
            </div>

            {loading ? (
                <div
                    role="status"
                    className="flex flex-col items-center rounded-xl border border-line bg-white p-12"
                >
                    <LoaderCircle
                        size={30}
                        className="animate-spin text-brand"
                    />

                    <p className="mt-4 text-sm text-muted">
                        Loading menu...
                    </p>
                </div>

            ) : error ? (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-white p-8 text-center"
                >
                    <CircleAlert
                        size={30}
                        className="mx-auto text-red-600"
                    />

                    <h3 className="mt-3 font-bold text-ink">
                        Unable to load menu
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        {error}
                    </p>

                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="mx-auto mt-4 flex items-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white"
                        >
                            <RefreshCw size={16} />
                            Try again
                        </button>
                    )}
                </div>

            ) : filteredItems.length === 0 ? (
                <div className="rounded-xl border border-line bg-white p-10 text-center">

                    <UtensilsCrossed
                        size={40}
                        className="mx-auto text-brand/40"
                    />

                    <h3 className="mt-4 font-bold text-ink">
                        No menu items found
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        {search
                            ? "Try another search."
                            : "Menu items are currently unavailable."}
                    </p>

                    {(search || activeCategory !== "all") && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setSelectedCategory("all");
                            }}
                            className="mt-4 text-sm font-semibold text-brand"
                        >
                            Clear filters
                        </button>
                    )}
                </div>

            ) : (
                <>
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-ink">
                            {activeCategory === "all"
                                ? "All dishes"
                                : activeCategory}
                        </h3>

                        <p className="text-sm text-muted">
                            {filteredItems.length}{" "}
                            {filteredItems.length === 1
                                ? "dish"
                                : "dishes"}
                        </p>
                    </div>

                    {/* Food Cards */}
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredItems.map((item) => (
                            <MenuItemCard
                                key={item.id}
                                item={item}
                                onAdd={onAdd}
                                inOrder={cartItems
                                    .filter((entry) => entry.menuItemId === item.id)
                                    .reduce((sum, entry) => sum + entry.quantity, 0)}
                            />
                        ))}
                    </div>
                </>
            )}

            <p className="text-sm leading-relaxed text-muted">
                Allergies or dietary needs? Let us know when
                you review your order.
            </p>

        </section>
    );
}