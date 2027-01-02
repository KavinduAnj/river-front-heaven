"use client";
import { useStaff } from "@/lib/staff-context";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar as CalendarIcon,
  List as ListIcon,
  Plus,
  CalendarDays,
  RefreshCw,
  X,
  Loader2,
} from "lucide-react";
import { api, getToken } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { Alert } from "@/components/staff/ui/Alert";
import {
  INITIAL_RESERVATIONS,
  INITIAL_GUESTS,
  PACKAGES,
  INITIAL_MAINTENANCE,
  normalizePackage,
  normalizeMaintenance,
  normalizeReservation,
  formatDate,
  getTodayDateStr,
  addDays,
} from "@/components/staff/reservations/data";
import { CalendarView } from "@/components/staff/reservations/CalendarView";
import { ListView } from "@/components/staff/reservations/ListView";
import { NewReservationDrawer } from "@/components/staff/reservations/NewReservationDrawer";
import { ReservationDetailModal } from "@/components/staff/reservations/ReservationDetailModal";

export default function ReservationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted">Loading reservations...</div>}>
      <ReservationsContent />
    </Suspense>
  );
}

function ReservationsContent() {
  const router = useRouter();
  const user = useStaff();
  const searchParams = useSearchParams();

  const token = typeof window !== "undefined" ? getToken() : null;
  const isDemoMode = token === "demo_staff_token";

  const viewParam = searchParams.get("view");
  const [view, setView] = useState(viewParam === "list" ? "list" : "calendar");

  const initialDrawer = searchParams.get("new") === "1" || searchParams.get("drawer") === "open";
  const [isDrawerOpen, setIsDrawerOpen] = useState(initialDrawer);
  const [drawerMode, setDrawerMode] = useState("create");
  const [editingReservation, setEditingReservation] = useState(null);

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [reservations, setReservations] = useState([]);
  const [guests, setGuests] = useState([]);
  const [packages, setPackages] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Draft dates for creating a reservation
  const [draftDates, setDraftDates] = useState(() => {
    const start = addDays(getTodayDateStr(), 1);
    return { checkIn: start, checkOut: addDays(start, 2) };
  });

  // Selected reservation for detail modal
  const [selectedReservation, setSelectedReservation] = useState(null);

  // Cancel confirmation modal state (collects required cancel reason)
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const showSuccess = useCallback((msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  }, []);

  const loadData = useCallback(async ({ isRefresh = false } = {}) => {
    const activeToken = getToken();
    if (!activeToken) {
      setLoading(false);
      return;
    }

    if (activeToken === "demo_staff_token") {
      setPackages(PACKAGES.map(normalizePackage));
      setGuests(INITIAL_GUESTS);
      setReservations(INITIAL_RESERVATIONS.map(normalizeReservation));
      setMaintenance(INITIAL_MAINTENANCE.map(normalizeMaintenance));
      setCurrentDate(new Date(2026, 9, 3));
      setDraftDates({ checkIn: "2026-10-23", checkOut: "2026-10-26" });
      setError("");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) setRefreshing(true);
    try {
      const [pkgRes, resRes, guestRes, blockRes] = await Promise.all([
        api("/packages"),
        api("/reservations"),
        api("/guests"),
        api("/blocked-periods"),
      ]);
      setPackages((pkgRes?.data || []).map(normalizePackage));
      setReservations((resRes?.data || []).map(normalizeReservation));
      setGuests(guestRes?.data || []);
      setMaintenance((blockRes?.data || []).map(normalizeMaintenance));
      setError("");
    } catch (err) {
      setError(err.message || "Failed to load reservations.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  // Listen for real-time reservation status updates.
useEffect(() => {
  if (!user || isDemoMode) return;

  const socket = getSocket();
  if (!socket) return;

  const handleReservationUpdate = () => {
    // Reload reservation data to keep the calendar and list synchronized.
    loadData({ isRefresh: true });
  };

  const subscribeToEvents = () => {
    socket.on("reservation:status-changed", handleReservationUpdate);
  };

  if (socket.connected) {
    subscribeToEvents();
  } else {
    socket.once("connect", subscribeToEvents);
  }

  return () => {
    socket.off("connect", subscribeToEvents);
    socket.off("reservation:status-changed", handleReservationUpdate);
  };
}, [user, isDemoMode, loadData]);

  // Handlers
  function handleNavigateMonth(direction) {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + direction, 1));
  }

  function handleToday() {
    setCurrentDate(new Date());
  }

  function openNewDrawer() {
    setDrawerMode("create");
    setEditingReservation(null);
    setIsDrawerOpen(true);
  }

  function openEditDrawer(reservation) {
    setSelectedReservation(null);
    setDrawerMode("edit");
    setEditingReservation(reservation);
    setDraftDates({ checkIn: reservation.checkInDate, checkOut: reservation.checkOutDate });
    setIsDrawerOpen(true);
  }

  function handleSelectCalendarDate(dateStr) {
    setDrawerMode("create");
    setEditingReservation(null);
    if (!draftDates.checkIn || (draftDates.checkIn && draftDates.checkOut)) {
      setDraftDates({ checkIn: dateStr, checkOut: "" });
    } else if (dateStr > draftDates.checkIn) {
      setDraftDates((prev) => ({ ...prev, checkOut: dateStr }));
      setIsDrawerOpen(true);
    } else {
      setDraftDates({ checkIn: dateStr, checkOut: "" });
    }
  }

  async function handleAddNewGuest(guestInput) {
    if (isDemoMode) {
      const created = { id: Date.now(), ...guestInput };
      setGuests((prev) => [...prev, created]);
      return created;
    }

    const created = await api("/guests", {
      method: "POST",
      body: guestInput,
    });
    setGuests((prev) => {
      const exists = prev.some((g) => g.id === created.id);
      return exists ? prev.map((g) => (g.id === created.id ? created : g)) : [created, ...prev];
    });
    return created;
  }

  async function handleSaveReservation({ mode, reservationId, payload, advancePayment, guest, pkg, nights }) {
    if (isDemoMode) {
      if (mode === "edit") {
        setReservations((prev) =>
          prev.map((r) =>
            r.id === reservationId
              ? normalizeReservation({
                  ...r,
                  packageId: pkg.id,
                  packageName: pkg.name,
                  checkInDate: payload.checkInDate,
                  checkOutDate: payload.checkOutDate,
                  nights,
                  adults: payload.adults,
                  children: payload.children,
                  nightlyRate: r.packageId !== pkg.id ? pkg.pricePerNight : r.nightlyRate,
                  source: payload.source,
                  notes: payload.notes || "",
                })
              : r
          )
        );
        showSuccess("Reservation updated (Demo Mode).");
      } else {
        const newRes = normalizeReservation({
          id: Date.now(),
          reference: `RFH-${String(Math.floor(Math.random() * 900) + 266).padStart(4, "0")}`,
          guestId: payload.guestId,
          guestName: guest?.fullName || "Guest",
          guestPhone: guest?.phone || "",
          guestEmail: guest?.email || "",
          guestIdNumber: guest?.idNumber || "",
          source: payload.source,
          packageId: pkg.id,
          packageName: pkg.name,
          checkInDate: payload.checkInDate,
          checkOutDate: payload.checkOutDate,
          nights,
          adults: payload.adults,
          children: payload.children,
          nightlyRate: pkg.pricePerNight,
          advancePayment: advancePayment?.amount || 0,
          status: "PENDING",
          notes: payload.notes || "",
        });
        setReservations((prev) => [newRes, ...prev]);
        showSuccess(`Reservation ${newRes.reference} created (Demo Mode).`);
      }
      setIsDrawerOpen(false);
      setEditingReservation(null);
      return;
    }

    if (mode === "edit") {
      const updated = await api(`/reservations/${reservationId}`, {
        method: "PUT",
        body: payload,
      });
      const normalized = normalizeReservation(updated);
      setReservations((prev) => prev.map((r) => (r.id === normalized.id ? normalized : r)));
      showSuccess(`Reservation ${normalized.reference} updated.`);
    } else {
      const created = await api("/reservations", {
        method: "POST",
        body: payload,
      });

      let advanceFailed = false;
      if (advancePayment && advancePayment.amount > 0) {
        try {
          await api(`/billing/reservations/${created.id}/payments`, {
            method: "POST",
            body: {
              amount: advancePayment.amount,
              method: advancePayment.method || "CASH",
              isAdvance: true,
              note: "Advance payment recorded at booking",
            },
          });
        } catch (err) {
          advanceFailed = err.message || "Advance payment could not be recorded.";
        }
      }

      const normalized = normalizeReservation({
        ...created,
        advancePayment: !advanceFailed && advancePayment?.amount ? advancePayment.amount : 0,
      });
      setReservations((prev) => [normalized, ...prev]);

      if (advanceFailed) {
        setError(`Reservation ${normalized.reference} created, but advance payment failed: ${advanceFailed}`);
      } else {
        showSuccess(`Reservation ${normalized.reference} created.`);
      }
    }

    setIsDrawerOpen(false);
    setEditingReservation(null);
  }

  function requestCancelReservation(reservation) {
    setSelectedReservation(null);
    setCancelTarget(reservation);
    setCancelReason("");
    setCancelError("");
  }

  async function confirmCancelReservation(e) {
    e.preventDefault();
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    if (!reason) {
      setCancelError("Please enter a reason for cancellation.");
      return;
    }

    setCancelling(true);
    setCancelError("");
    try {
      await handleUpdateStatus(cancelTarget.id, "CANCELLED", reason);
      setCancelTarget(null);
      setCancelReason("");
    } catch (err) {
      setCancelError(err.message || "Could not cancel reservation.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleUpdateStatus(id, newStatus, reason) {
    // Check-in requires guest registration and portal password setup on /staff/guests
    if (newStatus === "CHECKED_IN") {
      router.push(`/staff/guests?id=${id}`);
      return;
    }

    if (isDemoMode) {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: newStatus, ...(reason ? { cancelReason: reason } : {}) }
            : r
        )
      );
      showSuccess(`Reservation marked as ${newStatus.toLowerCase().replace("_", "-")} (Demo Mode).`);
      return;
    }

    try {
      const updated = await api(`/reservations/${id}/status`, {
        method: "PATCH",
        body: {
          status: newStatus,
          ...(reason ? { reason } : {}),
        },
      });
      const normalized = normalizeReservation(updated);
      setReservations((prev) => prev.map((r) => (r.id === normalized.id ? normalized : r)));
      showSuccess(
        `Reservation ${normalized.reference} marked as ${newStatus.toLowerCase().replace("_", "-")}.`
      );
    } catch (err) {
      setError(err.message || "Failed to update reservation status.");
      throw err;
    }
  }

  const activeMonthStr = currentDate.toLocaleString("default", { month: "long", year: "numeric" });
  const activeMonthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`;
  const reservationsInMonth = reservations.filter(
    (r) => r.checkInDate.startsWith(activeMonthKey) || r.checkOutDate.startsWith(activeMonthKey)
  );
  const maintenanceInMonth = maintenance.filter(
    (m) => m.startDate.startsWith(activeMonthKey) || m.endDate.startsWith(activeMonthKey)
  );
  const todayStr = getTodayDateStr();

  return (
    <div className="relative -m-8 flex min-h-[calc(100vh-5rem)]">
      {/* Main Content Area */}
      <div className="flex-1 p-8 transition-all">
        {/* Top Title & Subtitle */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Reservations
            </h1>
            <p className="mt-1 text-sm text-muted">
              One private cabana. Every stay, in one place.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isDemoMode && (
              <button
                type="button"
                onClick={() => loadData({ isRefresh: true })}
                disabled={refreshing || loading}
                className="flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface disabled:opacity-50"
                title="Refresh reservations"
              >
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                <span>Refresh</span>
              </button>
            )}
            <button
              type="button"
              onClick={openNewDrawer}
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:bg-accent-dark"
            >
              <Plus size={18} /> New reservation
            </button>
          </div>
        </div>

        {/* Alerts */}
        {(error || successMsg) && (
          <div className="mt-4 space-y-2">
            {error && (
              <Alert tone="error">
                <div className="flex w-full items-center justify-between gap-4">
                  <span>{error}</span>
                  <button type="button" onClick={() => setError("")} className="text-xs underline">
                    Dismiss
                  </button>
                </div>
              </Alert>
            )}
            {successMsg && <Alert tone="success">{successMsg}</Alert>}
          </div>
        )}

        {/* Metrics Summary & View Toggle Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          {/* Summary Badges */}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-bold text-ink">{activeMonthStr}</span>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">
              {reservationsInMonth.length} {reservationsInMonth.length === 1 ? "reservation" : "reservations"}
            </span>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">
              {maintenanceInMonth.length} {maintenanceInMonth.length === 1 ? "maintenance block" : "maintenance blocks"}
            </span>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
              <CalendarDays size={15} className="text-brand" />
              <span>Today · {formatDate(todayStr)}</span>
            </div>
          </div>

          {/* Calendar / List View Switcher Toggle */}
          <div className="flex items-center rounded-xl border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setView("calendar")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === "calendar"
                  ? "border border-brand/20 bg-white text-brand shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <CalendarIcon size={14} />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === "list"
                  ? "border border-brand/20 bg-white text-brand shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              <ListIcon size={14} />
              <span>List</span>
            </button>
          </div>
        </div>

        {/* Main View Display */}
        <div className="mt-6">
          {loading ? (
            <div className="grid min-h-[320px] place-items-center rounded-2xl border border-line bg-white text-sm text-muted">
              Loading reservations...
            </div>
          ) : view === "calendar" ? (
            <CalendarView
              currentDate={currentDate}
              onNavigateMonth={handleNavigateMonth}
              onToday={handleToday}
              reservations={reservations}
              maintenance={maintenance}
              draftDates={isDrawerOpen && drawerMode === "create" ? draftDates : null}
              onSelectDate={handleSelectCalendarDate}
              onSelectReservation={(res) => setSelectedReservation(res)}
            />
          ) : (
            <ListView
              currentDate={currentDate}
              reservations={reservations}
              maintenance={maintenance}
              onSwitchToCalendar={() => setView("calendar")}
              onUpdateStatus={handleUpdateStatus}
              onEditReservation={openEditDrawer}
              onCancelReservation={requestCancelReservation}
              onSelectReservation={(res) => setSelectedReservation(res)}
            />
          )}
        </div>
      </div>

      {/* Create / Edit Reservation Right Panel / Drawer */}
      <NewReservationDrawer
        key={
          isDrawerOpen
            ? drawerMode === "edit" && editingReservation
              ? `edit-${editingReservation.id}`
              : `create-${draftDates.checkIn}-${draftDates.checkOut}`
            : "closed"
        }
        open={isDrawerOpen}
        mode={drawerMode}
        editingReservation={editingReservation}
        isDemoMode={isDemoMode}
        onClose={() => {
          setIsDrawerOpen(false);
          setEditingReservation(null);
        }}
        packages={packages}
        guests={guests}
        reservations={reservations}
        maintenance={maintenance}
        initialDates={draftDates}
        onSaveReservation={handleSaveReservation}
        onAddNewGuest={handleAddNewGuest}
      />

      {/* Reservation Details Modal */}
      {selectedReservation && (
        <ReservationDetailModal
          reservation={selectedReservation}
          onClose={() => setSelectedReservation(null)}
          onEditReservation={openEditDrawer}
          onCancelReservation={requestCancelReservation}
          onUpdateStatus={(id, status) => {
            handleUpdateStatus(id, status).catch(() => {});
          }}
        />
      )}

      {/* Cancel Reservation Modal (collects required reason) */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-lg font-bold text-ink">Cancel {cancelTarget.reference}</h3>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
                className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={confirmCancelReservation} className="mt-4 space-y-4">
              <p className="text-sm text-muted">
                Cancel the reservation for{" "}
                <span className="font-semibold text-ink">{cancelTarget.guestName}</span> (
                {formatDate(cancelTarget.checkInDate)} – {formatDate(cancelTarget.checkOutDate)})?
                The cabana dates will become available again.
              </p>
              <div>
                <label htmlFor="cancel-reason" className="mb-1.5 block text-xs font-semibold text-ink">
                  Cancellation reason *
                </label>
                <textarea
                  id="cancel-reason"
                  rows={3}
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Guest changed travel plans"
                  className="w-full rounded-xl border border-line p-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                {cancelError && <p className="mt-1 text-xs font-semibold text-red-600">{cancelError}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  disabled={cancelling}
                  className="rounded-xl border border-line px-4 py-2 text-xs font-semibold hover:bg-surface"
                >
                  Keep booking
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {cancelling && <Loader2 size={13} className="animate-spin" />}
                  {cancelling ? "Cancelling..." : "Confirm cancellation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
