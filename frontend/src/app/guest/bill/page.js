"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CircleAlert,
  Compass,
  CreditCard,
  LogOut,
  Receipt,
  RefreshCw,
  UtensilsCrossed,
  Waves,
  Wine,
} from "lucide-react";
import { clearGuestToken, getGuestToken, guestApi } from "@/lib/api";
import { Badge } from "@/components/staff/ui/Badge";

function formatLkr(amount) {
  return `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAYMENT_STATUS_META = {
  PAID: { label: "Paid in full", tone: "green" },
  OVERPAID: { label: "Credit balance", tone: "teal" },
  PARTIALLY_PAID: { label: "Partially paid", tone: "amber" },
  UNPAID: { label: "Payment pending", tone: "red" },
};

export default function GuestRunningBillPage() {
  const router = useRouter();
  const [bill, setBill] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBill = useCallback(async ({ isRefresh = false } = {}) => {
    if (!getGuestToken()) {
      router.replace("/guest/login");
      return;
    }
    if (isRefresh) setRefreshing(true);
    try {
      const data = await guestApi("/guest/bill");
      setBill(data);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load your running bill.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBill();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadBill]);

  function handleSignOut() {
    clearGuestToken();
    router.replace("/guest/login");
  }

  const fin = bill?.financials;
  const res = bill?.reservation;
  const charges = bill?.charges;
  const payments = bill?.payments || [];
  const payMeta = PAYMENT_STATUS_META[fin?.paymentStatus] || { label: "Running bill", tone: "blue" };

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-brand text-white">
        <div className="mx-auto flex h-20 max-w-4xl items-center justify-between px-6">
          <Link href="/guest" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full border border-white/70">
              <Waves size={20} />
            </span>
            <span>
              <span className="block font-bold leading-tight">River Front Heaven</span>
              <span className="block text-xs text-white/75">Guest Portal</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/50 px-4 py-2 text-sm font-medium transition hover:bg-white/10"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        {/* Top Navigation & Title */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/guest"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
            >
              <ArrowLeft size={14} /> Back to my stay
            </Link>
            <h1 className="mt-1.5 flex items-center gap-2.5 text-2xl font-extrabold text-ink sm:text-3xl">
              <Receipt className="size-7 text-brand" />
              Running bill
            </h1>
            {res && (
              <p className="mt-1 text-xs text-muted">
                <span className="font-mono font-bold text-ink">{res.reference}</span>
                {res.cabana ? ` · ${res.cabana}` : ""}
                {res.package ? ` · ${res.package} package` : ""}
                {` · ${formatDate(res.checkInDate)} – ${formatDate(res.checkOutDate)}`}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => loadBill({ isRefresh: true })}
            disabled={refreshing || loading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted">
            Loading your running bill...
          </div>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            <div className="flex items-center gap-2.5">
              <CircleAlert size={20} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadBill({ isRefresh: true })}
              className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* Headline Totals */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="text-xs font-semibold text-muted">Total charges</div>
                <div className="mt-1.5 text-xl font-extrabold text-ink">{formatLkr(fin?.grandTotal)}</div>
                <div className="mt-1 text-xs text-muted">
                  {res?.nights || 0} {res?.nights === 1 ? "night" : "nights"} stay + extras
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="text-xs font-semibold text-muted">Payments received</div>
                <div className="mt-1.5 text-xl font-extrabold text-emerald-700">
                  {formatLkr(fin?.totalPaid)}
                </div>
                <div className="mt-1 text-xs text-muted">
                  {payments.length} {payments.length === 1 ? "payment" : "payments"} recorded
                </div>
              </div>

              <div className="rounded-2xl border border-brand/30 bg-brand p-5 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white/80">Balance due</span>
                  <Badge tone={payMeta.tone} className="px-2.5 py-0.5 text-[11px]">
                    {payMeta.label}
                  </Badge>
                </div>
                <div className="mt-1.5 text-2xl font-extrabold">{formatLkr(fin?.balanceDue)}</div>
                <div className="mt-1 text-xs text-white/75">
                  {res?.isFinalized && res?.invoiceNumber
                    ? `Invoice ${res.invoiceNumber}`
                    : "Updated live during your stay"}
                </div>
              </div>
            </div>

            {/* 1. Accommodation */}
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3.5">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Calendar size={16} className="text-amber-600" />
                  Accommodation
                </h2>
                <span className="text-sm font-bold text-ink">
                  {formatLkr(fin?.subtotalAccommodation)}
                </span>
              </div>
              <div className="p-5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-ink">{charges?.accommodation?.description}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {formatDate(charges?.accommodation?.checkInDate)} to{" "}
                      {formatDate(charges?.accommodation?.checkOutDate)}
                    </div>
                  </div>
                  <div className="font-bold text-ink">
                    {formatLkr(charges?.accommodation?.amount)}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Activities & Safaris */}
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3.5">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Compass size={16} className="text-sky-600" />
                  Activities &amp; safaris ({charges?.activities?.length || 0})
                </h2>
                <span className="text-sm font-bold text-ink">
                  {formatLkr(fin?.subtotalActivities)}
                </span>
              </div>
              <div className="p-5 text-sm">
                {!charges?.activities?.length ? (
                  <p className="text-xs text-muted">No activities booked yet.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {charges.activities.map((a) => (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                        <div>
                          <div className="font-semibold text-ink">{a.name}</div>
                          <div className="text-xs text-muted">
                            {a.participants} {a.participants === 1 ? "guest" : "guests"} @ {formatLkr(a.unitPrice)} ·{" "}
                            {formatDateTime(a.scheduledAt)}
                          </div>
                        </div>
                        <span className="font-bold text-ink">{formatLkr(a.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 3. Food & Beverage Orders */}
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3.5">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <UtensilsCrossed size={16} className="text-emerald-600" />
                  Food &amp; beverage orders ({charges?.foodBeverage?.length || 0})
                </h2>
                <span className="text-sm font-bold text-ink">
                  {formatLkr(fin?.subtotalFoodBeverage)}
                </span>
              </div>
              <div className="p-5 text-sm">
                {!charges?.foodBeverage?.length ? (
                  <p className="text-xs text-muted">No food &amp; beverage orders yet.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {charges.foodBeverage.map((o) => (
                      <div key={o.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-ink">Order #{o.sourceId}</span>
                              <Badge status={o.status} className="px-2 py-0.5 text-[11px]" />
                            </div>
                            <div className="mt-0.5 text-xs text-muted">{formatDateTime(o.placedAt)}</div>
                          </div>
                          <span className="font-bold text-ink">{formatLkr(o.amount)}</span>
                        </div>
                        <div className="mt-1.5 text-xs text-muted">
                          {o.itemsSummary}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 4. Bar Orders */}
            <section className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3.5">
                <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Wine size={16} className="text-purple-600" />
                  Bar orders ({charges?.bar?.length || 0})
                </h2>
                <span className="text-sm font-bold text-ink">{formatLkr(fin?.subtotalBar)}</span>
              </div>
              <div className="p-5 text-sm">
                {!charges?.bar?.length ? (
                  <p className="text-xs text-muted">No bar orders yet.</p>
                ) : (
                  <div className="divide-y divide-line">
                    {charges.bar.map((b) => (
                      <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                        <div>
                          <div className="font-semibold text-ink">
                            {b.name} × {b.quantity}
                          </div>
                          <div className="text-xs text-muted">
                            {formatLkr(b.unitPrice)} each · {formatDateTime(b.recordedAt)}
                          </div>
                        </div>
                        <span className="font-bold text-ink">{formatLkr(b.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 5. Adjustments & Payments */}
            <div className="grid gap-4 md:grid-cols-2">
              <section className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3.5">
                  <h2 className="text-sm font-bold text-ink">
                    Adjustments ({charges?.adjustments?.length || 0})
                  </h2>
                  <span className="text-sm font-bold text-ink">
                    {formatLkr(fin?.subtotalAdjustments)}
                  </span>
                </div>
                <div className="p-5 text-xs">
                  {!charges?.adjustments?.length ? (
                    <p className="text-muted">No adjustments or discounts applied.</p>
                  ) : (
                    <div className="divide-y divide-line">
                      {charges.adjustments.map((adj) => (
                        <div key={adj.id} className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0">
                          <div>
                            <div className="font-semibold text-ink">{adj.description}</div>
                            {adj.reason && <div className="text-muted">{adj.reason}</div>}
                          </div>
                          <span className={`font-bold ${adj.amount < 0 ? "text-emerald-700" : "text-ink"}`}>
                            {formatLkr(adj.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3.5">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
                    <CreditCard size={15} className="text-emerald-600" />
                    Payments ({payments.length})
                  </h2>
                  <span className="text-sm font-bold text-emerald-700">
                    {formatLkr(fin?.totalPaid)}
                  </span>
                </div>
                <div className="p-5 text-xs">
                  {!payments.length ? (
                    <p className="text-muted">No payments recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-line">
                      {payments.map((p) => (
                        <div key={p.id} className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0">
                          <div>
                            <div className="font-semibold text-ink">
                              {p.method.replace("_", " ")}
                              {p.isAdvance ? " (Advance)" : ""}
                            </div>
                            <div className="text-muted">
                              {formatDate(p.paidAt)}
                              {p.note ? ` · ${p.note}` : ""}
                            </div>
                          </div>
                          <span className="font-bold text-emerald-700">{formatLkr(p.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Summary Card */}
            <section className="rounded-2xl border border-line bg-white p-6">
              <h2 className="border-b border-line pb-2.5 text-sm font-extrabold text-ink">
                Summary
              </h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Subtotal (accommodation, activities, F&amp;B, bar &amp; adjustments)</span>
                  <span className="font-semibold text-ink">{formatLkr(fin?.grossCharges)}</span>
                </div>
                {fin?.serviceChargePercent > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>Service charge ({fin.serviceChargePercent}%)</span>
                    <span>{formatLkr(fin.serviceChargeAmount)}</span>
                  </div>
                )}
                {fin?.taxPercent > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>Tax ({fin.taxPercent}%)</span>
                    <span>{formatLkr(fin.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-line pt-2.5 font-bold text-ink">
                  <span>Total payable</span>
                  <span>{formatLkr(fin?.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Payments received</span>
                  <span className="font-semibold">- {formatLkr(fin?.totalPaid)}</span>
                </div>
                <div className="flex items-center justify-between border-t-2 border-ink pt-3 text-base font-extrabold text-ink">
                  <span>Outstanding balance</span>
                  <span className="text-xl text-brand">{formatLkr(fin?.balanceDue)}</span>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted">
                Questions about a charge? Please contact reception — your final invoice will be issued at check-out.
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
