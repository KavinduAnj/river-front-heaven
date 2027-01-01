"use client";
import { useEffect, useState } from "react";
import {
  Search,
  Calendar,
  ChevronDown,
  MoreHorizontal,
  Wrench,
  Info,
  CheckCircle,
  XCircle,
  Pencil,
  UserX,
} from "lucide-react";
import { Badge } from "@/components/staff/ui/Badge";
import { formatDate, getTodayDateStr } from "./data";

export function ListView({
  currentDate,
  reservations,
  maintenance,
  onSwitchToCalendar,
  onUpdateStatus,
  onEditReservation,
  onCancelReservation,
  onSelectReservation,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [activeMenuId, setActiveMenuId] = useState(null);

  const todayStr = getTodayDateStr();
  const activeMonthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`;
  const activeMonthLabel = currentDate.toLocaleString("default", { month: "short", year: "numeric" });

  useEffect(() => {
    if (activeMenuId == null) return;
    const close = () => setActiveMenuId(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [activeMenuId]);

  const query = searchTerm.trim().toLowerCase();

  const filteredReservations = reservations.filter((r) => {
    const matchSearch =
      !query ||
      r.reference.toLowerCase().includes(query) ||
      r.guestName.toLowerCase().includes(query) ||
      (r.guestPhone || "").toLowerCase().includes(query) ||
      (r.guestIdNumber || "").toLowerCase().includes(query);

    const matchStatus = statusFilter === "ALL" || r.status === statusFilter;
    const matchSource = sourceFilter === "ALL" || r.source === sourceFilter;

    let matchDate = true;
    if (dateFilter === "CURRENT_MONTH") {
      matchDate =
        r.checkInDate.startsWith(activeMonthKey) || r.checkOutDate.startsWith(activeMonthKey);
    } else if (dateFilter === "UPCOMING") {
      matchDate =
        (r.checkInDate >= todayStr || r.status === "CHECKED_IN") &&
        !["CANCELLED", "CHECKED_OUT", "NO_SHOW"].includes(r.status);
    }

    return matchSearch && matchStatus && matchSource && matchDate;
  });

  return (
    <div className="space-y-4">
      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search reference, guest, phone, or NIC"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-surface/50 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20"
          />
        </div>

        {/* Status Dropdown */}
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-11 appearance-none rounded-xl border border-line bg-white pl-4 pr-10 text-sm font-medium text-ink outline-none transition hover:bg-surface focus:border-brand"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked-in</option>
            <option value="CHECKED_OUT">Checked-out</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="NO_SHOW">No-show</option>
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
        </div>

        {/* Date Range Dropdown */}
        <div className="relative">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-11 appearance-none rounded-xl border border-line bg-white pl-9 pr-10 text-sm font-medium text-ink outline-none transition hover:bg-surface focus:border-brand"
          >
            <option value="ALL">All dates</option>
            <option value="CURRENT_MONTH">{activeMonthLabel}</option>
            <option value="UPCOMING">All upcoming</option>
          </select>
          <Calendar size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
        </div>

        {/* Booking Source Dropdown */}
        <div className="relative">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-11 appearance-none rounded-xl border border-line bg-white pl-4 pr-10 text-sm font-medium text-ink outline-none transition hover:bg-surface focus:border-brand"
          >
            <option value="ALL">All · Phone / Walk-in</option>
            <option value="PHONE">Phone</option>
            <option value="WALK_IN">Walk-in</option>
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
        </div>
      </div>

      {/* Reservations Table Card */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-surface text-xs font-bold text-muted">
                <th className="px-6 py-4">Reference</th>
                <th className="px-6 py-4">Guest</th>
                <th className="px-6 py-4">Package</th>
                <th className="px-6 py-4">Check-in</th>
                <th className="px-6 py-4">Check-out</th>
                <th className="px-6 py-4">Nights</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-muted">
                    No reservations match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredReservations.map((r) => {
                  const canEditOrCancel = ["PENDING", "CONFIRMED"].includes(r.status);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => onSelectReservation(r)}
                      className="cursor-pointer transition hover:bg-surface/50"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-ink">{r.reference}</td>

                      <td className="px-6 py-4">
                        <div className="font-semibold text-ink">{r.guestName}</div>
                        <div className="text-xs text-muted">
                          {r.source === "WALK_IN" ? "Walk-in" : "Phone"}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-ink">{r.packageName}</td>
                      <td className="px-6 py-4 text-ink">{formatDate(r.checkInDate)}</td>
                      <td className="px-6 py-4 text-ink">{formatDate(r.checkOutDate)}</td>
                      <td className="px-6 py-4 text-ink">{r.nights}</td>
                      <td className="px-6 py-4">
                        <Badge status={r.status} />
                      </td>

                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={() => setActiveMenuId(activeMenuId === r.id ? null : r.id)}
                            aria-label="Actions"
                            className="grid size-8 place-items-center rounded-lg border border-transparent text-muted hover:border-line hover:bg-surface hover:text-ink"
                          >
                            <MoreHorizontal size={18} />
                          </button>

                          {activeMenuId === r.id && (
                            <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-line bg-white py-1 shadow-lg ring-1 ring-black/5">
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectReservation(r);
                                  setActiveMenuId(null);
                                }}
                                className="flex w-full items-center px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
                              >
                                View details
                              </button>
                              {canEditOrCancel && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onEditReservation(r);
                                    setActiveMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
                                >
                                  <Pencil size={14} /> Edit reservation
                                </button>
                              )}
                              {r.status === "PENDING" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateStatus(r.id, "CONFIRMED").catch(() => {});
                                    setActiveMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-surface"
                                >
                                  <CheckCircle size={14} /> Confirm booking
                                </button>
                              )}
                              {canEditOrCancel && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateStatus(r.id, "CHECKED_IN");
                                    setActiveMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-1.5 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-surface"
                                >
                                  <CheckCircle size={14} /> Check in guest
                                </button>
                              )}
                              {r.status === "CONFIRMED" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateStatus(r.id, "NO_SHOW").catch(() => {});
                                    setActiveMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-1.5 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-surface"
                                >
                                  <UserX size={14} /> Mark no-show
                                </button>
                              )}
                              {canEditOrCancel && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onCancelReservation(r);
                                    setActiveMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-1.5 border-t border-line px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                                >
                                  <XCircle size={14} /> Cancel reservation
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-6 py-4 text-xs font-semibold text-muted">
          <span>
            Showing {filteredReservations.length} of {reservations.length} reservations
          </span>
        </div>
      </div>

      {/* Maintenance Blocks */}
      {maintenance.map((m) => (
        <div
          key={m.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface/70 px-6 py-4 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-white text-muted shadow-xs">
              <Wrench size={18} />
            </span>
            <div>
              <div className="text-sm font-bold text-ink">
                {m.reference} · {m.title}
              </div>
              <div className="text-xs text-muted">
                {formatDate(m.startDate)} – {formatDate(m.endDate)} · {m.nights}{" "}
                {m.nights === 1 ? "night" : "nights"} blocked
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToCalendar}
            className="text-xs font-bold text-brand hover:underline"
          >
            Shown in Calendar
          </button>
        </div>
      ))}

      <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-6 py-3.5 text-xs text-muted shadow-xs">
        <Info size={15} className="shrink-0 text-brand" />
        <span>
          One private cabana. Active stays and maintenance block availability; cancelled, checked-out, and no-show bookings do not.
        </span>
      </div>
    </div>
  );
}
