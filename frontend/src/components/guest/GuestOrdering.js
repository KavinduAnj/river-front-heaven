
"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { guestApi } from "@/lib/api";
import { GuestMenu } from "./GuestMenu";
import { OrderCart } from "./OrderCart";
import { OrderTracking } from "./OrderTracking";
import { CheckCircle2 } from "lucide-react";

export function GuestOrdering({
    activeTab,
    setActiveTab,
}) {
    // Menu state
    const [menuItems, setMenuItems] = useState([]);
    const [menuLoading, setMenuLoading] = useState(true);
    const [menuError, setMenuError] = useState("");

    // Cart state
    const [cart, setCart] = useState([]);
    const [specialNotes, setSpecialNotes] = useState("");

    // Order submission state
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [success, setSuccess] = useState("");

    const submittingRef = useRef(false);
    const orderKeyRef = useRef(null);

    // Order history state
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [ordersError, setOrdersError] = useState("");

    // Calculate cart item count
    const cartCount = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    // Load menu from guest API
    const loadMenu = useCallback(async () => {
        setMenuLoading(true);
        setMenuError("");

        try {
            const response = await guestApi("/guest/menu");

            if (!Array.isArray(response?.data)) {
                throw new Error("Invalid menu response.");
            }

            setMenuItems(response.data);
        } catch (error) {
            setMenuError(
                error.status === 404
                    ? "Guest menu service is not available yet."
                    : error.message || "Unable to load menu."
            );
        } finally {
            setMenuLoading(false);
        }
    }, []);

    // Load guest order history
    const loadOrders = useCallback(async () => {
        setOrdersLoading(true);
        setOrdersError("");

        try {
            const response = await guestApi("/guest/orders");

            if (!Array.isArray(response?.data)) {
                throw new Error("Invalid order response.");
            }

            setOrders(response.data);
        } catch (error) {
            setOrdersError(
                error.status === 404
                    ? "Guest order service is not available yet."
                    : error.message || "Unable to load orders."
            );
        } finally {
            setOrdersLoading(false);
        }
    }, []);

    // Initial menu loading
    useEffect(() => {
        const timer = setTimeout(() => {
            loadMenu();
        }, 0);

        return () => clearTimeout(timer);
    }, [loadMenu]);

    // Load orders when Orders tab is selected
    useEffect(() => {
        if (activeTab !== "orders") return;

        const timer = setTimeout(() => {
            loadOrders();
        }, 0);

        return () => clearTimeout(timer);
    }, [activeTab, loadOrders]);

    // Reset submission key when cart changes
    function resetOrderAttempt() {
        orderKeyRef.current = null;
        setSubmitError("");
        setSuccess("");
    }

    // Add item to cart
    function addToCart(item) {
        if (submittingRef.current) return;

        const cartId = JSON.stringify([
            item.menuItemId,
            item.customization || "",
        ]);

        setCart((previous) => {
            const existing = previous.find(
                (entry) => entry.cartId === cartId
            );

            if (existing) {
                return previous.map((entry) =>
                    entry.cartId === cartId
                        ? {
                              ...entry,
                              quantity:
                                  entry.quantity + item.quantity,
                          }
                        : entry
                );
            }

            return [
                ...previous,
                {
                    ...item,
                    cartId,
                },
            ];
        });

        resetOrderAttempt();
        setSuccess(`${item.name} added to your cart.`);
    }

    // Update item quantity
    function updateQuantity(cartId, quantity) {
        if (
            submittingRef.current ||
            !Number.isSafeInteger(quantity) ||
            quantity < 1
        ) {
            return;
        }

        setCart((previous) =>
            previous.map((item) =>
                item.cartId === cartId
                    ? {
                          ...item,
                          quantity,
                      }
                    : item
            )
        );

        resetOrderAttempt();
    }

    // Remove item from cart
    function removeItem(cartId) {
        if (submittingRef.current) return;

        setCart((previous) =>
            previous.filter(
                (item) => item.cartId !== cartId
            )
        );

        resetOrderAttempt();
    }

    // Update special requests
    function updateNotes(value) {
        if (submittingRef.current) return;

        setSpecialNotes(value);
        resetOrderAttempt();
    }

    // Change active navigation tab
    function changeTab(tab) {
        if (submittingRef.current) return;

        setActiveTab(tab);
        setSuccess("");
    }

    // Submit guest order
    async function submitOrder() {
        if (
            submittingRef.current ||
            cart.length === 0
        ) {
            return;
        }

        submittingRef.current = true;

        setSubmitting(true);
        setSubmitError("");
        setSuccess("");

        try {
            if (!orderKeyRef.current) {
                orderKeyRef.current = crypto.randomUUID();
            }

            const payload = {
                items: cart.map((item) => ({
                    menuItemId: item.menuItemId,
                    quantity: item.quantity,
                    customization:
                        item.customization || "",
                })),

                specialNotes: specialNotes.trim(),

                idempotencyKey: orderKeyRef.current,
            };

            await guestApi("/guest/orders", {
                method: "POST",
                body: payload,
            });

            // Clear cart after successful submission
            setCart([]);
            setSpecialNotes("");

            orderKeyRef.current = null;

            setSuccess(
                "Your order was placed successfully."
            );

            // Navigate to order tracking
            setActiveTab("orders");
        } catch (error) {
            setSubmitError(
                error.status === 404
                    ? "Guest ordering service is not available yet."
                    : error.message ||
                          "Unable to place your order."
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    // Ordering navigation tabs
        const cartTotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    return (
        <section
            id="guest-ordering"
            className="space-y-6"
        >
            {success && (
                <div
                    role="status"
                    className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                >
                    <CheckCircle2
                        size={20}
                        className="shrink-0"
                    />

                    {success}
                </div>
            )}

            {/* Menu */}
            {activeTab === "menu" && (
                <>
                    <GuestMenu
                        items={menuItems}
                        loading={menuLoading}
                        error={menuError}
                        onAdd={addToCart}
                        onRetry={loadMenu}
                        cartItems={cart}
                    />

                    <div className="sticky bottom-0 z-20 flex justify-end border-t border-line bg-white p-4">

                        <button
                            type="button"
                            disabled={
                                submitting ||
                                cartCount === 0
                            }
                            onClick={() =>
                                changeTab("cart")
                            }
                            className="w-full rounded-xl bg-accent px-8 py-4 font-bold text-ink transition hover:bg-accent-dark disabled:opacity-50 sm:w-auto"
                        >
                            View order ({cartCount}{" "}
                            {cartCount === 1 ? "item" : "items"}) LKR{" "}
                            {cartTotal.toLocaleString("en-LK", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </button>

                    </div>
                </>
            )}

            {/* Order Cart */}
            {activeTab === "cart" && (
                <OrderCart
                    items={cart}
                    menuItems={menuItems}
                    specialNotes={specialNotes}
                    onNotesChange={updateNotes}
                    onQuantityChange={updateQuantity}
                    onRemove={removeItem}
                    onSubmit={submitOrder}
                    onBack={() => changeTab("menu")}
                    submitting={submitting}
                    error={submitError}
                />
            )}

            {/* Order Tracking */}
            {activeTab === "orders" && (
                <OrderTracking
                    orders={orders}
                    loading={ordersLoading}
                    error={ordersError}
                    onRefresh={loadOrders}
                />
            )}

        </section>
    );
}