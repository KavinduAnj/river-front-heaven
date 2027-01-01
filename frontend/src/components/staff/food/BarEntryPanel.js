"use client";
import { useMemo, useState } from "react";
import {
  Check,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Search,
  Wine,
} from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Badge } from "@/components/staff/ui/Badge";
import { Button } from "@/components/staff/ui/Button";
import { Drawer } from "@/components/staff/ui/Drawer";
import { Alert } from "@/components/staff/ui/Alert";
import { Field, Input, Select, Textarea } from "@/components/staff/ui/form";
import { Table, Th, Td } from "@/components/staff/ui/Table";
import {
  formatLkr,
  formatStayDateRange,
  formatTimeOnly,
  getCabanaName,
  makeIdempotencyKey,
  validateBarEntry,
  validateBarItemForm,
} from "@/lib/order-queue-helpers";

/**
 * Staff Bar tab matching the 65/35 two-column layout:
 * - Left: Bar items card (count, live search, responsive table) + Recent usage card
 * - Right: Record bar usage card (stay selector, current stay summary, item selector,
 *   quantity stepper, live charge summary, amber submit button)
 */
export function BarEntryPanel({
  staffUser,
  isAdmin = false,
  stays = [],
  barItems = [],
  barOrders = [],
  onRecordBarOrder,
  onSaveBarItem,
}) {
  const activeBarItems = useMemo(
    () => barItems.filter((item) => item.isActive !== false),
    [barItems]
  );

  const [selectedStayId, setSelectedStayId] = useState("");
  const [selectedBarItemId, setSelectedBarItemId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey("bar"));
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Bar items table search
  const [itemSearch, setItemSearch] = useState("");

  // Recent usage filters
  const [stayFilter, setStayFilter] = useState("ALL");
  const [usageSearch, setUsageSearch] = useState("");

  // Session handoff notes keyed by created barOrder ID
  const [sessionNotes, setSessionNotes] = useState({});

  // Admin bar item management drawer state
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
      : (() => {
          const preferred = stays.find((s) => s.status === "CHECKED_IN") || stays[0];
          return preferred ? String(preferred.reservationId) : "";
        })();

  const effectiveBarItemId =
    selectedBarItemId && activeBarItems.some((i) => String(i.id) === String(selectedBarItemId))
      ? selectedBarItemId
      : activeBarItems[0]
        ? String(activeBarItems[0].id)
        : "";

  const chosenStay = stays.find((s) => String(s.reservationId) === String(effectiveStayId)) || null;
  const chosenItem = activeBarItems.find((i) => String(i.id) === String(effectiveBarItemId)) || null;
  const unitPrice = chosenItem ? Number(chosenItem.unitPrice || 0) : 0;
  const numericQty = Number.isFinite(Number(quantity)) ? Math.max(0, Number(quantity)) : 0;
  const lineTotal = unitPrice * numericQty;

  const filteredBarItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return (barItems || []).filter((item) => {
      if (!q) return true;
      return `${item.name || ""} ${item.isActive === false ? "inactive" : "active"}`
        .toLowerCase()
        .includes(q);
    });
  }, [barItems, itemSearch]);

  const filteredOrders = useMemo(() => {
    const q = usageSearch.trim().toLowerCase();
    return (barOrders || []).filter((entry) => {
      if (stayFilter !== "ALL" && String(entry.reservationId) !== String(stayFilter)) {
        return false;
      }
      if (!q) return true;
      const hay = [
        `#${entry.id}`,
        entry.barItem?.name || "",
        entry.reservation?.reference || "",
        entry.reservation?.guest?.fullName || "",
        entry.recordedBy?.fullName || "",
        sessionNotes[entry.id] || "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [barOrders, stayFilter, usageSearch, sessionNotes]);

  const recordedTodayTotal = useMemo(() => {
    const today = new Date().toDateString();
    return (barOrders || [])
      .filter((entry) => new Date(entry.createdAt).toDateString() === today)
      .reduce((sum, entry) => sum + Number(entry.totalCost || 0), 0);
  }, [barOrders]);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    []
  );

  const canSubmit = Boolean(effectiveStayId) && Boolean(effectiveBarItemId) && !submitting;

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setFormError("");

    const validation = validateBarEntry({
      reservationId: effectiveStayId,
      barItemId: effectiveBarItemId,
      quantity,
      notes,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await onRecordBarOrder({
        ...validation.payload,
        idempotencyKey,
      });

      const createdOrderId = result?.order?.id;
      if (createdOrderId && notes.trim()) {
        setSessionNotes((prev) => ({ ...prev, [createdOrderId]: notes.trim() }));
      }

      setQuantity(1);
      setNotes("");
      setIdempotencyKey(makeIdempotencyKey("bar"));
    } catch (err) {
      setFormError(err.message || "Failed to record bar usage.");
    } finally {
      setSubmitting(false);
    }
  }

  function openNewBarItem() {
    setEditingItem(null);
    setItemName("");
    setItemPrice("");
    setItemActive(true);
    setItemError("");
    setItemDrawerOpen(true);
  }

  function openEditBarItem(item) {
    setEditingItem(item);
    setItemName(item.name);
    setItemPrice(String(item.unitPrice));
    setItemActive(item.isActive !== false);
    setItemError("");
    setItemDrawerOpen(true);
  }

  async function handleSaveBarItem(e) {
    e.preventDefault();
    if (itemSaving) return;
    setItemError("");

    const validation = validateBarItemForm({ name: itemName, unitPrice: itemPrice });
    if (!validation.valid) {
      setItemError(Object.values(validation.errors)[0]);
      return;
    }

    setItemSaving(true);
    try {
      await onSaveBarItem(
        { ...validation.payload, isActive: itemActive },
        editingItem?.id
      );
      setItemDrawerOpen(false);
    } catch (err) {
      setItemError(err.message || "Could not save bar item.");
    } finally {
      setItemSaving(false);
    }
  }

  const stayDates = chosenStay
    ? formatStayDateRange(chosenStay.checkInDate, chosenStay.checkOutDate)
    : "";
  const stayCabana = chosenStay ? getCabanaName(chosenStay.cabana) : "";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left column (~65%): Bar items + Recent usage */}
      <div className="space-y-6 lg:col-span-8">
        {/* Bar items card */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-4 p-6 pb-4">
            <div>
              <h2 className="text-xl font-extrabold text-ink">Bar items</h2>
              <p className="mt-1 text-sm text-muted">
                {barItems.length} {barItems.length === 1 ? "offering" : "offerings"} · Prices per unit
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button
                  variant="outline"
                  className="h-10 px-3.5 text-sm"
                  onClick={openNewBarItem}
                >
                  <Plus size={15} /> Add item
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
              <Input
                aria-label="Search bar items"
                placeholder="Search bar items"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                className="h-11 pl-10 text-sm"
              />
            </div>
          </div>

          {filteredBarItems.length === 0 ? (
            <div className="border-t border-line p-10 text-center text-sm text-muted">
              {itemSearch.trim()
                ? "No bar items match your search."
                : "No bar items configured yet."}
            </div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Item</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Price</Th>
                  {isAdmin && <Th className="w-16 text-right">Edit</Th>}
                </tr>
              </thead>
              <tbody>
                {filteredBarItems.map((item) => {
                  const isSelected = String(item.id) === String(effectiveBarItemId);
                  return (
                    <tr
                      key={item.id}
                      className={isSelected ? "bg-brand-soft/30" : undefined}
                    >
                      <Td>
                        <button
                          type="button"
                          disabled={item.isActive === false}
                          onClick={() => {
                            if (item.isActive !== false) {
                              setSelectedBarItemId(String(item.id));
                              setFieldErrors((prev) => ({ ...prev, barItemId: undefined }));
                            }
                          }}
                          className="text-left font-semibold text-ink hover:text-brand disabled:cursor-default disabled:hover:text-ink"
                        >
                          {item.name}
                        </button>
                      </Td>
                      <Td>
                        <Badge tone={item.isActive !== false ? "green" : "grey"}>
                          {item.isActive !== false ? "Active" : "Inactive"}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap text-right font-semibold text-brand">
                        {formatLkr(item.unitPrice)}
                      </Td>
                      {isAdmin && (
                        <Td className="text-right">
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => openEditBarItem(item)}
                            className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-brand"
                          >
                            <Pencil size={14} />
                          </button>
                        </Td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>

        {/* Recent usage card */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
            <div>
              <h3 className="text-lg font-extrabold text-ink">Recent usage</h3>
              <p className="text-xs text-muted">
                Today: <span className="font-semibold text-ink">{formatLkr(recordedTodayTotal)}</span>
                {" · "}
                {barOrders.length} {barOrders.length === 1 ? "entry" : "entries"}
              </p>
            </div>
            <span className="text-sm font-medium text-muted">{todayLabel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface/40 px-6 py-3">
            <div className="relative min-w-[180px] flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <Input
                aria-label="Search recent usage"
                placeholder="Search item, guest, staff..."
                value={usageSearch}
                onChange={(e) => setUsageSearch(e.target.value)}
                className="h-9 pl-9 text-xs"
              />
            </div>
            <div className="w-full sm:w-44">
              <Select
                aria-label="Filter recent usage by stay"
                value={stayFilter}
                onChange={(e) => setStayFilter(e.target.value)}
                className="h-9 text-xs"
              >
                <option value="ALL">All stays</option>
                {stays.map((stay) => (
                  <option key={stay.reservationId} value={stay.reservationId}>
                    {stay.reference}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              {usageSearch.trim() || stayFilter !== "ALL"
                ? "No usage entries match the current filters."
                : "No bar usage recorded yet."}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filteredOrders.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-3 px-6 py-4"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="w-12 shrink-0 pt-0.5 text-sm font-medium text-muted">
                      {formatTimeOnly(entry.createdAt)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-ink">
                        {entry.barItem?.name || `Item #${entry.barItemId}`}
                        <span className="font-normal text-muted">
                          {" · "}
                          {entry.quantity} {entry.quantity === 1 ? "unit" : "units"}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        {entry.reservation?.guest?.fullName || "Guest"} ·{" "}
                        {entry.reservation?.reference || `RES-${entry.reservationId}`}
                        {entry.recordedBy?.fullName ? ` · ${entry.recordedBy.fullName}` : ""}
                      </div>
                      {sessionNotes[entry.id] && (
                        <div className="mt-0.5 text-xs text-muted">
                          Note: {sessionNotes[entry.id]}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-bold text-brand">
                    {formatLkr(entry.totalCost)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Right column (~35%): Record bar usage card */}
      <Card className="p-6 lg:sticky lg:top-6 lg:col-span-4">
        <div className="mb-5">
          <h2 className="text-xl font-extrabold text-ink">Record bar usage</h2>
          <p className="mt-1 text-sm text-muted">
            Link items served to the guest&apos;s stay and running bill.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && <Alert tone="error">{formError}</Alert>}

          <Field
            label="Guest or current stay"
            htmlFor="bar-stay-select"
            error={fieldErrors.reservationId}
            hint={stays.length > 0 ? "Choose an active stay to link this charge." : undefined}
          >
            <Select
              id="bar-stay-select"
              value={effectiveStayId}
              error={fieldErrors.reservationId}
              onChange={(e) => {
                setSelectedStayId(e.target.value);
                setFieldErrors((prev) => ({ ...prev, reservationId: undefined }));
              }}
            >
              {stays.length === 0 && <option value="">No active stays available</option>}
              {stays.map((stay) => (
                <option key={stay.reservationId} value={stay.reservationId}>
                  {stay.guest?.fullName || stay.guestName || "Guest"} · {stay.reference}
                </option>
              ))}
            </Select>
          </Field>

          {/* Current stay summary box */}
          {chosenStay && (
            <div className="rounded-xl bg-brand-soft/60 p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold text-ink">
                  {chosenStay.guest?.fullName || chosenStay.guestName || "Guest"}
                </span>
                <span className="shrink-0 text-xs font-semibold text-brand">
                  {chosenStay.status === "CHECKED_IN" ? "Current stay" : "Confirmed"}
                </span>
              </div>
              <div className="mt-1 text-xs font-medium text-muted">
                {chosenStay.reference}
                {typeof chosenStay.nights === "number"
                  ? ` · ${chosenStay.nights} ${chosenStay.nights === 1 ? "night" : "nights"}`
                  : ""}
              </div>
              {(stayDates || stayCabana) && (
                <div className="mt-0.5 text-xs text-muted">
                  {[stayDates, stayCabana].filter(Boolean).join(" · ")}
                </div>
              )}
              {chosenStay.balanceDue !== undefined && (
                <div className="mt-2 border-t border-brand/15 pt-2 text-xs text-muted">
                  Current balance:{" "}
                  <span className="font-bold text-ink">{formatLkr(chosenStay.balanceDue)}</span>
                </div>
              )}
            </div>
          )}

          <Field
            label="Bar item"
            htmlFor="bar-item-select"
            error={fieldErrors.barItemId}
            hint={chosenItem ? `${formatLkr(chosenItem.unitPrice)} each` : undefined}
          >
            <Select
              id="bar-item-select"
              value={effectiveBarItemId}
              error={fieldErrors.barItemId}
              onChange={(e) => {
                setSelectedBarItemId(e.target.value);
                setFieldErrors((prev) => ({ ...prev, barItemId: undefined }));
              }}
            >
              {activeBarItems.length === 0 && <option value="">No active bar items</option>}
              {activeBarItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Quantity"
            htmlFor="bar-quantity"
            error={fieldErrors.quantity}
            hint={
              chosenItem && numericQty > 0
                ? `${numericQty} × ${chosenItem.name}`
                : undefined
            }
          >
            <div className="flex h-12 items-center overflow-hidden rounded-xl border border-line bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => {
                  setQuantity((q) => Math.max(1, Number(q || 1) - 1));
                  setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                }}
                className="grid h-full w-12 shrink-0 place-items-center text-ink hover:bg-surface disabled:opacity-40"
                disabled={Number(quantity) <= 1}
              >
                <Minus size={16} />
              </button>
              <input
                id="bar-quantity"
                type="number"
                min={1}
                max={99}
                step={1}
                value={quantity}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuantity(val === "" ? "" : Math.max(1, Number(val)));
                  setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                }}
                className="h-full w-full bg-transparent text-center text-base font-bold text-ink outline-none"
              />
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => {
                  setQuantity((q) => Math.min(99, Number(q || 0) + 1));
                  setFieldErrors((prev) => ({ ...prev, quantity: undefined }));
                }}
                className="grid h-full w-12 shrink-0 place-items-center text-ink hover:bg-surface"
              >
                <Plus size={16} />
              </button>
            </div>
          </Field>

          {/* Charge summary box */}
          <div className="rounded-xl border border-line bg-surface/60 p-4">
            <div className="text-xs font-semibold text-ink">Charge to this stay</div>
            <div className="mt-1 text-xl font-extrabold text-brand">
              {formatLkr(lineTotal)}
            </div>
            <div className="mt-1 text-xs text-muted">
              {chosenItem
                ? `${formatLkr(unitPrice)} × ${numericQty || 0} served.`
                : "Select an item to calculate the charge."}
            </div>
          </div>

          <Field
            label="Shift / handoff notes (optional)"
            htmlFor="bar-notes"
            error={fieldErrors.notes}
          >
            <Textarea
              id="bar-notes"
              placeholder="Optional note for bar shift handoff..."
              value={notes}
              maxLength={250}
              error={fieldErrors.notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setFieldErrors((prev) => ({ ...prev, notes: undefined }));
              }}
              className="min-h-16 text-sm"
            />
          </Field>

          <p className="text-xs text-muted">
            Record after serving{staffUser?.fullName ? ` · Logged by ${staffUser.fullName}` : ""}.
            This adds a bar usage entry to the selected stay.
          </p>

          <Button type="submit" disabled={!canSubmit} className="w-full">
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Recording...
              </>
            ) : (
              <>
                <Check size={16} /> Record bar usage
              </>
            )}
          </Button>
        </form>
      </Card>

      {/* Admin create/edit bar item drawer */}
      <Drawer
        open={itemDrawerOpen}
        onClose={() => !itemSaving && setItemDrawerOpen(false)}
        title={editingItem ? "Edit bar item" : "Add bar item"}
        footer={
          <>
            <Button
              variant="outline"
              className="flex-1"
              disabled={itemSaving}
              onClick={() => setItemDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="bar-item-form"
              className="flex-1"
              disabled={itemSaving}
            >
              {itemSaving ? "Saving..." : editingItem ? "Save changes" : "Create item"}
            </Button>
          </>
        }
      >
        <form id="bar-item-form" onSubmit={handleSaveBarItem} className="space-y-4">
          {itemError && <Alert tone="error">{itemError}</Alert>}

          <Field label="Item name" htmlFor="bar-item-name">
            <Input
              id="bar-item-name"
              placeholder="Item name"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
            />
          </Field>

          <Field label="Unit price (LKR)" htmlFor="bar-item-price">
            <Input
              id="bar-item-price"
              type="number"
              min="1"
              step="0.01"
              placeholder="0.00"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
            />
          </Field>

          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={itemActive}
              onChange={(e) => setItemActive(e.target.checked)}
              className="size-4 accent-brand"
            />
            Active (available for staff selection)
          </label>
        </form>
      </Drawer>
    </div>
  );
}
