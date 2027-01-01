"use client";
import { useState } from "react";
import { Wine, Plus, Minus, Search, Pencil, Loader2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Badge } from "@/components/staff/ui/Badge";
import { Button } from "@/components/staff/ui/Button";
import { Drawer } from "@/components/staff/ui/Drawer";
import { Table, Th, Td } from "@/components/staff/ui/Table";
import { formatDateTime, formatLkr, makeIdempotencyKey } from "./data";

export function BarEntryTab({
  isAdmin,
  stays,
  barItems,
  barOrders,
  onRecordBarOrder,
  onSaveBarItem,
}) {
  const activeBarItems = barItems.filter((item) => item.isActive !== false);

  const [selectedStayId, setSelectedStayId] = useState(() => {
    const preferred = stays.find((s) => s.status === "CHECKED_IN") || stays[0];
    return preferred ? String(preferred.reservationId) : "";
  });
  const [selectedBarItemId, setSelectedBarItemId] = useState(() =>
    activeBarItems[0] ? String(activeBarItems[0].id) : ""
  );
  const [quantity, setQuantity] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey("bar"));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // History filters
  const [historyFilter, setHistoryFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Admin bar item drawer state
  const [itemDrawerOpen, setItemDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemActive, setItemActive] = useState(true);
  const [itemSaving, setItemSaving] = useState(false);
  const [itemError, setItemError] = useState("");

  const effectiveStayId =
    selectedStayId && stays.some((s) => String(s.reservationId) === String(selectedStayId))
      ? selectedStayId
      : stays[0]
        ? String(stays[0].reservationId)
        : "";

  const effectiveBarItemId =
    selectedBarItemId && activeBarItems.some((i) => String(i.id) === String(selectedBarItemId))
      ? selectedBarItemId
      : activeBarItems[0]
        ? String(activeBarItems[0].id)
        : "";

  const chosenItem = activeBarItems.find((i) => String(i.id) === String(effectiveBarItemId));
  const lineTotal = chosenItem ? Number(chosenItem.unitPrice || 0) * Number(quantity || 0) : 0;

  async function handleSubmitBarOrder(e) {
    e.preventDefault();
    setFormError("");
    if (!effectiveStayId) {
      setFormError("Select an active stay to post the bar order.");
      return;
    }
    if (!effectiveBarItemId) {
      setFormError("Select an active bar item.");
      return;
    }
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
      setFormError("Quantity must be at least 1.");
      return;
    }

    setSubmitting(true);
    try {
      await onRecordBarOrder({
        reservationId: Number(effectiveStayId),
        barItemId: Number(effectiveBarItemId),
        quantity: Number(quantity),
        idempotencyKey,
      });
      setQuantity(1);
      setIdempotencyKey(makeIdempotencyKey("bar"));
    } catch (err) {
      setFormError(err.message || "Failed to record bar order.");
    } finally {
      setSubmitting(false);
    }
  }

  function openAddItem() {
    setEditingItem(null);
    setItemName("");
    setItemPrice("");
    setItemActive(true);
    setItemError("");
    setItemDrawerOpen(true);
  }

  function openEditItem(item) {
    setEditingItem(item);
    setItemName(item.name);
    setItemPrice(String(item.unitPrice));
    setItemActive(item.isActive !== false);
    setItemError("");
    setItemDrawerOpen(true);
  }

  async function handleSubmitBarItem(e) {
    e.preventDefault();
    setItemError("");
    const price = Number(itemPrice);
    if (itemName.trim().length < 2) {
      setItemError("Enter a valid item name (at least 2 characters).");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setItemError("Enter a valid unit price greater than 0.");
      return;
    }

    setItemSaving(true);
    try {
      await onSaveBarItem({
        id: editingItem?.id ?? null,
        payload: {
          name: itemName.trim(),
          unitPrice: price,
          isActive: Boolean(itemActive),
        },
      });
      setItemDrawerOpen(false);
    } catch (err) {
      setItemError(err.message || "Unable to save bar item.");
    } finally {
      setItemSaving(false);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredOrders = barOrders.filter((order) => {
    if (historyFilter === "SELECTED" && effectiveStayId && String(order.reservationId) !== String(effectiveStayId)) {
      return false;
    }
    if (!query) return true;
    const ref = order.reservation?.reference?.toLowerCase() || "";
    const guest = order.reservation?.guest?.fullName?.toLowerCase() || "";
    const itemNameMatch = order.barItem?.name?.toLowerCase() || "";
    return ref.includes(query) || guest.includes(query) || itemNameMatch.includes(query);
  });

  const filteredTotal = filteredOrders.reduce((sum, o) => sum + Number(o.totalCost || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Quick Bar Entry Form */}
        <Card className="p-6 lg:col-span-4">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl bg-purple-100 text-purple-700">
              <Wine size={20} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-ink">Record bar order</h2>
              <p className="text-xs text-muted">Posted directly to the guest running bill.</p>
            </div>
          </div>

          <form onSubmit={handleSubmitBarOrder} className="space-y-4">
            {formError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="bar-stay" className="mb-1.5 block text-xs font-semibold text-ink">
                Guest stay *
              </label>
              <select
                id="bar-stay"
                value={effectiveStayId}
                onChange={(e) => {
                  setSelectedStayId(e.target.value);
                  setIdempotencyKey(makeIdempotencyKey("bar"));
                }}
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

            <div>
              <label htmlFor="bar-item" className="mb-1.5 block text-xs font-semibold text-ink">
                Bar item *
              </label>
              <select
                id="bar-item"
                value={effectiveBarItemId}
                onChange={(e) => {
                  setSelectedBarItemId(e.target.value);
                  setIdempotencyKey(makeIdempotencyKey("bar"));
                }}
                className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
                required
              >
                {activeBarItems.length === 0 && <option value="">No active bar items</option>}
                {activeBarItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {formatLkr(item.unitPrice)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Quantity *</span>
              <div className="flex h-11 items-center justify-between rounded-xl border border-line bg-white px-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((q) => Math.max(1, Number(q) - 1));
                    setIdempotencyKey(makeIdempotencyKey("bar"));
                  }}
                  aria-label="Decrease quantity"
                  className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface"
                >
                  <Minus size={14} />
                </button>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(Math.max(1, parseInt(e.target.value || "1", 10)));
                    setIdempotencyKey(makeIdempotencyKey("bar"));
                  }}
                  className="w-16 text-center text-sm font-bold outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setQuantity((q) => Number(q) + 1);
                    setIdempotencyKey(makeIdempotencyKey("bar"));
                  }}
                  aria-label="Increase quantity"
                  className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface p-3.5 text-sm">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Unit price</span>
                <span>{chosenItem ? formatLkr(chosenItem.unitPrice) : "—"}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between border-t border-line pt-1.5 font-extrabold text-ink">
                <span>Total charge</span>
                <span className="text-brand">{formatLkr(lineTotal)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
              <ShieldCheck size={14} className="shrink-0" />
              <span>Duplicate prevention enabled for rapid re-submits.</span>
            </div>

            <Button
              type="submit"
              disabled={submitting || !effectiveStayId || !effectiveBarItemId}
              className="w-full"
            >
              {submitting && <Loader2 size={15} className="animate-spin" />}
              {submitting ? "Posting..." : "Post bar order"}
            </Button>
          </form>
        </Card>

        {/* Right: Bar Order History */}
        <div className="space-y-4 lg:col-span-8">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
              <div>
                <h2 className="text-lg font-extrabold text-ink">Bar order history</h2>
                <p className="text-xs text-muted">
                  {filteredOrders.length} {filteredOrders.length === 1 ? "entry" : "entries"} · Total{" "}
                  <span className="font-bold text-ink">{formatLkr(filteredTotal)}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg border border-line bg-surface p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setHistoryFilter("ALL")}
                    className={`rounded-md px-2.5 py-1 ${
                      historyFilter === "ALL" ? "bg-white text-ink shadow-xs" : "text-muted"
                    }`}
                  >
                    All stays
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryFilter("SELECTED")}
                    className={`rounded-md px-2.5 py-1 ${
                      historyFilter === "SELECTED" ? "bg-white text-ink shadow-xs" : "text-muted"
                    }`}
                  >
                    Selected stay
                  </button>
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    placeholder="Search drink or guest..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 w-48 rounded-lg border border-line bg-surface/50 pl-8 pr-3 text-xs outline-none focus:border-brand focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted">
                No bar orders recorded for this filter.
              </div>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Time</Th>
                    <Th>Stay / Guest</Th>
                    <Th>Bar item</Th>
                    <Th className="text-right">Qty</Th>
                    <Th className="text-right">Total</Th>
                    <Th>Recorded by</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <Td className="whitespace-nowrap text-xs text-muted">
                        {formatDateTime(o.createdAt)}
                      </Td>
                      <Td>
                        <div className="text-sm font-semibold text-ink">
                          {o.reservation?.guest?.fullName || "Guest"}
                        </div>
                        <div className="font-mono text-xs text-brand">
                          {o.reservation?.reference || `#${o.reservationId}`}
                        </div>
                      </Td>
                      <Td>
                        <div className="font-medium text-ink">{o.barItem?.name || `Item #${o.barItemId}`}</div>
                        <div className="text-xs text-muted">{formatLkr(o.unitPriceAtOrder)} each</div>
                      </Td>
                      <Td className="text-right font-bold text-ink">{o.quantity}</Td>
                      <Td className="text-right font-bold text-ink">{formatLkr(o.totalCost)}</Td>
                      <Td className="text-xs text-muted">
                        {o.recordedBy?.fullName || o.recordedBy?.name || "Staff"}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
      </div>

      {/* Bar Catalog (Admins can add/edit/deactivate bar items) */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Bar price list</h2>
            <p className="text-xs text-muted">
              {activeBarItems.length} active · {barItems.length - activeBarItems.length} inactive
            </p>
          </div>
          {isAdmin && (
            <Button onClick={openAddItem} className="h-10 px-4 text-sm">
              <Plus size={16} /> Add bar item
            </Button>
          )}
        </div>

        {barItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">No bar items configured yet.</div>
        ) : (
          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {barItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/40 p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-ink">{item.name}</span>
                    <Badge status={item.isActive ? "ACTIVE" : "DEACTIVATED"} className="px-2 py-0.5 text-xs" />
                  </div>
                  <div className="mt-1 text-sm font-bold text-brand">{formatLkr(item.unitPrice)}</div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openEditItem(item)}
                    aria-label={`Edit ${item.name}`}
                    className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white text-muted hover:bg-surface hover:text-ink"
                  >
                    <Pencil size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Admin Add/Edit Bar Item Drawer */}
      <Drawer
        open={itemDrawerOpen}
        onClose={() => setItemDrawerOpen(false)}
        title={editingItem ? "Edit bar item" : "Add bar item"}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setItemDrawerOpen(false)}
              disabled={itemSaving}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={() => document.getElementById("bar-item-form")?.requestSubmit()}
              disabled={itemSaving}
              className="flex-1"
            >
              {itemSaving && <Loader2 size={14} className="animate-spin" />}
              {itemSaving ? "Saving..." : "Save item"}
            </Button>
          </>
        }
      >
        <form id="bar-item-form" onSubmit={handleSubmitBarItem} className="space-y-4">
          {itemError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {itemError}
            </div>
          )}

          <div>
            <label htmlFor="bar-item-name" className="mb-1.5 block text-xs font-semibold text-ink">
              Item name *
            </label>
            <input
              id="bar-item-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Lion Beer (625ml)"
              className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="bar-item-price" className="mb-1.5 block text-xs font-semibold text-ink">
              Unit price (Rs.) *
            </label>
            <input
              id="bar-item-price"
              type="number"
              required
              min="0.01"
              step="0.01"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              placeholder="900"
              className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
            />
          </div>

          <label className="flex items-center gap-3 rounded-xl bg-surface p-4">
            <input
              type="checkbox"
              checked={itemActive}
              onChange={(e) => setItemActive(e.target.checked)}
              className="size-4 accent-teal-700"
            />
            <span>
              <span className="block text-sm font-semibold text-ink">Active</span>
              <span className="text-xs text-muted">Available for staff to post on bar orders.</span>
            </span>
          </label>
        </form>
      </Drawer>
    </div>
  );
}
