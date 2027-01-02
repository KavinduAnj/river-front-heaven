"use client";

import { useEffect } from "react";
import { Waves, Printer, Download, X, Loader2 } from "lucide-react";

function formatLkr(amount) {
  return `LKR ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function methodLabel(method) {
  if (method === "BANK_TRANSFER") return "Bank transfer";
  if (method === "CARD") return "Card";
  return "Cash";
}

function GroupRow({ title }) {
  return (
    <tr className="bg-surface/70">
      <td colSpan={4} className="px-4 py-2 text-xs font-bold text-brand">
        {title}
      </td>
    </tr>
  );
}

export function PrintableInvoiceModal({
  open,
  bill,
  isDemoMode = false,
  downloadingPdf = false,
  onDownloadPdf,
  onClose,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !bill) return null;

  const reservation = bill.reservation;
  const charges = bill.charges || {};
  const payments = bill.payments || [];
  const fin = bill.financials || {};

  const accommodationRow = charges.accommodation;
  const activityRows = charges.activities || [];
  const barRows = charges.bar || [];
  const fnbLineItems = (charges.foodBeverage || []).flatMap((order) =>
    order.items?.length
      ? order.items.map((it, idx) => ({
          id: `${order.id}-${idx}`,
          name: it.name,
          placedAt: order.placedAt,
          customization: it.customization,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          amount: Number(it.unitPrice || 0) * Number(it.quantity || 1),
        }))
      : [
          {
            id: order.id,
            name: order.itemsSummary || `Order #${order.sourceId}`,
            placedAt: order.placedAt,
            customization: null,
            quantity: 1,
            unitPrice: order.amount,
            amount: order.amount,
          },
        ]
  );
  const adjustmentRows = charges.adjustments || [];

  const positiveAdjustments = adjustmentRows
    .filter((a) => Number(a.amount) > 0)
    .reduce((sum, a) => sum + Number(a.amount), 0);
  const discountsTotal = adjustmentRows
    .filter((a) => Number(a.amount) < 0)
    .reduce((sum, a) => sum + Math.abs(Number(a.amount)), 0);

  const subtotalBeforeDiscounts =
    Number(fin.subtotalAccommodation || 0) +
    Number(fin.subtotalActivities || 0) +
    Number(fin.subtotalFoodBeverage || 0) +
    Number(fin.subtotalBar || 0) +
    positiveAdjustments;

  const taxesAndService =
    Number(fin.serviceChargeAmount || 0) + Number(fin.taxAmount || 0);

  const isFinalized = Boolean(reservation?.isFinalized);
  const invoiceNumber = reservation?.invoice?.invoiceNumber || `${reservation?.reference || "RFH"}-PREVIEW`;
  const issuedDate = formatDate(reservation?.invoice?.issuedAt || new Date().toISOString());

  const partyText = reservation?.adults
    ? `${reservation.adults} ${reservation.adults === 1 ? "adult" : "adults"}${
        reservation.children
          ? `, ${reservation.children} ${reservation.children === 1 ? "child" : "children"}`
          : ""
      }`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-ink/50 p-4 sm:p-8 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="mx-auto max-w-[780px] space-y-4 print:max-w-none print:space-y-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Caption (matches mockup subtle heading) */}
        <div className="text-xl font-bold text-white/90 print:hidden">
          River Front Heaven · Printable invoice preview
        </div>

        {/* Preview Toolbar Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-3.5 shadow-sm print:hidden">
          <div>
            <div className="text-sm font-extrabold text-ink">Printable invoice preview</div>
            <div className="text-xs text-muted">
              {reservation?.reference} · Guest copy · {isFinalized ? "Issued invoice" : "Pro-forma preview"}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isDemoMode && onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-50"
              >
                {downloadingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} className="text-brand" />}
                Download PDF
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print invoice"
              title="Print invoice"
              className="grid size-9 cursor-pointer place-items-center rounded-lg border border-brand/30 bg-white text-brand transition hover:bg-brand-soft"
            >
              <Printer size={18} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="grid size-9 cursor-pointer place-items-center rounded-lg border border-line bg-white text-muted transition hover:bg-surface hover:text-ink"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* White Printable Invoice Sheet */}
        <article
          id="rfh-printable-invoice"
          className="rounded-2xl border border-line bg-white p-8 text-ink shadow-xl sm:p-10 print:rounded-none print:border-0 print:p-6 print:shadow-none"
        >
          {/* Invoice Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand pb-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-brand text-brand">
                <Waves size={22} />
              </span>
              <div>
                <div className="text-xl font-extrabold leading-tight text-brand">
                  River Front Heaven
                </div>
                <div className="text-xs text-muted">Hotel &amp; safari resort · Sri Lanka</div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-2xl font-extrabold tracking-wide text-ink">INVOICE</div>
              <div className="mt-1 text-xs text-muted">
                Invoice · <span className="font-mono font-semibold text-ink">{invoiceNumber}</span>
              </div>
              <div className="text-xs text-muted">Issued · {issuedDate}</div>
            </div>
          </div>

          {/* Bill To / Stay Dates */}
          <div className="mt-6 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <div className="font-semibold text-muted">Bill to</div>
              <div className="mt-1 text-base font-extrabold text-ink">
                {reservation?.guest?.fullName || "Guest"}
              </div>
              <div className="mt-0.5 text-muted">
                Reservation · <span className="font-mono font-semibold text-ink">{reservation?.reference}</span>
              </div>
              <div className="text-muted">
                {reservation?.package?.name ? `${reservation.package.name} package` : "Stay package"}
                {partyText ? ` · ${partyText}` : ""}
              </div>
            </div>

            <div className="sm:pl-8">
              <div className="font-semibold text-muted">Stay dates</div>
              <div className="mt-1 text-muted">
                Check-in · <span className="font-semibold text-ink">{formatDate(reservation?.checkInDate)}</span>
              </div>
              <div className="mt-0.5 text-muted">
                Check-out · <span className="font-semibold text-ink">{formatDate(reservation?.checkOutDate)}</span>
              </div>
              <div className="mt-0.5 font-bold text-ink">
                {reservation?.nights || 0} {reservation?.nights === 1 ? "night" : "nights"} ·{" "}
                {reservation?.cabana?.name || "One private cabana"}
              </div>
            </div>
          </div>

          {/* Itemized Charges */}
          <div className="mt-8">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-base font-extrabold text-ink">Itemized charges</h3>
              <span className="text-xs text-muted">All amounts in LKR</span>
            </div>

            <div className="overflow-hidden rounded-xl border border-line">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line bg-surface/40 text-muted">
                    <th className="px-4 py-2.5 font-semibold">Description</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Unit price</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {/* Accommodation */}
                  <GroupRow title="Accommodation" />
                  {accommodationRow && (
                    <tr>
                      <td className="px-4 py-3">
                        <div className="font-bold text-ink">
                          {reservation?.package?.name || "Stay"} package × {accommodationRow.nights}{" "}
                          {accommodationRow.nights === 1 ? "night" : "nights"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted">
                          {formatLkr(accommodationRow.nightlyRate)} each ·{" "}
                          {reservation?.cabana?.name || "One private cabana"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-muted">
                        {accommodationRow.nights} {accommodationRow.nights === 1 ? "night" : "nights"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-muted">
                        {formatLkr(accommodationRow.nightlyRate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-ink">
                        {formatLkr(accommodationRow.amount)}
                      </td>
                    </tr>
                  )}

                  {/* Activities and safaris */}
                  {activityRows.length > 0 && (
                    <>
                      <GroupRow title="Activities and safaris" />
                      {activityRows.map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-ink">{a.name}</div>
                            <div className="text-[11px] text-muted">
                              {formatDate(a.scheduledAt)} · {a.participants}{" "}
                              {a.participants === 1 ? "guest" : "guests"}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted">{a.participants}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-muted">
                            {formatLkr(a.unitPrice)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold text-ink">
                            {formatLkr(a.amount)}
                          </td>
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Bar */}
                  {barRows.length > 0 && (
                    <>
                      <GroupRow title="Bar" />
                      {barRows.map((b) => (
                        <tr key={b.id}>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-ink">{b.name}</div>
                            <div className="text-[11px] text-muted">{formatDate(b.recordedAt)}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted">{b.quantity}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-muted">
                            {formatLkr(b.unitPrice)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold text-ink">
                            {formatLkr(b.amount)}
                          </td>
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Food and beverage */}
                  {fnbLineItems.length > 0 && (
                    <>
                      <GroupRow title="Food and beverage" />
                      {fnbLineItems.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-ink">{item.name}</div>
                            <div className="text-[11px] text-muted">
                              {formatDate(item.placedAt)}
                              {item.customization ? ` · ${item.customization}` : " · Single serving"}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted">{item.quantity}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-muted">
                            {formatLkr(item.unitPrice)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold text-ink">
                            {formatLkr(item.amount)}
                          </td>
                        </tr>
                      ))}
                    </>
                  )}

                  {/* Adjustments */}
                  {adjustmentRows.length > 0 && (
                    <>
                      <GroupRow title="Adjustments" />
                      {adjustmentRows.map((adj) => (
                        <tr key={adj.id}>
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-ink">{adj.description}</div>
                            <div className="text-[11px] text-muted">
                              {formatDate(adj.createdAt)} · {adj.reason || "Signed correction · included in subtotal"}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted">—</td>
                          <td className="px-3 py-2.5 text-right text-muted">—</td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold text-ink">
                            {Number(adj.amount) < 0 ? "− " : "+ "}
                            {formatLkr(Math.abs(Number(adj.amount)))}
                          </td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recorded Payments + Bill Summary */}
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-12">
            {/* Left: Recorded Payments */}
            <div className="sm:col-span-6">
              <h3 className="text-base font-extrabold text-ink">Recorded payments</h3>
              {payments.length === 0 ? (
                <p className="mt-3 text-xs text-muted">No payments recorded yet.</p>
              ) : (
                <div className="mt-3 space-y-3 text-xs">
                  {payments.map((p) => (
                    <div key={p.id}>
                      <div className="font-bold text-ink">
                        {methodLabel(p.method)} · {formatDate(p.paidAt)}
                      </div>
                      <div className="text-ink">{formatLkr(p.amount)}</div>
                      <div className="text-[11px] text-muted">
                        {p.note || (p.isAdvance ? "Advance deposit" : "Reception receipt")}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 space-y-2 text-[11px] leading-relaxed text-muted">
                <p>Signed adjustments are included in subtotal. Discounts are deducted once, in the summary.</p>
                <p>Paid reflects reception payments recorded for this reservation.</p>
              </div>
            </div>

            {/* Right: Bill Summary */}
            <div className="sm:col-span-6">
              <h3 className="text-base font-extrabold text-ink">Bill summary</h3>

              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-semibold text-ink">{formatLkr(subtotalBeforeDiscounts)}</span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-muted">Taxes / service charge</div>
                    <div className="text-[10px] text-muted">(if applicable)</div>
                  </div>
                  <span className="font-semibold text-ink">{formatLkr(taxesAndService)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Discounts</span>
                  <span className="font-semibold text-ink">
                    {discountsTotal > 0 ? `− ${formatLkr(discountsTotal)}` : formatLkr(0)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
                  <span className="text-sm font-bold text-ink">Total</span>
                  <span className="text-sm font-extrabold text-brand">{formatLkr(fin.grandTotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Paid</span>
                  <span className="font-semibold text-ink">{formatLkr(fin.totalPaid)}</span>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-brand-soft/60 p-4">
                <div className="text-xs font-semibold text-muted">Outstanding</div>
                <div className="mt-1 text-2xl font-extrabold text-brand">
                  {formatLkr(fin.balanceDue)}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 border-t border-line pt-5">
            <div className="text-xs font-bold text-brand">
              Thank you for staying at River Front Heaven.
            </div>
            <div className="mt-0.5 text-[11px] text-muted">
              {isFinalized
                ? `Official invoice ${invoiceNumber} issued at check-out.`
                : "Preview only — this is a pro-forma summary, not an issued invoice until check-out."}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
