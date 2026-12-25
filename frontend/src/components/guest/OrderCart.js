"use client";

import {
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    Send,
    LoaderCircle,
    CircleAlert,
} from "lucide-react";

function formatPrice(value) {
    return `LKR ${Number(value).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export function OrderCart({
    items = [],
    specialNotes = "",
    onNotesChange,
    onQuantityChange,
    onRemove,
    onSubmit,
    submitting = false,
    error = "",
}) {
    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const totalQuantity = items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    return (
        <section className="space-y-5">

            {/* Heading */}
            <div>
                <h2 className="flex items-center gap-2 text-2xl font-extrabold text-ink">
                    <ShoppingCart className="text-brand" />
                    Your Order
                </h2>

                <p className="mt-2 text-sm text-muted">
                    Review and customize your order before submitting.
                </p>
            </div>

            {/* Empty cart */}
            {items.length === 0 ? (
                <div className="rounded-2xl border border-line bg-white p-12 text-center">

                    <ShoppingCart
                        size={48}
                        className="mx-auto text-brand/40"
                    />

                    <h3 className="mt-4 font-bold text-ink">
                        Your cart is empty
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        Browse the menu and add your favourite items.
                    </p>

                </div>
            ) : (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();

                        if (!submitting && items.length > 0) {
                            onSubmit();
                        }
                    }}
                    className="space-y-5"
                >

                    {/* Cart items */}
                    <div className="space-y-3">

                        {items.map((item) => (
                            <article
                                key={item.cartId}
                                className="rounded-2xl border border-line bg-white p-5 shadow-sm"
                            >

                                <div className="flex items-start justify-between gap-3">

                                    <div className="min-w-0">
                                        <h3 className="break-words font-bold text-ink">
                                            {item.name}
                                        </h3>

                                        <p className="mt-1 text-sm font-semibold text-brand">
                                            {formatPrice(item.price)}
                                        </p>

                                        {item.customization && (
                                            <p className="mt-2 break-words rounded-lg bg-brand-soft p-2 text-xs text-brand-dark">
                                                Customization:{" "}
                                                {item.customization}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        disabled={submitting}
                                        aria-label={`Remove ${item.name}`}
                                        onClick={() =>
                                            onRemove(item.cartId)
                                        }
                                        className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                    >
                                        <Trash2 size={18} />
                                    </button>

                                </div>

                                {/* Quantity controls */}
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">

                                    <div className="flex items-center gap-3">

                                        <button
                                            type="button"
                                            aria-label={`Decrease ${item.name} quantity`}
                                            disabled={
                                                submitting ||
                                                item.quantity <= 1
                                            }
                                            onClick={() =>
                                                onQuantityChange(
                                                    item.cartId,
                                                    item.quantity - 1
                                                )
                                            }
                                            className="grid size-9 place-items-center rounded-lg border border-line text-brand disabled:opacity-40"
                                        >
                                            <Minus size={16} />
                                        </button>

                                        <span className="min-w-6 text-center font-bold text-ink">
                                            {item.quantity}
                                        </span>

                                        <button
                                            type="button"
                                            aria-label={`Increase ${item.name} quantity`}
                                            disabled={submitting}
                                            onClick={() =>
                                                onQuantityChange(
                                                    item.cartId,
                                                    item.quantity + 1
                                                )
                                            }
                                            className="grid size-9 place-items-center rounded-lg border border-line text-brand disabled:opacity-40"
                                        >
                                            <Plus size={16} />
                                        </button>

                                    </div>

                                    <span className="font-bold text-ink">
                                        {formatPrice(
                                            item.price * item.quantity
                                        )}
                                    </span>

                                </div>

                            </article>
                        ))}

                    </div>

                    {/* Special requests */}
                    <div className="rounded-2xl border border-line bg-white p-5">

                        <label
                            htmlFor="specialNotes"
                            className="block font-bold text-ink"
                        >
                            Special Requests
                        </label>

                        <p className="mt-1 text-sm text-muted">
                            Add any additional instructions for your order.
                        </p>

                        <textarea
                            id="specialNotes"
                            value={specialNotes}
                            onChange={(event) =>
                                onNotesChange(event.target.value)
                            }
                            placeholder="E.g. Please deliver all items together..."
                            maxLength={500}
                            rows={4}
                            disabled={submitting}
                            className="mt-3 w-full resize-none rounded-xl border border-line p-3 text-sm outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-50"
                        />

                        <p className="mt-1 text-right text-xs text-muted">
                            {specialNotes.length}/500
                        </p>

                    </div>

                    {/* Order summary */}
                    <div className="rounded-2xl border border-line bg-white p-5">

                        <h3 className="text-lg font-bold text-ink">
                            Order Summary
                        </h3>

                        <div className="mt-4 space-y-3 text-sm">

                            <div className="flex justify-between">
                                <span className="text-muted">
                                    Total items
                                </span>

                                <span className="font-semibold text-ink">
                                    {totalQuantity}
                                </span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-muted">
                                    Subtotal
                                </span>

                                <span className="font-semibold text-ink">
                                    {formatPrice(total)}
                                </span>
                            </div>

                        </div>

                        <div className="mt-4 flex justify-between border-t border-line pt-4">

                            <span className="text-lg font-bold text-ink">
                                Estimated Total
                            </span>

                            <span className="text-xl font-extrabold text-brand">
                                {formatPrice(total)}
                            </span>

                        </div>

                        <p className="mt-3 text-xs text-muted">
                            Final charges will be confirmed by the server.
                        </p>

                        {/* Error message */}
                        {error && (
                            <div
                                role="alert"
                                className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                            >
                                <CircleAlert
                                    size={18}
                                    className="shrink-0"
                                />

                                <span>{error}</span>
                            </div>
                        )}

                        {/* Submit order */}
                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                items.length === 0
                            }
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 font-bold text-ink transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
                        >

                            {submitting ? (
                                <>
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />
                                    Placing Order...
                                </>
                            ) : (
                                <>
                                    <Send size={18} />
                                    Place Order
                                </>
                            )}

                        </button>

                    </div>

                </form>
            )}

        </section>
    );
}