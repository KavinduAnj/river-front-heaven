"use client";

import { useState } from "react";

import {
    ArrowLeft,
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    LoaderCircle,
    CircleAlert,
    DoorOpen,
    LockKeyhole,
    MessageSquare,
    UtensilsCrossed,
} from "lucide-react";

function formatPrice(value) {
    return `LKR ${Number(value).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function CartThumbnail({ src, name }) {
    const [failed, setFailed] = useState(false);

    return (
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft">
            {src && !failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={src}
                    alt={name}
                    onError={() => setFailed(true)}
                    className="size-full object-cover"
                />
            ) : (
                <UtensilsCrossed
                    size={28}
                    className="text-brand/50"
                />
            )}
        </div>
    );
}

export function OrderCart({
    items = [],
    menuItems = [],
    specialNotes = "",
    onNotesChange,
    onQuantityChange,
    onRemove,
    onSubmit,
    onBack,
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
        <section className="space-y-6">

            {/* Heading */}
            <div>
                <button
                    type="button"
                    onClick={onBack}
                    disabled={submitting}
                    className="mb-5 flex items-center gap-2 text-sm font-semibold text-brand disabled:opacity-50"
                >
                    <ArrowLeft size={20} />
                    Back to menu
                </button>

                <h2 className="text-3xl font-bold text-ink sm:text-4xl">
                    Your order
                </h2>

                <p className="mt-3 text-sm text-muted sm:text-base">
                    A little comfort, delivered to your room.
                </p>
            </div>

            {/* Empty Cart */}
            {items.length === 0 ? (
                <div className="rounded-xl border border-line bg-white p-10 text-center">

                    <ShoppingCart
                        size={44}
                        className="mx-auto text-brand/40"
                    />

                    <h3 className="mt-4 font-bold text-ink">
                        Your cart is empty
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        Browse the menu and add your favourite items.
                    </p>

                    <button
                        type="button"
                        onClick={onBack}
                        className="mt-5 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-ink hover:bg-accent-dark"
                    >
                        Browse menu
                    </button>
                </div>
            ) : (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();

                        if (!submitting && items.length > 0) {
                            onSubmit();
                        }
                    }}
                    className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]"
                >

                    {/* Left Side */}
                    <div className="space-y-5">

                        <div className="flex items-center justify-between">
                            <h3 className="text-xl font-bold text-ink">
                                Order summary
                            </h3>

                            <p className="text-sm text-muted">
                                {totalQuantity}{" "}
                                {totalQuantity === 1
                                    ? "item"
                                    : "items"}
                            </p>
                        </div>

                        {/* Cart Items */}
                        {items.map((item) => {
                            const menuItem = menuItems.find(
                                (entry) =>
                                    entry.id === item.menuItemId
                            );

                            return (
                                <article
                                    key={item.cartId}
                                    className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-sm"
                                >
                                    <div className="flex items-start gap-4">

                                        <CartThumbnail
                                            key={menuItem?.photoUrl ?? ""}
                                            src={menuItem?.photoUrl}
                                            name={item.name}
                                        />

                                        <div className="min-w-0 flex-1">

                                            <h3 className="break-words text-lg font-bold text-ink">
                                                {item.name}
                                            </h3>

                                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">

                                                <p className="text-sm text-muted">
                                                    Qty {item.quantity}
                                                </p>

                                                <p className="font-bold text-brand">
                                                    {formatPrice(
                                                        item.price *
                                                        item.quantity
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Customization */}
                                    {item.customization && (
                                        <div className="flex items-start gap-3 rounded-xl bg-surface p-3 text-sm text-ink">

                                            <MessageSquare
                                                size={18}
                                                className="shrink-0 text-brand"
                                            />

                                            <p className="break-words">
                                                {item.customization}
                                            </p>
                                        </div>
                                    )}

                                    {/* Quantity Controls */}
                                    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">

                                        <div className="inline-flex items-center gap-3 rounded-lg border border-line p-1">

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
                                                className="grid size-8 place-items-center text-brand disabled:opacity-40"
                                            >
                                                <Minus size={17} />
                                            </button>

                                            <span className="min-w-5 text-center font-semibold text-ink">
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
                                                className="grid size-8 place-items-center text-brand disabled:opacity-40"
                                            >
                                                <Plus size={17} />
                                            </button>

                                        </div>

                                        <button
                                            type="button"
                                            disabled={submitting}
                                            aria-label={`Remove ${item.name}`}
                                            onClick={() =>
                                                onRemove(item.cartId)
                                            }
                                            className="flex items-center gap-2 rounded-lg p-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-40"
                                        >
                                            <Trash2 size={16} />
                                            Remove
                                        </button>

                                    </div>
                                </article>
                            );
                        })}

                        {/* Delivery Location */}
                        <div className="space-y-3">
                            <h3 className="text-lg font-bold text-ink">
                                Delivery location
                            </h3>

                            <div className="flex items-center gap-4 rounded-xl border border-line bg-white p-5">

                                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                                    <DoorOpen size={24} />
                                </span>

                                <div className="flex-1">
                                    <p className="font-bold text-ink">
                                        Your cabana
                                    </p>

                                    <p className="mt-1 text-sm text-muted">
                                        Fixed to your checked-in stay
                                    </p>
                                </div>

                                <LockKeyhole
                                    size={20}
                                    className="shrink-0 text-brand"
                                />
                            </div>
                        </div>

                        {/* Special Requests */}
                        <div className="rounded-xl border border-line bg-white p-5">

                            <label
                                htmlFor="specialNotes"
                                className="font-bold text-ink"
                            >
                                Special instructions
                            </label>

                            <p className="mt-2 text-sm text-muted">
                                Add any allergies, dietary needs
                                or delivery instructions.
                            </p>

                            <textarea
                                id="specialNotes"
                                value={specialNotes}
                                onChange={(event) =>
                                    onNotesChange(event.target.value)
                                }
                                placeholder="Additional instructions..."
                                rows={4}
                                maxLength={500}
                                disabled={submitting}
                                className="mt-4 w-full resize-none rounded-xl border border-line p-3 text-sm outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-50"
                            />

                            <p className="mt-1 text-right text-xs text-muted">
                                {specialNotes.length}/500
                            </p>

                        </div>
                    </div>

                    {/* Total and Submit */}
                    <aside className="rounded-xl border border-line bg-white p-6 shadow-sm lg:sticky lg:top-6">

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            <h3 className="text-xl font-bold text-ink">
                                Total
                            </h3>

                            <p className="text-xl font-bold text-brand">
                                {formatPrice(total)}
                            </p>
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-muted">
                            Estimated total. Final charges will
                            be confirmed by the server.
                        </p>

                        {error && (
                            <div
                                role="alert"
                                className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                            >
                                <CircleAlert
                                    size={18}
                                    className="shrink-0"
                                />

                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={
                                submitting ||
                                items.length === 0
                            }
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-4 font-bold text-ink transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting ? (
                                <>
                                    <LoaderCircle
                                        size={18}
                                        className="animate-spin"
                                    />
                                    Placing order...
                                </>
                            ) : (
                                "Place order"
                            )}
                        </button>

                    </aside>

                </form>
            )}
        </section>
    );
}