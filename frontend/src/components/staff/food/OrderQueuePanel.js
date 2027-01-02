"use client";
import { useMemo, useState } from "react";
import {
  Loader2,
  Minus,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Button } from "@/components/staff/ui/Button";
import { Drawer } from "@/components/staff/ui/Drawer";
import { Alert } from "@/components/staff/ui/Alert";
import { Field, Input, Select, Textarea } from "@/components/staff/ui/form";
import { OrderCard } from "./OrderCard";
import {
  filterAndSortOrders,
  formatLkr,
  getOrderCounts,
  makeIdempotencyKey,
  validateNewFnbOrder,
} from "@/lib/order-queue-helpers";

const STATUS_TABS = [
  { key: "ACTIVE", label: "Active queue" },
  { key: "PLACED", label: "Placed" },
  { key: "PREPARING", label: "Preparing" },
  { key: "READY", label: "Ready" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "ALL", label: "All orders" },
];

const SOCKET_BADGE = {
  connected: { label: "Live", className: "bg-emerald-100 text-emerald-800", live: true },
  connecting: { label: "Connecting...", className: "bg-amber-100 text-amber-800", live: true },
  disconnected: { label: "Reconnecting...", className: "bg-amber-100 text-amber-800", live: false },
  error: { label: "Live error", className: "bg-red-100 text-red-800", live: false },
  offline: { label: "Demo mode", className: "bg-slate-100 text-slate-600", live: false },
};

/**
 * Staff live F&B order queue panel with status counts, filtering, sorting,
 * real-time connection badge, lifecycle controls, and new staff order drawer.
 */
