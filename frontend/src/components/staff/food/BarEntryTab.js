"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Wine, Plus, Minus, Search, Pencil, Loader2, ShieldCheck, Check } from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Badge } from "@/components/staff/ui/Badge";
import { Button } from "@/components/staff/ui/Button";
import { Drawer } from "@/components/staff/ui/Drawer";
import { Table, Th, Td } from "@/components/staff/ui/Table";
import {
  formatGuestCount,
  formatHistoryTime,
  formatLkr,
  formatStayDateRange,
  makeIdempotencyKey,
} from "./data";

export function BarEntryTab({
  isAdmin,
  stays,
  barItems,
  barOrders,
  onRecordBarOrder,
  onSaveBarItem,
}) {
  const activeBarItems = useMemo(
    () => barItems.filter((item) => item.isActive !== false),
    [barItems]
  );
  const inactiveCount = barItems.length - activeBarItems.length;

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

  // Bar price list search
  const [itemSearch, setItemSearch] = useState("");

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

  // Only make the order form sticky if it fits completely inside the viewport
  // so the "Post bar order" button is always reachable.
  const orderCardRef = useRef(null);
  const [canStick, setCanStick] = useState(false);

  useEffect(() => {
    const el = orderCardRef.current;
    if (!el) return;

    const updateStickiness = () => {
      const cardHeight = el.getBoundingClientRect().height;
      const fitsInViewport = cardHeight + 48 <= window.innerHeight;
      setCanStick(fitsInViewport);
    };

    updateStickiness();
    window.addEventListener("resize", updateStickiness);

    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateStickiness);
      observer.observe(el);
    }

    return () => {
      window.removeEventListener("resize", updateStickiness);
      if (observer) observer.disconnect();
    };
  }, []);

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

  const chosenStay = stays.find((s) => String(s.reservationId) === String(effectiveStayId)) || null;
  const chosenItem = activeBarItems.find((i) => String(i.id) === String(effectiveBarItemId)) || null;
  const lineTotal = chosenItem ? Number(chosenItem.unitPrice || 0) * Number(quantity || 0) : 0;

  const stayDateRange = chosenStay
    ? formatStayDateRange(chosenStay.checkInDate, chosenStay.checkOutDate)
    : "";
  const stayGuestCount = chosenStay
    ? formatGuestCount(chosenStay.adults, chosenStay.children)
    : "";
  const stayStatusLabel = chosenStay?.status
    ? chosenStay.status === "CHECKED_IN"
      ? "Current stay"
      : chosenStay.status.charAt(0) + chosenStay.status.slice(1).toLowerCase().replace("_", "-")
    : "";

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    []
  );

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

  const itemQuery = itemSearch.trim().toLowerCase();
  const filteredBarItems = barItems.filter((item) => {
    if (!itemQuery) return true;
    const statusText = item.isActive !== false ? "active" : "inactive";
    return (
      (item.name || "").toLowerCase().includes(itemQuery) ||
      statusText.includes(itemQuery)
    );
  });

  const query = search.trim().toLowerCase();
  const filteredOrders = barOrders.filter((order) => {
    if (historyFilter === "SELECTED" && effectiveStayId && String(order.reservationId) !== String(effectiveStayId)) {
      return false;
    }
    if (!query) return true;
    const ref = order.reservation?.reference?.toLowerCase() || "";
    const guest = order.reservation?.guest?.fullName?.toLowerCase() || "";
    const itemNameMatch = order.barItem?.name?.toLowerCase() || "";
    const staffMatch = (order.recordedBy?.fullName || order.recordedBy?.name || "").toLowerCase();
    return (
      ref.includes(query) ||
      guest.includes(query) ||
      itemNameMatch.includes(query) ||
      staffMatch.includes(query)
    );
  });

  const filteredTotal = filteredOrders.reduce((sum, o) => sum + Number(o.totalCost || 0), 0);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
      {/* Left column (~65%): Bar price list + Bar order history */}
      <div className="order-2 space-y-6 lg:order-1">
        {/* Bar price list card */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-4 p-6 pb-4">
            <div>
              <h2 className="text-xl font-extrabold text-ink">Bar price list</h2>
              <p className="mt-1 text-xs text-muted">
                {activeBarItems.length} active · {inactiveCount} inactive
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {isAdmin && (
                <Button variant="outline" onClick={openAddItem} className="h-10 px-4 text-sm">
                  <Plus size={15} /> Add bar item
                </Button>
              )}
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <Wine size={18} />
              </span>
            </div>
          </div>

          <div className="px-6 pb-5">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                aria-label="Search bar items"
                placeholder="Search bar items"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted focus:border-brand"
              />
            </div>
          </div>

          {barItems.length === 0 ? (
            <div className="border-t border-line px-6 py-12 text-center">
              <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-surface text-muted">
                <Wine size={20} />
              </span>
              <p className="text-sm font-semibold text-ink">No bar items configured yet</p>
              <p className="mt-1 text-xs text-muted">
                {isAdmin
                  ? "Add your first bar item to start recording bar charges."
                  : "Ask an administrator to add bar items before posting orders."}
              </p>
              {isAdmin && (
                <Button onClick={openAddItem} className="mt-4 h-10 px-4 text-sm">
                  <Plus size={15} /> Add bar item
                </Button>
              )}
            </div>
          ) : filteredBarItems.length === 0 ? (
            <div className="border-t border-line px-6 py-10 text-center text-sm text-muted">
              <p>No bar items match &ldquo;{itemSearch.trim()}&rdquo;.</p>
              <button
                type="button"
                onClick={() => setItemSearch("")}
                className="mt-2 text-xs font-semibold text-brand hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Item</Th>
                  <Th className="text-right">Price</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredBarItems.map((item) => {
                  const isActive = item.isActive !== false;
                  const isSelected = String(item.id) === String(effectiveBarItemId);
                  return (
                    <tr
                      key={item.id}
                      className={isSelected ? "bg-brand-soft/30" : undefined}
                    >
                      <Td>
                        <button
                          type="button"
                          disabled={!isActive}
                          onClick={() => {
                            if (isActive) {
                              setSelectedBarItemId(String(item.id));
                              setIdempotencyKey(makeIdempotencyKey("bar"));
                            }
                          }}
                          className="text-left font-semibold text-ink hover:text-brand disabled:cursor-default disabled:hover:text-ink"
                        >
                          {item.name}
                        </button>
                      </Td>
                      <Td className="whitespace-nowrap text-right font-semibold text-brand">
                        {formatLkr(item.unitPrice)}
                      </Td>
                      <Td>
                        <Badge
                          status={isActive ? "ACTIVE" : "DEACTIVATED"}
                          className="px-2.5 py-0.5 text-xs"
                        />
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBarItemId(String(item.id));
                                setIdempotencyKey(makeIdempotencyKey("bar"));
                              }}
                              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                isSelected
                                  ? "bg-brand-soft text-brand-dark"
                                  : "text-brand hover:bg-surface"
                              }`}
                            >
                              {isSelected ? "Selected" : "Select"}
                            </button>
                          )}
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => openEditItem(item)}
                              aria-label={`Edit ${item.name}`}
                              title={`Edit ${item.name}`}
                              className="inline-grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white text-muted hover:bg-surface hover:text-ink"
                            >
                              <Pencil size={14} />
                            </button>
                          ) : (
                            !isActive && <span className="text-xs text-muted">—</span>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>

        {/* Bar order history card */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
            <div>
              <h2 className="text-lg font-extrabold text-ink">Bar order history</h2>
              <p className="mt-0.5 text-xs text-muted">
                {filteredOrders.length} {filteredOrders.length === 1 ? "entry" : "entries"} · Total{" "}
                <span className="font-bold text-ink">{formatLkr(filteredTotal)}</span>
              </p>
            </div>
            <span className="text-xs font-medium text-muted">{todayLabel}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/40 px-6 py-3">
            <div className="flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setHistoryFilter("ALL")}
                className={`rounded-md px-3 py-1.5 transition ${
                  historyFilter === "ALL" ? "bg-brand-soft text-brand-dark" : "text-muted hover:text-ink"
                }`}
              >
                All stays
              </button>
              <button
                type="button"
                onClick={() => setHistoryFilter("SELECTED")}
                className={`rounded-md px-3 py-1.5 transition ${
                  historyFilter === "SELECTED" ? "bg-brand-soft text-brand-dark" : "text-muted hover:text-ink"
                }`}
              >
                Selected stay
              </button>
            </div>

            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                aria-label="Search bar order history"
                placeholder="Search drink or guest..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-lg border border-line bg-white pl-8 pr-3 text-xs text-ink outline-none placeholder:text-muted focus:border-brand"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted">
              No bar orders recorded for this filter.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filteredOrders.map((o) => {
                const recordedBy = o.recordedBy?.fullName || o.recordedBy?.name || "Staff";
                return (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-6 py-4"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <span className="min-w-[3.25rem] shrink-0 pt-0.5 text-xs font-medium text-muted">
                        {formatHistoryTime(o.createdAt)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink">
                          {o.barItem?.name || `Item #${o.barItemId}`}
                          <span className="font-normal text-muted">
                            {" · "}
                            {o.quantity} {o.quantity === 1 ? "unit" : "units"}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-muted">
                          {o.reservation?.guest?.fullName || "Guest"} ·{" "}
                          <span className="font-mono text-brand">
                            {o.reservation?.reference || `#${o.reservationId}`}
                          </span>
                          {" · "}
                          {formatLkr(o.unitPriceAtOrder)} each · {recordedBy}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-sm font-bold text-ink">
                      {formatLkr(o.totalCost)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Right column (~35%): Record bar order form (shown first on tablet/mobile) */}
      <Card
        ref={orderCardRef}
        className={`order-1 p-6 lg:order-2 ${canStick ? "lg:sticky lg:top-6" : ""}`}
      >
        <div className="mb-5">
          <h2 className="text-xl font-extrabold text-ink">Record bar order</h2>
          <p className="mt-1 text-xs text-muted">
            Posted directly to the guest running bill.
          </p>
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
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand"
              required
            >
              {stays.length === 0 && <option value="">No active stays available</option>}
              {stays.map((s) => (
                <option key={s.reservationId} value={s.reservationId}>
                  {s.guest?.fullName || "Guest"} · {s.reference}
                </option>
              ))}
            </select>
          </div>

          {chosenStay && (
            <div className="rounded-xl bg-brand-soft/60 p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold text-ink">
                  {chosenStay.guest?.fullName || "Guest"}
                </span>
                {stayStatusLabel && (
                  <span className="shrink-0 font-semibold text-brand">{stayStatusLabel}</span>
                )}
              </div>
              <div className="mt-1 font-medium text-muted">
                <span className="font-mono text-ink/80">{chosenStay.reference}</span>
                {stayGuestCount && <span> · {stayGuestCount}</span>}
              </div>
              {(stayDateRange || chosenStay.cabana) && (
                <div className="mt-0.5 text-muted">
                  {[stayDateRange, chosenStay.cabana].filter(Boolean).join(" · ")}
                </div>
              )}
            </div>
          )}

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
              disabled={activeBarItems.length === 0}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand disabled:bg-surface disabled:text-muted"
              required
            >
              {activeBarItems.length === 0 && <option value="">No active bar items</option>}
              {activeBarItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — {formatLkr(item.unitPrice)}
                </option>
              ))}
            </select>
            {barItems.length === 0 ? (
              <p className="mt-1.5 text-xs text-muted">
                No bar items configured yet.
                {isAdmin && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={openAddItem}
                      className="font-semibold text-brand hover:underline"
                    >
                      Add bar item
                    </button>
                  </>
                )}
              </p>
            ) : chosenItem ? (
              <p className="mt-1.5 text-xs text-muted">
                {formatLkr(chosenItem.unitPrice)} each
              </p>
            ) : null}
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
                disabled={Number(quantity) <= 1}
                className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface disabled:opacity-40"
              >
                <Minus size={14} />
              </button>
              <input
                type="number"
                aria-label="Quantity"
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

          <div className="rounded-xl border border-line bg-surface/60 p-4 text-sm">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Unit price</span>
              <span>{chosenItem ? formatLkr(chosenItem.unitPrice) : "—"}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 font-extrabold text-ink">
              <span>Total charge</span>
              <span className="text-base text-brand">{formatLkr(lineTotal)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {chosenItem
                ? `${formatLkr(chosenItem.unitPrice)} × ${Number(quantity || 0)} served.`
                : "Select an item to calculate the charge."}
            </p>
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
            {submitting ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Check size={15} />
            )}
            {submitting ? "Posting..." : "Post bar order"}
          </Button>
        </form>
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
