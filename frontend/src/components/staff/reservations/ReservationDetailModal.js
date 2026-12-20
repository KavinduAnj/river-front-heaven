"use client";
import Link from "next/link";
import {
  X,
  Calendar,
  User,
  Phone,
  CheckCircle,
  XCircle,
  BedDouble,
  FileText,
  Pencil,
  UserX,
  AlertCircle,
  Receipt,
} from "lucide-react";
import { Badge } from "@/components/staff/ui/Badge";
import { formatDate } from "./data";

export function ReservationDetailModal({
  reservation,
  onClose,
  onEditReservation,
  onCancelReservation,
  onUpdateStatus,
}) {
  if (!reservation) return null;

  const canEditOrCancel = ["PENDING", "CONFIRMED"].includes(reservation.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-lg font-bold text-ink">{reservation.reference}</span>
            <Badge status={reservation.status} />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg border border-line text-muted hover:bg-surface hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 px-6 py-5 text-sm">
          {/* Guest Info */}
          <div className="rounded-xl border border-line bg-surface/50 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
              <User size={14} /> Guest Details
            </div>
            <div className="mt-2 text-base font-bold text-ink">{reservation.guestName}</div>
            {(reservation.guestIdNumber || reservation.guestPhone || reservation.guestEmail) && (
              <div className="mt-1 space-y-0.5 text-xs text-muted">
                {reservation.guestIdNumber && <div>ID: {reservation.guestIdNumber}</div>}
                {reservation.guestPhone && <div>Phone: {reservation.guestPhone}</div>}
                {reservation.guestEmail && <div>Email: {reservation.guestEmail}</div>}
              </div>
            )}
            <div className="mt-1.5 flex items-center gap-2 text-xs text-muted">
              <Phone size={13} />
              <span>Booked via {reservation.source === "WALK_IN" ? "Walk-in" : "Phone call"}</span>
            </div>
          </div>

          {/* Stay Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <Calendar size={13} /> Check-in
              </div>
              <div className="mt-1 font-bold text-ink">{formatDate(reservation.checkInDate)}</div>
            </div>
            <div className="rounded-xl border border-line p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <Calendar size={13} /> Check-out
              </div>
              <div className="mt-1 font-bold text-ink">{formatDate(reservation.checkOutDate)}</div>
            </div>
          </div>

          {/* Package and Guests */}
          <div className="rounded-xl border border-line p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BedDouble size={16} className="text-brand" />
                <span className="font-bold text-ink">{reservation.packageName} Package</span>
              </div>
              <span className="text-xs font-semibold text-muted">
                {reservation.nights} {reservation.nights === 1 ? "night" : "nights"}
              </span>
            </div>
            <div className="mt-2 text-xs text-muted">
              Capacity: {reservation.adults} {reservation.adults === 1 ? "Adult" : "Adults"}
              {reservation.children
                ? ` · ${reservation.children} ${reservation.children === 1 ? "Child" : "Children"}`
                : ""}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 font-semibold text-ink">
              <span>Total Stay Cost</span>
              <span className="text-base text-brand">
                LKR {(Number(reservation.nightlyRate) * reservation.nights).toLocaleString()}
              </span>
            </div>
            {reservation.advancePayment > 0 && (
              <div className="mt-1 flex items-center justify-between text-xs text-muted">
                <span>Advance Paid</span>
                <span className="font-semibold text-emerald-700">
                  LKR {Number(reservation.advancePayment).toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {/* Cancellation reason */}
          {reservation.status === "CANCELLED" && reservation.cancelReason && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <div className="flex items-center gap-1 font-semibold">
                <AlertCircle size={13} /> Cancellation reason
              </div>
              <p className="mt-1">{reservation.cancelReason}</p>
            </div>
          )}

          {/* Notes */}
          {reservation.notes && (
            <div className="rounded-xl border border-line bg-surface/30 p-3 text-xs">
              <div className="flex items-center gap-1 font-semibold text-muted">
                <FileText size={13} /> Notes
              </div>
              <p className="mt-1 text-ink">{reservation.notes}</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface/50 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {canEditOrCancel && (
              <button
                type="button"
                onClick={() => onEditReservation(reservation)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold text-ink transition hover:bg-surface"
              >
                <Pencil size={13} /> Edit
              </button>
            )}
            {reservation.status === "PENDING" && (
              <button
                type="button"
                onClick={() => {
                  onUpdateStatus(reservation.id, "CONFIRMED");
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                <CheckCircle size={14} /> Confirm
              </button>
            )}
            {canEditOrCancel && (
              <button
                type="button"
                onClick={() => {
                  onUpdateStatus(reservation.id, "CHECKED_IN");
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                <CheckCircle size={14} /> Check in
              </button>
            )}
            {reservation.status === "CONFIRMED" && (
              <button
                type="button"
                onClick={() => {
                  onUpdateStatus(reservation.id, "NO_SHOW");
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-50"
              >
                <UserX size={14} /> No-show
              </button>
            )}
            {canEditOrCancel && (
              <button
                type="button"
                onClick={() => onCancelReservation(reservation)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50"
              >
                <XCircle size={14} /> Cancel
              </button>
            )}
            {reservation.status === "CHECKED_IN" && (
              <Link
                href="/staff/billing"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-dark"
              >
                <Receipt size={14} /> Open billing
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