export function OrderQueuePanel({
  orders,
  stays,
  categories,
  menuItems,
  updatingIds,
  socketStatus = "offline",
  socketError = "",
  onTransition,
  onPlaceOrder,
}) {
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  // New staff F&B order drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedStayId, setSelectedStayId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("ALL");
  const [cart, setCart] = useState([]);
  const [specialNotes, setSpecialNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey("fnb"));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const counts = useMemo(() => getOrderCounts(orders), [orders]);
  const visibleOrders = useMemo(
    () => filterAndSortOrders(orders, { statusFilter, search, sortBy, stays }),
    [orders, statusFilter, search, sortBy, stays]
  );

  const availableMenu = useMemo(
    () =>
      (menuItems || []).filter(
        (item) =>
          item.isAvailable !== false &&
          (selectedCategoryId === "ALL" || String(item.categoryId) === String(selectedCategoryId))
      ),
    [menuItems, selectedCategoryId]
  );

  const effectiveStayId =
    selectedStayId && stays.some((s) => String(s.reservationId) === String(selectedStayId))
      ? selectedStayId
      : stays[0]
        ? String(stays[0].reservationId)
        : "";

  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const socketBadge = SOCKET_BADGE[socketStatus] || SOCKET_BADGE.offline;

  function openNewOrderDrawer() {
    setFormError("");
    setCart([]);
    setSpecialNotes("");
    setSelectedCategoryId("ALL");
    setIdempotencyKey(makeIdempotencyKey("fnb"));
    if (stays.length > 0 && !selectedStayId) {
      const checkedIn = stays.find((s) => s.status === "CHECKED_IN") || stays[0];
      setSelectedStayId(String(checkedIn.reservationId));
    }
    setDrawerOpen(true);
  }

  function addToCart(menuItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === menuItem.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === menuItem.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          menuItemId: menuItem.id,
          name: menuItem.name,
          price: Number(menuItem.price),
          quantity: 1,
          customization: "",
        },
      ];
    });
  }

  function updateCartQty(menuItemId, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  function updateCartNote(menuItemId, customization) {
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, customization } : c))
    );
  }

  async function handleSubmitNewOrder(e) {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const validation = validateNewFnbOrder({
      reservationId: effectiveStayId,
      cart,
      specialNotes,
    });
    if (!validation.valid) {
      setFormError(Object.values(validation.errors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      await onPlaceOrder({
        ...validation.payload,
        idempotencyKey,
      });
      setDrawerOpen(false);
      setCart([]);
      setSpecialNotes("");
      setIdempotencyKey(makeIdempotencyKey("fnb"));
    } catch (err) {
      setFormError(err.message || "Could not place order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI summary cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Placed</div>
          <div className="mt-1 text-3xl font-extrabold text-amber-700">{counts.PLACED}</div>
          <div className="text-xs text-muted">Waiting to start</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Preparing</div>
          <div className="mt-1 text-3xl font-extrabold text-sky-700">{counts.PREPARING}</div>
          <div className="text-xs text-muted">In the kitchen</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Ready</div>
          <div className="mt-1 text-3xl font-extrabold text-teal-700">{counts.READY}</div>
          <div className="text-xs text-muted">Ready to serve</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted">Delivered</div>
          <div className="mt-1 text-3xl font-extrabold text-ink">{counts.DELIVERED}</div>
          <div className="text-xs text-muted">Completed orders</div>
        </Card>
      </div>

      {/* Controls bar */}
      <Card className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_TABS.map(({ key, label }) => {
              const active = statusFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    active
                      ? "bg-brand text-white"
                      : "bg-surface text-muted hover:bg-brand-soft hover:text-brand-dark"
                  }`}
                >
                  {label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs ${
                      active ? "bg-white/20 text-white" : "bg-white text-ink"
                    }`}
                  >
                    {counts[key] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${socketBadge.className}`}
              title={socketError || `Live order stream: ${socketBadge.label}`}
            >
              {socketBadge.live ? <Wifi size={13} /> : <WifiOff size={13} />}
              {socketBadge.label}
            </span>
            <Button onClick={openNewOrderDrawer} className="h-10 px-4 text-sm">
              <Plus size={16} /> New F&amp;B order
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <Input
              aria-label="Search orders"
              placeholder="Search by order ID, RFH reference, guest, or menu item..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 pl-10 text-sm"
            />
          </div>

          <div className="w-48">
            <Select
              aria-label="Sort orders"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-10 text-sm"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="status">By workflow status</option>
            </Select>
          </div>
        </div>

        {socketStatus === "error" && socketError && (
          <Alert tone="info">
            Live updates are temporarily unavailable ({socketError}). Use the refresh button to pull
            the latest orders.
          </Alert>
        )}
      </Card>

      {/* Order cards grid or empty state */}
      {visibleOrders.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <UtensilsCrossed size={32} className="mb-3 text-muted" />
          <h3 className="text-lg font-bold text-ink">No matching orders</h3>
          <p className="mt-1 max-w-md text-sm text-muted">
            {search.trim()
              ? "Try clearing your search or switching status filters."
              : statusFilter === "ACTIVE"
                ? "The kitchen queue is clear right now. New guest orders will appear here live."
                : "There are no orders in this status yet."}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {visibleOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              stays={stays}
              updating={updatingIds.has(order.id)}
              onTransition={onTransition}
            />
          ))}
        </div>
      )}

      {/* New staff F&B order drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => !submitting && setDrawerOpen(false)}
        title="New F&B order"
        footer={
          <>
            <Button
              variant="outline"
              className="flex-1"
              disabled={submitting}
              onClick={() => setDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="new-fnb-order-form"
              className="flex-1"
              disabled={submitting || cart.length === 0 || stays.length === 0}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Submitting...
                </>
              ) : (
                `Place order (${formatLkr(cartTotal)})`
              )}
            </Button>
          </>
        }
      >
        <form id="new-fnb-order-form" onSubmit={handleSubmitNewOrder} className="space-y-4">
          {formError && <Alert tone="error">{formError}</Alert>}

          <Field label="Active stay / guest" htmlFor="fnb-stay-select">
            <Select
              id="fnb-stay-select"
              value={effectiveStayId}
              onChange={(e) => setSelectedStayId(e.target.value)}
            >
              {stays.length === 0 && <option value="">No active stays found</option>}
              {stays.map((stay) => (
                <option key={stay.reservationId} value={stay.reservationId}>
                  {stay.reference} — {stay.guest?.fullName || stay.guestName || "Guest"} (
                  {stay.status.replace("_", " ")})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Filter menu category" htmlFor="fnb-cat-filter">
            <Select
              id="fnb-cat-filter"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
            >
              <option value="ALL">All categories</option>
              {(categories || []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </Field>

          <div>
            <div className="mb-2 text-sm font-semibold">Menu items</div>
            <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-line p-2">
              {availableMenu.length === 0 ? (
                <p className="p-3 text-center text-sm text-muted">No available menu items.</p>
              ) : (
                availableMenu.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-surface/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{item.name}</div>
                      <div className="text-xs text-muted">{formatLkr(item.price)}</div>
                    </div>
                    <Button
                      variant="outline"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => addToCart(item)}
                    >
                      <Plus size={14} /> Add
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>

          {cart.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold">Order items</div>
              {cart.map((item) => (
                <div key={item.menuItemId} className="space-y-2 rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{item.name}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.name}`}
                        onClick={() => updateCartQty(item.menuItemId, -1)}
                        className="grid size-7 place-items-center rounded-lg border border-line hover:bg-surface"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.name}`}
                        onClick={() => updateCartQty(item.menuItemId, 1)}
                        className="grid size-7 place-items-center rounded-lg border border-line hover:bg-surface"
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => updateCartQty(item.menuItemId, -item.quantity)}
                        className="grid size-7 place-items-center rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <Input
                    placeholder="Customization (e.g. Medium spice, no ice)"
                    value={item.customization}
                    onChange={(e) => updateCartNote(item.menuItemId, e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          <Field label="Special notes" htmlFor="fnb-special-notes">
            <Textarea
              id="fnb-special-notes"
              placeholder="Allergies, delivery timing, or table note..."
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              maxLength={500}
            />
          </Field>
        </form>
      </Drawer>
    </div>
  );
}
