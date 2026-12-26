"use client";

import { useState } from "react";
import {
    UtensilsCrossed,
    Plus,
    Minus,
    ShoppingCart,
} from "lucide-react";

export function MenuItemCard({ item, onAdd }) {
    const [quantity, setQuantity] = useState(1);
    const [customization, setCustomization] = useState("");
    const [imageError, setImageError] = useState(false);

    const available = item.isAvailable === true;
    const price = Number(item.price);
    const validPrice = Number.isFinite(price) && price > 0;

    function handleAdd() {
        if (!available || !validPrice) return;

        onAdd({
            menuItemId: item.id,
            name: item.name,
            price,
            quantity,
            customization: customization.trim(),
        });

        setQuantity(1);
        setCustomization("");
    }

    return (
        <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">

            {/* Item image */}
            <div className="relative flex h-44 items-center justify-center bg-brand-soft">

                {item.photoUrl && !imageError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={item.photoUrl}
                        alt={item.name}
                        loading="lazy"
                        onError={() => setImageError(true)}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    <UtensilsCrossed
                        size={48}
                        className="text-brand/40"
                    />
                )}

                <span
                    className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
                        available
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                    }`}
                >
                    {available ? "Available" : "Unavailable"}
                </span>
            </div>

            {/* Item details */}
            <div className="space-y-4 p-5">

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand">
                        {item.category?.name || "Menu"}
                    </p>

                    <h3 className="mt-1 text-lg font-bold text-ink">
                        {item.name}
                    </h3>

                    {item.description && (
                        <p className="mt-2 text-sm text-muted">
                            {item.description}
                        </p>
                    )}
                </div>

                {/* Price */}
                <p className="text-xl font-bold text-brand">
                    {validPrice
                        ? `LKR ${price.toLocaleString("en-LK", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                          })}`
                        : "Price unavailable"}
                </p>

                {/* Customization */}
                <div>
                    <label
                        htmlFor={`customization-${item.id}`}
                        className="mb-2 block text-sm font-medium text-ink"
                    >
                        Customize your order
                    </label>

                    <textarea
                        id={`customization-${item.id}`}
                        value={customization}
                        onChange={(event) =>
                            setCustomization(event.target.value)
                        }
                        placeholder="E.g. Less spicy, no onions..."
                        maxLength={255}
                        rows={2}
                        disabled={!available}
                        className="w-full resize-none rounded-xl border border-line p-3 text-sm outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-50"
                    />

                    <p className="mt-1 text-right text-xs text-muted">
                        {customization.length}/255
                    </p>
                </div>

                {/* Quantity selection */}
                <div className="flex items-center justify-between">

                    <span className="text-sm font-medium text-ink">
                        Quantity
                    </span>

                    <div className="flex items-center gap-3">

                        <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={!available || quantity <= 1}
                            onClick={() =>
                                setQuantity((previous) =>
                                    Math.max(1, previous - 1)
                                )
                            }
                            className="grid size-9 place-items-center rounded-lg border border-line text-brand disabled:opacity-40"
                        >
                            <Minus size={16} />
                        </button>

                        <span className="min-w-6 text-center font-bold text-ink">
                            {quantity}
                        </span>

                        <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={!available}
                            onClick={() =>
                                setQuantity((previous) => previous + 1)
                            }
                            className="grid size-9 place-items-center rounded-lg border border-line text-brand disabled:opacity-40"
                        >
                            <Plus size={16} />
                        </button>

                    </div>
                </div>

                {/* Item total */}
                <div className="flex items-center justify-between border-t border-line pt-3">
                    <span className="text-sm text-muted">
                        Item total
                    </span>

                    <span className="font-bold text-ink">
                        {validPrice
                            ? `LKR ${(price * quantity).toLocaleString("en-LK", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                              })}`
                            : "—"}
                    </span>
                </div>

                {/* Add to cart */}
                <button
                    type="button"
                    disabled={!available || !validPrice}
                    onClick={handleAdd}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <ShoppingCart size={18} />

                    {available
                        ? "Add to Cart"
                        : "Currently Unavailable"}
                </button>

            </div>
        </article>
    );
}