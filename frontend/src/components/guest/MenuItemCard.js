"use client";

import { useRef, useState } from "react";
import { UtensilsCrossed, Plus, Minus, X } from "lucide-react";

function formatPrice(value) {
    return `LKR ${Number(value).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function DishImage({ item, className }) {
    const [imageError, setImageError] = useState(false);

    return (
        <div
            className={`flex items-center justify-center overflow-hidden bg-brand-soft ${className}`}
        >
            {item.photoUrl && !imageError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={item.photoUrl}
                    alt={item.name}
                    loading="lazy"
                    onError={() => setImageError(true)}
                    className="size-full object-cover"
                />
            ) : (
                <UtensilsCrossed size={36} className="text-brand/40" />
            )}
        </div>
    );
}

export function MenuItemCard({ item, onAdd, inOrder = 0 }) {
    const dialogRef = useRef(null);

    const [quantity, setQuantity] = useState(1);
    const [customization, setCustomization] = useState("");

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
        dialogRef.current?.close();
    }

    return (
        <>
            {/* Food Card */}
            <article className="flex gap-3 overflow-hidden rounded-xl border border-line bg-white p-3 shadow-sm sm:flex-col sm:gap-0 sm:p-0">

                <DishImage
                    item={item}
                    className="h-28 w-24 shrink-0 rounded-lg sm:aspect-[16/9] sm:h-auto sm:w-full sm:rounded-none"
                />

                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:p-5">

                    <h3 className="text-base font-bold text-ink sm:text-lg">
                        {item.name}
                    </h3>

                    {item.description && (
                        <p className="text-sm leading-relaxed text-muted">
                            {item.description}
                        </p>
                    )}

                    {/* Order Quantity Indicator */}
                    {inOrder > 0 && (
                        <p className="text-sm font-semibold text-brand">
                            {inOrder} in your order
                        </p>
                    )}

                    {!available && (
                        <p className="text-xs font-semibold text-red-700">
                            Currently unavailable
                        </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">

                        <span className="text-sm font-bold text-brand sm:text-base">
                            {validPrice
                                ? formatPrice(price)
                                : "Price unavailable"}
                        </span>

                        <button
                            type="button"
                            aria-label={`Customize ${item.name}`}
                            disabled={!available || !validPrice}
                            onClick={() =>
                                dialogRef.current?.showModal()
                            }
                            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl bg-brand-soft text-brand transition hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:size-12"
                        >
                            <Plus size={22} />
                        </button>

                    </div>
                </div>
            </article>

            {/* Customization Modal */}
            <dialog
                ref={dialogRef}
                aria-labelledby={`dish-title-${item.id}`}
                className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-0 bg-white p-0 text-ink shadow-xl backdrop:bg-black/45 sm:inset-0 sm:m-auto sm:max-w-3xl sm:rounded-2xl"
            >
                <div className="relative p-5 sm:p-8">

                    <button
                        type="button"
                        aria-label="Close customization"
                        onClick={() =>
                            dialogRef.current?.close()
                        }
                        className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-brand hover:bg-brand-soft"
                    >
                        <X size={22} />
                    </button>

                    <div className="mx-auto mb-5 h-1 w-12 rounded-full bg-gray-300 sm:hidden" />

                    <div className="grid gap-6 sm:grid-cols-[1fr_1.5fr]">

                        {/* Product Details */}
                        <div className="flex items-start gap-4 sm:flex-col">

                            <DishImage
                                item={item}
                                className="size-24 shrink-0 rounded-xl sm:aspect-square sm:h-auto sm:w-full"
                            />

                            <div className="pr-5">

                                <h3
                                    id={`dish-title-${item.id}`}
                                    className="text-xl font-bold text-ink sm:text-2xl"
                                >
                                    {item.name}
                                </h3>

                                <p className="mt-2 font-bold text-brand">
                                    {validPrice
                                        ? formatPrice(price)
                                        : "Price unavailable"}
                                </p>

                                <p className="mt-2 text-sm text-muted">
                                    Make it your own.
                                </p>

                            </div>
                        </div>

                        {/* Special Instructions */}
                        <div className="space-y-4 pt-3">

                            <div className="flex items-center justify-between gap-2">

                                <label
                                    htmlFor={`instructions-${item.id}`}
                                    className="font-bold text-ink"
                                >
                                    Special instructions
                                </label>

                                <span className="text-sm text-muted">
                                    Optional
                                </span>

                            </div>

                            <textarea
                                id={`instructions-${item.id}`}
                                value={customization}
                                onChange={(event) =>
                                    setCustomization(event.target.value)
                                }
                                placeholder="e.g. Less spicy, coconut sambol on the side..."
                                maxLength={255}
                                rows={5}
                                className="w-full resize-none rounded-xl border border-line bg-white p-4 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                            />

                            <p className="text-right text-xs text-muted">
                                {customization.length}/255
                            </p>

                        </div>
                    </div>
                </div>

                {/* Quantity and Total */}
                <div className="grid gap-5 border-t border-line p-5 sm:grid-cols-[auto_1fr_auto] sm:items-end sm:p-8">

                    <div>
                        <p className="mb-2 text-sm font-semibold">
                            Quantity
                        </p>

                        <div className="inline-flex items-center gap-4 rounded-xl border border-line p-2">

                            <button
                                type="button"
                                aria-label="Decrease quantity"
                                disabled={quantity <= 1}
                                onClick={() =>
                                    setQuantity((previous) =>
                                        Math.max(1, previous - 1)
                                    )
                                }
                                className="grid size-8 place-items-center text-brand disabled:opacity-40"
                            >
                                <Minus size={19} />
                            </button>

                            <span className="font-bold">
                                {quantity}
                            </span>

                            <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() =>
                                    setQuantity((previous) => previous + 1)
                                }
                                className="grid size-8 place-items-center text-brand"
                            >
                                <Plus size={19} />
                            </button>

                        </div>
                    </div>

                    {/* Item Total */}
                    <div className="sm:text-right">
                        <p className="text-sm text-muted">
                            Item total
                        </p>

                        <p className="mt-1 text-lg font-bold text-brand">
                            {validPrice
                                ? formatPrice(price * quantity)
                                : "Price unavailable"}
                        </p>
                    </div>

                    {/* Add to Order */}
                    <button
                        type="button"
                        disabled={!available || !validPrice}
                        onClick={handleAdd}
                        className="rounded-xl bg-accent px-8 py-4 text-sm font-bold text-ink transition hover:bg-accent-dark disabled:opacity-50"
                    >
                        Add to order
                    </button>

                </div>
            </dialog>
        </>
    );
}