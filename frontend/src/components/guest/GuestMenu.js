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

export function GuestMenu({
    items = [],
    loading = false,
    error = "",
    onAdd,
    onRetry,
}) {
    const [selectedCategory, setSelectedCategory] =
        useState("all");

    const [search, setSearch] = useState("");

    const categories = Array.from(
        new Set(
            items
                .map((item) => item.category?.name)
                .filter(Boolean)
        )
    );

    const filteredItems = items.filter((item) => {
        const matchesCategory =
            selectedCategory === "all" ||
            item.category?.name === selectedCategory;

        const query = search.trim().toLowerCase();

        const matchesSearch =
            item.name?.toLowerCase().includes(query) ||
            item.description?.toLowerCase().includes(query) ||
            item.category?.name?.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;
    });

    return (
        <section className="space-y-6">

            {/* Section heading */}
            <div>
                <h2 className="text-2xl font-extrabold text-ink">
                    Food &amp; Beverage Menu
                </h2>

                <p className="mt-2 text-sm text-muted">
                    Explore our menu and customize your
                    favourite meals during your stay.
                </p>
            </div>

            {/* Search bar */}
            <div className="relative">

                <Search
                    size={20}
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
                    className="h-12 w-full rounded-xl border border-line bg-white pl-12 pr-4 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                />

            </div>

            {/* Category filters */}
            <div className="flex flex-wrap gap-2">

                <button
                    type="button"
                    aria-pressed={selectedCategory === "all"}
                    onClick={() =>
                        setSelectedCategory("all")
                    }
                    className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                        selectedCategory === "all"
                            ? "bg-brand text-white"
                            : "border border-line bg-white text-muted hover:text-brand"
                    }`}
                >
                    All Items
                </button>

                {categories.map((category) => (
                    <button
                        key={category}
                        type="button"
                        aria-pressed={
                            selectedCategory === category
                        }
                        onClick={() =>
                            setSelectedCategory(category)
                        }
                        className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                            selectedCategory === category
                                ? "bg-brand text-white"
                                : "border border-line bg-white text-muted hover:text-brand"
                        }`}
                    >
                        {category}
                    </button>
                ))}

            </div>

            {/* Loading state */}
            {loading ? (
                <div
                    role="status"
                    className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-12"
                >
                    <LoaderCircle
                        size={32}
                        className="animate-spin text-brand"
                    />

                    <p className="mt-4 text-sm text-muted">
                        Loading menu...
                    </p>
                </div>

            ) : error ? (

                /* Error state */
                <div
                    role="alert"
                    className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
                >
                    <CircleAlert
                        size={32}
                        className="mx-auto text-red-600"
                    />

                    <h3 className="mt-3 font-bold text-red-800">
                        Unable to load menu
                    </h3>

                    <p className="mt-2 text-sm text-red-700">
                        {error}
                    </p>

                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="mx-auto mt-4 flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white"
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>
                    )}
                </div>

            ) : filteredItems.length === 0 ? (

                /* Empty state */
                <div className="rounded-2xl border border-line bg-white p-12 text-center">

                    <UtensilsCrossed
                        size={44}
                        className="mx-auto text-brand/40"
                    />

                    <h3 className="mt-4 font-bold text-ink">
                        No menu items found
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        {search || selectedCategory !== "all"
                            ? "Try another search or category."
                            : "Menu items are currently unavailable."}
                    </p>

                    {(search ||
                        selectedCategory !== "all") && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setSelectedCategory("all");
                            }}
                            className="mt-4 text-sm font-semibold text-brand"
                        >
                            Clear Filters
                        </button>
                    )}

                </div>

            ) : (

                /* Menu items */
                <>
                    <p className="text-sm text-muted">
                        Showing {filteredItems.length} of{" "}
                        {items.length} menu items
                    </p>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                        {filteredItems.map((item) => (
                            <MenuItemCard
                                key={item.id}
                                item={item}
                                onAdd={onAdd}
                            />
                        ))}

                    </div>
                </>

            )}

        </section>
    );
}