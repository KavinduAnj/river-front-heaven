"use client";
import { useState } from "react";
import {
  Plus,
  Search,
  Clock,
  ChefHat,
  CheckCircle2,
  XCircle,
  UtensilsCrossed,
  Minus,
  Trash2,
  Loader2,
  User,
} from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Badge } from "@/components/staff/ui/Badge";
import { Button } from "@/components/staff/ui/Button";
import { Drawer } from "@/components/staff/ui/Drawer";
import {
  ACTIVE_ORDER_STATUSES,
  ORDER_TRANSITIONS,
  formatDateTime,
  formatLkr,
  makeIdempotencyKey,
} from "./data";

const STATUS_FILTERS = [
  { key: "ACTIVE", label: "Active queue" },
  { key: "ALL", label: "All orders" },
  { key: "PLACED", label: "Placed" },
  { key: "PREPARING", label: "Preparing" },
  { key: "READY", label: "Ready" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

export function OrderQueueTab({
  orders,
  stays,
  categories,
  menuItems,
  onUpdateStatus,
  onPlaceOrder,
}) {
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  // New order drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedStayId, setSelectedStayId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [cart, setCart] = useState([]);
  const [specialNotes, setSpecialNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey("fnb"));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const availableMenu = menuItems.filter((item) => item.isAvailable !== false);

  const counts = {
    PLACED: orders.filter((o) => o.status === "PLACED").length,
    PREPARING: orders.filter((o) => o.status === "PREPARING").length,
    READY: orders.filter((o) => o.status === "READY").length,
    DELIVERED: orders.filter((o) => o.status === "DELIVERED").length,
  };

  const query = search.trim().toLowerCase();
  const filteredOrders = orders.filter((o) => {
    const matchStatus =
      statusFilter === "ALL"
        ? true
        : statusFilter === "ACTIVE"
          ? ACTIVE_ORDER_STATUSES.includes(o.status)
          : o.status === statusFilter;

    if (!matchStatus) return false;
    if (!query) return true;

    const ref = o.reservation?.reference?.toLowerCase() || "";
    const guest = o.reservation?.guest?.fullName?.toLowerCase() || "";
    const itemText = (o.items || []).map((it) => it.menuItem?.name || "").join(" ").toLowerCase();
    return (
      String(o.id).includes(query) ||
      ref.includes(query) ||
      guest.includes(query) ||
      itemText.includes(query)
    );
  });

  function openNewOrderDrawer() {
    const preferredStay = stays.find((s) => s.status === "CHECKED_IN") || stays[0];
    setSelectedStayId(preferredStay ? String(preferredStay.reservationId) : "");
    setSelectedCategory("ALL");
    setCart([]);
    setSpecialNotes("");
    setFormError("");
    setIdempotencyKey(makeIdempotencyKey("fnb"));
    setDrawerOpen(true);
  }

  function addItemToCart(menuItem) {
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
          unitPrice: Number(menuItem.price || 0),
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

  function updateCartCustomization(menuItemId, customization) {
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, customization } : c))
    );
  }

  function removeFromCart(menuItemId) {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const visibleMenu = availableMenu.filter((item) =>
    selectedCategory === "ALL" ? true : String(item.categoryId) === String(selectedCategory)
  );

  async function handleStatusChange(orderId, newStatus) {
    setUpdatingId(orderId);
    try {
      await onUpdateStatus(orderId, newStatus);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSubmitOrder(e) {
    e.preventDefault();
    setFormError("");
    if (!selectedStayId) {
      setFormError("Select an active stay before placing an order.");
      return;
    }
    if (cart.length === 0) {
      setFormError("Add at least one menu item to the order.");
      return;
    }

    setSubmitting(true);
    try {
      await onPlaceOrder({
        reservationId: Number(selectedStayId),
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          ...(c.customization.trim() ? { customization: c.customization.trim() } : {}),
        })),
        ...(specialNotes.trim() ? { specialNotes: specialNotes.trim() } : {}),
        idempotencyKey,
      });
      setDrawerOpen(false);
      setCart([]);
      setSpecialNotes("");
      setIdempotencyKey(makeIdempotencyKey("fnb"));
    } catch (err) {
      setFormError(err.message || "Unable to place F&B order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Placed</span>
            <Clock size={16} className="text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-ink">{counts.PLACED}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Preparing</span>
            <ChefHat size={16} className="text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-ink">{counts.PREPARING}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Ready to serve</span>
            <UtensilsCrossed size={16} className="text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-ink">{counts.READY}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Delivered</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-ink">{counts.DELIVERED}</div>
        </Card>
      </div>

      {/* Filter & Action Toolbar */}
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === f.key
                  ? "bg-brand text-white"
                  : "border border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search order #, guest, or item"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-surface/50 pl-9 pr-3 text-xs text-ink outline-none focus:border-brand focus:bg-white"
            />
          </div>
          <Button onClick={openNewOrderDrawer} className="h-10 px-4 text-sm">
            <Plus size={16} /> New F&amp;B order
          </Button>
        </div>
      </Card>

      {/* Order Queue Cards */}
      {filteredOrders.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted">
          No food &amp; beverage orders match the current filter.
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredOrders.map((order) => {
            const transition = ORDER_TRANSITIONS[order.status] || { next: null, canCancel: false };
            const isUpdating = updatingId === order.id;

            return (
              <Card key={order.id} className="flex flex-col p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-extrabold text-ink">
                        Order #{order.id}
                      </span>
                      <Badge status={order.status} />
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                        <User size={11} />
                        {order.placedByGuest ? "Guest" : "Staff"}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      <span className="font-semibold text-ink">
                        {order.reservation?.guest?.fullName || "Guest"}
                      </span>
                      {" · "}
                      <span className="font-mono text-brand">
                        {order.reservation?.reference || `#${order.reservationId}`}
                      </span>
                      {" · "}
                      {formatDateTime(order.createdAt)}
                    </div>
                  </div>
                  <div className="text-right font-extrabold text-ink">
                    {formatLkr(order.totalCost)}
                  </div>
                </div>

                {/* Line Items */}
                <ul className="my-3 flex-1 space-y-2 text-sm">
                  {(order.items || []).map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-ink">
                          <span className="font-bold text-brand">{item.quantity}×</span>{" "}
                          {item.menuItem?.name || `Item #${item.menuItemId}`}
                        </div>
                        {item.customization && (
                          <div className="text-xs text-muted">Note: {item.customization}</div>
                        )}
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-muted">
                        {formatLkr(Number(item.unitPriceAtOrder || 0) * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.specialNotes && (
                  <div className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <span className="font-semibold">Special notes:</span> {order.specialNotes}
                  </div>
                )}

                {/* Status Actions */}
                {(transition.next || transition.canCancel) && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    {transition.next && (
                      <Button
                        onClick={() => handleStatusChange(order.id, transition.next)}
                        disabled={isUpdating}
                        className="h-9 px-3.5 text-xs"
                      >
                        {isUpdating && <Loader2 size={13} className="animate-spin" />}
                        {transition.nextLabel}
                      </Button>
                    )}
                    {transition.canCancel && (
                      <Button
                        variant="outline"
                        onClick={() => handleStatusChange(order.id, "CANCELLED")}
                        disabled={isUpdating}
                        className="h-9 border-red-200 px-3.5 text-xs text-red-600 hover:bg-red-50"
                      >
                        <XCircle size={13} /> Cancel
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* New Staff F&B Order Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="New F&B order"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDrawerOpen(false)}
              disabled={submitting}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={() => document.getElementById("new-fnb-order-form")?.requestSubmit()}
              disabled={submitting || cart.length === 0 || !selectedStayId}
              className="flex-[2]"
            >
              {submitting && <Loader2 size={15} className="animate-spin" />}
              {submitting ? "Placing..." : `Place order · ${formatLkr(cartTotal)}`}
            </Button>
          </>
        }
      >
        <form id="new-fnb-order-form" onSubmit={handleSubmitOrder} className="space-y-5">
          {formError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {formError}
            </div>
          )}

          {/* Active Stay */}
          <div>
            <label htmlFor="fnb-stay" className="mb-1.5 block text-xs font-semibold text-ink">
              Charge to stay *
            </label>
            <select
              id="fnb-stay"
              value={selectedStayId}
              onChange={(e) => setSelectedStayId(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
              required
            >
              {stays.length === 0 && <option value="">No active stays available</option>}
              {stays.map((s) => (
                <option key={s.reservationId} value={s.reservationId}>
                  {s.reference} — {s.guest?.fullName || "Guest"} ({s.status.replace("_", "-")})
                </option>
              ))}
            </select>
          </div>

          {/* Menu Browser */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ink">Add menu items</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-8 rounded-lg border border-line bg-white px-2 text-xs outline-none focus:border-brand"
              >
                <option value="ALL">All categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {visibleMenu.length === 0 ? (
              <div className="rounded-xl bg-surface p-4 text-center text-xs text-muted">
                No available menu items in this category.
              </div>
            ) : (
              <div className="max-h-56 divide-y divide-line overflow-y-auto rounded-xl border border-line">
                {visibleMenu.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink">{item.name}</div>
                      <div className="text-xs text-muted">
                        {formatLkr(item.price)}
                        {item.category?.name ? ` · ${item.category.name}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => addItemToCart(item)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-brand/30 bg-brand-soft/60 px-2.5 py-1.5 text-xs font-bold text-brand hover:bg-brand-soft"
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Items */}
          {cart.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-ink">
                <span>Order items ({cart.reduce((n, c) => n + c.quantity, 0)})</span>
                <span className="text-brand">{formatLkr(cartTotal)}</span>
              </div>
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.menuItemId} className="rounded-xl border border-line bg-surface/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{item.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.menuItemId)}
                        aria-label={`Remove ${item.name}`}
                        className="text-muted hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.menuItemId, -1)}
                          aria-label="Decrease quantity"
                          className="grid size-7 place-items-center rounded-lg border border-line bg-white hover:bg-surface"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.menuItemId, 1)}
                          aria-label="Increase quantity"
                          className="grid size-7 place-items-center rounded-lg border border-line bg-white hover:bg-surface"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="text-xs font-bold text-ink">
                        {formatLkr(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                    <input
                      type="text"
                      placeholder="Customization (e.g. mild spice, no ice)"
                      value={item.customization}
                      onChange={(e) => updateCartCustomization(item.menuItemId, e.target.value)}
                      maxLength={255}
                      className="mt-2 h-8 w-full rounded-lg border border-line bg-white px-2.5 text-xs outline-none focus:border-brand"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Special Notes */}
          <div>
            <label htmlFor="fnb-notes" className="mb-1.5 block text-xs font-semibold text-ink">
              Special notes
            </label>
            <textarea
              id="fnb-notes"
              rows={2}
              maxLength={500}
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="Allergies, delivery location, timing..."
              className="w-full rounded-xl border border-line p-3 text-sm outline-none focus:border-brand"
            />
          </div>
        </form>
      </Drawer>
    </div>
  );
}
