"use client";
import { Clock, MapPin, MessageSquareText, UserRound } from "lucide-react";
import { Card } from "@/components/staff/ui/Card";
import { Badge } from "@/components/staff/ui/Badge";
import { OrderStatusActions } from "./OrderStatusActions";
import {
  formatDateTime,
  formatElapsed,
  formatLkr,
  getOrderStayInfo,
} from "@/lib/order-queue-helpers";

/**
 * Displays a single incoming F&B order with full metadata and status actions.
 */
export function OrderCard({ order, stays = [], updating = false, onTransition }) {
  const { reference, guestName, cabanaName } = getOrderStayInfo(order, stays);
  const elapsed = formatElapsed(order.createdAt);

  const borderAccent =
    order.status === "PLACED"
      ? "border-l-4 border-l-amber-400"
      : order.status === "PREPARING"
        ? "border-l-4 border-l-sky-500"
        : order.status === "READY"
          ? "border-l-4 border-l-teal-500"
          : "";

  return (
    <Card className={`flex flex-col justify-between gap-4 p-5 ${borderAccent}`}>
      <div className="space-y-3">
        {/* Header: ID, status, source */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-ink">Order #{order.id}</span>
              <span className="rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
                {order.placedByGuest === false ? "Staff order" : "Guest portal"}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-brand">
                {reference}
              </span>
              <span className="inline-flex items-center gap-1">
                <UserRound size={13} /> {guestName}
              </span>
              {cabanaName && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} /> {cabanaName}
                </span>
              )}
            </div>
          </div>
          <Badge status={order.status} />
        </div>

        {/* Timestamps */}
        <div className="flex items-center gap-2 text-xs text-muted">
          <Clock size={13} />
          <span>{formatDateTime(order.createdAt)}</span>
          {elapsed && <span className="font-semibold text-ink">({elapsed})</span>}
        </div>

        {/* Items list */}
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface/60">
          {(order.items || []).map((item, idx) => (
            <li
              key={item.id ?? `${order.id}-${item.menuItemId}-${idx}`}
              className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-sm"
            >
              <div className="min-w-0">
                <div className="font-semibold text-ink">
                  <span className="mr-1.5 inline-flex min-w-6 justify-center rounded-md bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand-dark">
                    {item.quantity}×
                  </span>
                  {item.menuItem?.name || `Menu item #${item.menuItemId}`}
                </div>
                {item.customization && (
                  <p className="mt-0.5 text-xs text-muted">{item.customization}</p>
                )}
              </div>
              {item.unitPriceAtOrder !== undefined && (
                <span className="shrink-0 text-xs font-medium text-muted">
                  {formatLkr(Number(item.unitPriceAtOrder) * Number(item.quantity))}
                </span>
              )}
            </li>
          ))}
        </ul>

        {/* Special notes */}
        {order.specialNotes && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <MessageSquareText size={14} className="mt-0.5 shrink-0" />
            <span>{order.specialNotes}</span>
          </div>
        )}
      </div>

      {/* Footer: Total + lifecycle controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div>
          <div className="text-xs text-muted">Order total</div>
          <div className="text-base font-extrabold text-ink">{formatLkr(order.totalCost)}</div>
        </div>
        <OrderStatusActions order={order} busy={updating} onTransition={onTransition} />
      </div>
    </Card>
  );
}
