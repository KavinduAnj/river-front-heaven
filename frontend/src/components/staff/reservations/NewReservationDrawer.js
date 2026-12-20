"use client";
import { useEffect, useState } from "react";
import { X, Lock, Plus, Minus, Check, AlertTriangle, CheckCircle2, BedDouble, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, calculateNights, checkAvailability, getTodayDateStr } from "./data";

export function NewReservationDrawer({
  open,
  mode = "create",
  editingReservation = null,
  isDemoMode = false,
  onClose,
  packages,
  guests,
  reservations,
  maintenance,
  initialDates,
  onSaveReservation,
  onAddNewGuest,
}) {
  const isEdit = mode === "edit" && Boolean(editingReservation);
  const todayStr = getTodayDateStr();

  const activePackages = packages.filter((p) => p.isActive !== false);
  const selectablePackages = activePackages.length > 0 ? activePackages : packages;

  const defaultCheckIn = isEdit
    ? editingReservation.checkInDate
    : initialDates?.checkIn || todayStr;
  const defaultCheckOut = isEdit
    ? editingReservation.checkOutDate
    : initialDates?.checkOut && initialDates.checkOut > defaultCheckIn
      ? initialDates.checkOut
      : addDays(defaultCheckIn, 2);

  const [selectedGuestId, setSelectedGuestId] = useState(() =>
    isEdit
      ? editingReservation.guestId ?? ""
      : guests?.[0]?.id ?? ""
  );
  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [selectedPackageId, setSelectedPackageId] = useState(() => {
    if (isEdit && editingReservation.packageId) return Number(editingReservation.packageId);
    const preferred = selectablePackages.find((p) => Number(p.id) === 2) || selectablePackages[0];
    return preferred ? Number(preferred.id) : "";
  });
  const [adults, setAdults] = useState(() => (isEdit ? Number(editingReservation.adults) : 2));
  const [childrenCount, setChildrenCount] = useState(() => (isEdit ? Number(editingReservation.children) : 0));
  const [bookingSource, setBookingSource] = useState(() => (isEdit ? editingReservation.source : "PHONE"));
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advanceMethod, setAdvanceMethod] = useState("CASH");
  const [notes, setNotes] = useState(() => (isEdit ? editingReservation.notes || "" : ""));
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Backend availability check state (used in live mode)
  const [remoteAvailability, setRemoteAvailability] = useState(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  // Quick add guest modal state
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestIdNumber, setNewGuestIdNumber] = useState("");
  const [newGuestPhone, setNewGuestPhone] = useState("");
  const [newGuestEmail, setNewGuestEmail] = useState("");
  const [newGuestAddress, setNewGuestAddress] = useState("");
  const [guestSaving, setGuestSaving] = useState(false);
  const [guestError, setGuestError] = useState("");

  const activePackage =
    selectablePackages.find((p) => Number(p.id) === Number(selectedPackageId)) ||
    selectablePackages[0] || {
      id: 0,
      name: "Package",
      pricePerNight: 0,
      maxAdults: 4,
      maxChildren: 2,
      maxTotal: 6,
    };

  const nights = calculateNights(checkIn, checkOut);
  const totalAmount = Number(activePackage.pricePerNight || 0) * nights;

  // Date validity checks
  const isPastCheckIn = !isEdit && Boolean(checkIn) && checkIn < todayStr;
  const hasValidRange = Boolean(checkIn && checkOut && checkOut > checkIn);

  // Capacity validations
  const totalGuests = adults + childrenCount;
  const maxTotal = activePackage.maxTotal || activePackage.maxAdults + activePackage.maxChildren;
  const isAdultLimitExceeded = adults > activePackage.maxAdults;
  const isChildrenLimitExceeded = childrenCount > activePackage.maxChildren;
  const isTotalLimitExceeded = totalGuests > maxTotal;

  let capacityWarning = null;
  if (isAdultLimitExceeded) {
    capacityWarning = `${adults} adults exceed the ${activePackage.name} package limit of ${activePackage.maxAdults} adults. Reduce the guest count before saving.`;
  } else if (isChildrenLimitExceeded) {
    capacityWarning = `${childrenCount} children exceed the ${activePackage.name} package limit of ${activePackage.maxChildren} children. Reduce the guest count before saving.`;
  } else if (isTotalLimitExceeded) {
    capacityWarning = `${totalGuests} guests exceed the ${activePackage.name} package limit of ${maxTotal} guests. Reduce the guest count before saving.`;
  }

  // Local availability check (always instant; authoritative in demo mode)
  const localAvailability = checkAvailability(
    checkIn,
    checkOut,
    reservations,
    maintenance,
    isEdit ? editingReservation.id : null
  );

  // Live backend availability check when authenticated
  useEffect(() => {
    if (!open || isDemoMode || !hasValidRange) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setCheckingAvailability(true);
      try {
        const params = new URLSearchParams({ from: checkIn, to: checkOut });
        if (isEdit && editingReservation?.id) {
          params.set("excludeId", String(editingReservation.id));
        }
        const res = await api(`/reservations/availability?${params.toString()}`);
        if (!cancelled) {
          setRemoteAvailability({
            key: `${checkIn}|${checkOut}|${isEdit ? editingReservation?.id : ""}`,
            available: Boolean(res.available),
            conflictRef: res.conflictReference || null,
            conflictType: res.conflictType || null,
            reason:
              res.reason ||
              (res.available
                ? null
                : res.conflictReference
                  ? `Conflicts with ${res.conflictReference}`
                  : "Cabana is not available for selected dates."),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setRemoteAvailability({
            key: `${checkIn}|${checkOut}|${isEdit ? editingReservation?.id : ""}`,
            error: err.message || "Unable to verify availability right now.",
          });
        }
      } finally {
        if (!cancelled) setCheckingAvailability(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, isDemoMode, hasValidRange, checkIn, checkOut, isEdit, editingReservation?.id]);

  const currentRangeKey = `${checkIn}|${checkOut}|${isEdit ? editingReservation?.id : ""}`;
  const matchingRemote =
    !isDemoMode && remoteAvailability?.key === currentRangeKey ? remoteAvailability : null;

  const availability =
    matchingRemote && typeof matchingRemote.available === "boolean"
      ? matchingRemote
      : localAvailability;

  const advanceNum = advanceAmount === "" ? 0 : Number(advanceAmount);
  const invalidAdvance = !isEdit && advanceAmount !== "" && (!Number.isFinite(advanceNum) || advanceNum < 0);

  const canSave =
    (isEdit || Boolean(selectedGuestId)) &&
    Boolean(activePackage.id) &&
    hasValidRange &&
    !isPastCheckIn &&
    !checkingAvailability &&
    availability.available &&
    !capacityWarning &&
    !invalidAdvance &&
    adults > 0 &&
    !saving;

  async function handleSave() {
    if (!canSave) return;
    setSubmitError("");
    setSaving(true);

    try {
      const payload = {
        ...(isEdit ? {} : { guestId: Number(selectedGuestId) }),
        packageId: Number(activePackage.id),
        checkInDate: checkIn,
        checkOutDate: checkOut,
        adults: Number(adults),
        children: Number(childrenCount),
        source: bookingSource,
        notes: notes.trim() || undefined,
      };

      await onSaveReservation({
        mode: isEdit ? "edit" : "create",
        reservationId: isEdit ? editingReservation.id : null,
        payload,
        advancePayment: !isEdit && advanceNum > 0 ? { amount: advanceNum, method: advanceMethod } : null,
        // Extra metadata for Demo Mode local record creation
        guest: guests.find((g) => Number(g.id) === Number(selectedGuestId)) || null,
        pkg: activePackage,
        nights,
      });
    } catch (err) {
      setSubmitError(err.message || "Could not save reservation.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateQuickGuest(e) {
    e.preventDefault();
    setGuestError("");
    if (!newGuestName.trim() || !newGuestIdNumber.trim() || !newGuestAddress.trim()) {
      setGuestError("Full name, NIC/Passport number, and address are required.");
      return;
    }

    setGuestSaving(true);
    try {
      const created = await onAddNewGuest({
        fullName: newGuestName.trim(),
        idNumber: newGuestIdNumber.trim().toUpperCase(),
        address: newGuestAddress.trim(),
        phone: newGuestPhone.trim() || undefined,
        email: newGuestEmail.trim() || undefined,
      });
      setSelectedGuestId(created.id);
      setShowAddGuestModal(false);
      setNewGuestName("");
      setNewGuestIdNumber("");
      setNewGuestPhone("");
      setNewGuestEmail("");
      setNewGuestAddress("");
    } catch (err) {
      setGuestError(err.message || "Could not save guest.");
    } finally {
      setGuestSaving(false);
    }
  }

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[480px] flex-col border-l border-line bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <h2 className="text-xl font-extrabold text-ink">
              {isEdit ? `Edit ${editingReservation.reference}` : "New reservation"}
            </h2>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
              <BedDouble size={14} />
              <span>
                {isEdit ? "Update stay details · Availability re-checked" : "One private cabana · Staff booking"}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:bg-surface hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Form Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Guest selector */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="guest-select" className="text-sm font-semibold text-ink">
                Guest
              </label>
              {!isEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setGuestError("");
                    setShowAddGuestModal(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Plus size={14} /> Add new guest
                </button>
              )}
            </div>

            {isEdit ? (
              <div className="flex h-11 items-center justify-between rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink">
                <span className="truncate">
                  {editingReservation.guestName}
                  {editingReservation.guestPhone ? ` (${editingReservation.guestPhone})` : ""}
                </span>
                <Lock size={14} className="shrink-0 text-muted" />
              </div>
            ) : (
              <div className="relative">
                <select
                  id="guest-select"
                  value={selectedGuestId}
                  onChange={(e) => setSelectedGuestId(e.target.value)}
                  className="h-11 w-full appearance-none rounded-xl border border-line bg-white px-3.5 pr-9 text-sm font-medium text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
                >
                  {guests.length === 0 && (
                    <option value="">No guests yet — click &quot;Add new guest&quot;</option>
                  )}
                  {guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.fullName} {g.idNumber ? `· ${g.idNumber}` : g.phone ? `(${g.phone})` : ""}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
                  <svg className="size-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
            )}
          </div>

          {/* Check-in and Check-out */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="check-in-date" className="mb-1.5 block text-xs font-semibold text-ink">
                Check-in
              </label>
              <input
                id="check-in-date"
                type="date"
                min={!isEdit ? todayStr : undefined}
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <div>
              <label htmlFor="check-out-date" className="mb-1.5 block text-xs font-semibold text-ink">
                Check-out
              </label>
              <input
                id="check-out-date"
                type="date"
                min={checkIn ? addDays(checkIn, 1) : undefined}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
          </div>

          {/* Availability Status Banner */}
          {isPastCheckIn ? (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              <AlertTriangle size={16} className="shrink-0 text-red-600" />
              <span>Check-in date cannot be in the past.</span>
            </div>
          ) : !hasValidRange ? (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              <AlertTriangle size={16} className="shrink-0 text-red-600" />
              <span>Check-out date must be after check-in date.</span>
            </div>
          ) : checkingAvailability ? (
            <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-medium text-muted">
              <Loader2 size={15} className="shrink-0 animate-spin text-brand" />
              <span>Checking live availability...</span>
            </div>
          ) : availability.available ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              <span>Cabana is available for these dates</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              <AlertTriangle size={16} className="shrink-0 text-red-600" />
              <span>{availability.reason || "Cabana is not available for selected dates."}</span>
            </div>
          )}

          {matchingRemote?.error && (
            <p className="text-xs text-amber-700">
              Live check warning: {matchingRemote.error} (availability will still be enforced on save).
            </p>
          )}

          {/* Package Selection */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
              Package
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-surface p-1">
              {selectablePackages.map((pkg) => {
                const isSelected = Number(pkg.id) === Number(activePackage.id);
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setSelectedPackageId(Number(pkg.id));
                      if (adults > pkg.maxAdults) setAdults(Math.max(1, pkg.maxAdults));
                      if (childrenCount > pkg.maxChildren) setChildrenCount(Math.max(0, pkg.maxChildren));
                    }}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                      isSelected
                        ? "border border-brand/20 bg-white text-ink shadow-sm ring-1 ring-brand/10"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    <span
                      className={`grid size-4 place-items-center rounded-full border ${
                        isSelected ? "border-brand bg-brand text-white" : "border-muted/40"
                      }`}
                    >
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span>{pkg.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price per night */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">
              Price per night
            </label>
            <div className="relative">
              <input
                type="text"
                readOnly
                value={`LKR ${Number(activePackage.pricePerNight).toLocaleString()}`}
                className="h-11 w-full rounded-xl border border-line bg-surface px-4 pr-10 text-sm font-semibold text-ink outline-none"
              />
              <Lock size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
            </div>
            <p className="mt-1 text-xs text-muted">
              Automatically filled from the {activePackage.name} package.
            </p>
          </div>

          {/* Guest Count (Adults and Children) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Adults</span>
              <div className="flex h-11 items-center justify-between rounded-xl border border-line bg-white px-2">
                <button
                  type="button"
                  onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                  aria-label="Decrease adults"
                  className="grid size-7 place-items-center rounded-lg border border-line text-ink transition hover:bg-surface active:bg-line"
                >
                  <Minus size={14} />
                </button>
                <span className="text-sm font-bold text-ink">{adults}</span>
                <button
                  type="button"
                  onClick={() => setAdults((prev) => prev + 1)}
                  aria-label="Increase adults"
                  className="grid size-7 place-items-center rounded-lg border border-line text-ink transition hover:bg-surface active:bg-line"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Children</span>
              <div className="flex h-11 items-center justify-between rounded-xl border border-line bg-white px-2">
                <button
                  type="button"
                  onClick={() => setChildrenCount((prev) => Math.max(0, prev - 1))}
                  aria-label="Decrease children"
                  className="grid size-7 place-items-center rounded-lg border border-line text-ink transition hover:bg-surface active:bg-line"
                >
                  <Minus size={14} />
                </button>
                <span className="text-sm font-bold text-ink">{childrenCount}</span>
                <button
                  type="button"
                  onClick={() => setChildrenCount((prev) => prev + 1)}
                  aria-label="Increase children"
                  className="grid size-7 place-items-center rounded-lg border border-line text-ink transition hover:bg-surface active:bg-line"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Guest Capacity Warning Banner */}
          {capacityWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-700">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600" />
              <span className="font-semibold">{capacityWarning}</span>
            </div>
          )}

          {/* Booking Source */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-ink">Booking source</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "PHONE", label: "Phone" },
                { value: "WALK_IN", label: "Walk-in" },
              ].map((opt) => {
                const selected = bookingSource === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setBookingSource(opt.value)}
                    className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                      selected
                        ? "border-brand/30 bg-brand-soft/60 text-brand-dark"
                        : "border-line bg-white text-ink hover:bg-surface"
                    }`}
                  >
                    <span
                      className={`grid size-4 place-items-center rounded-full border ${
                        selected ? "border-brand bg-brand text-white" : "border-muted/40"
                      }`}
                    >
                      {selected && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Advance payment (create mode only — recorded via billing payments API) */}
          {!isEdit && (
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-3">
                <label htmlFor="advance-amount" className="mb-1.5 block text-xs font-semibold text-ink">
                  Advance payment (optional)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">
                    LKR
                  </span>
                  <input
                    id="advance-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={advanceAmount}
                    onChange={(e) => setAdvanceAmount(e.target.value)}
                    className="h-11 w-full rounded-xl border border-line bg-white pl-12 pr-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  />
                </div>
              </div>
              <div className="col-span-2">
                <label htmlFor="advance-method" className="mb-1.5 block text-xs font-semibold text-ink">
                  Method
                </label>
                <select
                  id="advance-method"
                  value={advanceMethod}
                  onChange={(e) => setAdvanceMethod(e.target.value)}
                  disabled={advanceNum <= 0}
                  className="h-11 w-full rounded-xl border border-line bg-white px-2.5 text-xs font-semibold text-ink outline-none focus:border-brand disabled:bg-surface disabled:text-muted"
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="BANK_TRANSFER">Bank transfer</option>
                </select>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="reservation-notes" className="mb-1.5 block text-xs font-semibold text-ink">
              Notes
            </label>
            <textarea
              id="reservation-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Arrival time or special requests..."
              className="w-full rounded-xl border border-line bg-white p-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-line bg-white p-5">
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Calculated total</span>
              <span className="font-semibold text-ink">{nights} nights</span>
            </div>
            <div className="mt-1 text-sm font-bold text-ink">
              LKR {Number(activePackage.pricePerNight).toLocaleString()} x {nights} nights ={" "}
              <span className="text-brand">LKR {totalAmount.toLocaleString()}</span>
            </div>
            {capacityWarning && (
              <p className="mt-1.5 text-xs font-semibold text-red-600">
                Resolve the guest capacity warning to save.
              </p>
            )}
            {!isPastCheckIn && hasValidRange && !checkingAvailability && !availability.available && (
              <p className="mt-1.5 text-xs font-semibold text-red-600">
                Resolve date conflict before saving.
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-11 flex-1 rounded-xl border border-line bg-white text-sm font-bold text-ink transition hover:bg-surface disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canSave}
              onClick={handleSave}
              className="flex h-11 flex-[2] items-center justify-center gap-2 rounded-xl bg-accent text-sm font-extrabold text-ink transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              {saving ? "Saving..." : isEdit ? "Save changes" : "Save reservation"}
            </button>
          </div>
        </div>
      </div>

      {/* Quick Add Guest Modal */}
      {showAddGuestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-lg font-bold text-ink">Add New Guest</h3>
              <button
                type="button"
                onClick={() => setShowAddGuestModal(false)}
                className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateQuickGuest} className="mt-4 space-y-3">
              {guestError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {guestError}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Full Name *</label>
                <input
                  required
                  minLength={2}
                  placeholder="e.g. Kasun Fernando"
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">NIC / Passport *</label>
                  <input
                    required
                    minLength={3}
                    placeholder="e.g. 199012345678"
                    value={newGuestIdNumber}
                    onChange={(e) => setNewGuestIdNumber(e.target.value)}
                    className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Phone</label>
                  <input
                    placeholder="+94 77 ..."
                    value={newGuestPhone}
                    onChange={(e) => setNewGuestPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Email</label>
                <input
                  type="email"
                  placeholder="guest@example.com"
                  value={newGuestEmail}
                  onChange={(e) => setNewGuestEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Address *</label>
                <input
                  required
                  minLength={3}
                  placeholder="City, Country"
                  value={newGuestAddress}
                  onChange={(e) => setNewGuestAddress(e.target.value)}
                  className="h-10 w-full rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                />
              </div>

              <div className="mt-4 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(false)}
                  disabled={guestSaving}
                  className="rounded-lg border border-line px-4 py-2 text-xs font-semibold hover:bg-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={guestSaving}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  {guestSaving && <Loader2 size={13} className="animate-spin" />}
                  {guestSaving ? "Saving..." : "Save & Select"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
