"use client";
import { useState } from "react";
import { ArrowRight, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/staff/ui/Button";
import { NEXT_STATUS_ACTION, canTransitionOrder } from "@/lib/order-queue-helpers";

/**
 * Action controls for transitioning an F&B order through the T26 lifecycle.
 * Prevents double-submits while a transition request is in flight and asks for
 * inline confirmation before cancelling an order.
 */
export function OrderStatusActions({ order, busy = false, onTransition }) {
  const [confirmCancel, setConfirmCancel] = useState(false);

  const nextAction = NEXT_STATUS_ACTION[order.status];
  const canCancel = canTransitionOrder(order.status, "CANCELLED");

  if (!nextAction && !canCancel) {
    return (
      <span className="text-xs font-medium text-muted">
        {order.status === "DELIVERED" ? "Completed" : "Closed"}
      </span>
    );
  }

  async function handleAction(targetStatus) {
    if (busy) return;
    setConfirmCancel(false);
    await onTransition(order.id, targetStatus);
  }

  if (confirmCancel) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-red-700">Cancel order #{order.id}?</span>
        <Button
          variant="danger"
          className="h-9 px-3 text-xs"
          disabled={busy}
          onClick={() => handleAction("CANCELLED")}
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : "Yes, cancel"}
        </Button>
        <Button
          variant="outline"
          className="h-9 px-3 text-xs"
          disabled={busy}
          onClick={() => setConfirmCancel(false)}
        >
          Keep
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {nextAction && (
        <Button
          variant="primary"
          className="h-10 px-4 text-sm"
          disabled={busy}
          onClick={() => handleAction(nextAction.status)}
        >
          {busy ? (
            <>
              <Loader2 size={15} className="animate-spin" /> Updating...
            </>
          ) : (
            <>
              {nextAction.label} <ArrowRight size={15} />
            </>
          )}
        </Button>
      )}
      {canCancel && (
        <Button
          variant="outline"
          className="h-10 border-red-200 px-3 text-sm text-red-700 hover:bg-red-50"
          disabled={busy}
          onClick={() => setConfirmCancel(true)}
          aria-label={`Cancel order ${order.id}`}
        >
          <XCircle size={15} /> Cancel
        </Button>
      )}
    </div>
  );
}
