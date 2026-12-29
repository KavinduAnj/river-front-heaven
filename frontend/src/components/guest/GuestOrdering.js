
"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    UtensilsCrossed,
    ShoppingCart,
    ClipboardList,
    CheckCircle2,
} from "lucide-react";

import { guestApi } from "@/lib/api";
import { GuestMenu } from "./GuestMenu";
import { OrderCart } from "./OrderCart";
import { OrderTracking } from "./OrderTracking";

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
    const tabs = [
        {
            id: "menu",
            label: "Menu",
            icon: UtensilsCrossed,
        },
        {
            id: "cart",
            label: `Cart (${cartCount})`,
            icon: ShoppingCart,
        },
        {
            id: "orders",
            label: "My Orders",
            icon: ClipboardList,
        },
    ];

    return (
        <section
            id="guest-ordering"
            className="space-y-6"
        >
            {/* Section heading */}
            <div>
                <h2 className="text-2xl font-extrabold text-ink">
                    Food &amp; Drink Ordering
                </h2>

                <p className="mt-2 text-sm text-muted">
                    Enjoy in-cabana dining during your stay.
                </p>
            </div>

            {/* Navigation tabs */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-white p-2">

                {tabs.map((tab) => {
                    const Icon = tab.icon;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            disabled={submitting}
                            aria-pressed={
                                activeTab === tab.id
                            }
                            onClick={() =>
                                changeTab(tab.id)
                            }
                            className={`flex flex-col items-center justify-center gap-2 rounded-xl px-2 py-3 text-xs font-semibold transition sm:flex-row sm:text-sm disabled:opacity-50 cursor-pointer ${
                                activeTab === tab.id
                                    ? "bg-brand text-white"
                                    : "text-muted hover:bg-brand-soft hover:text-brand"
                            }`}
                        >
                            <Icon size={18} />

                            {tab.label}
                        </button>
                    );
                })}

            </div>

            {/* Success message */}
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
                <GuestMenu
                    items={menuItems}
                    loading={menuLoading}
                    error={menuError}
                    onAdd={addToCart}
                    onRetry={loadMenu}
                />
            )}

            {/* Shopping cart */}
            {activeTab === "cart" && (
                <OrderCart
                    items={cart}
                    specialNotes={specialNotes}
                    onNotesChange={updateNotes}
                    onQuantityChange={updateQuantity}
                    onRemove={removeItem}
                    onSubmit={submitOrder}
                    submitting={submitting}
                    error={submitError}
                />
            )}

            {/* Order tracking */}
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
