"use client";

import { useState, useEffect, useTransition } from "react";
import {
  BedDouble,
  Binoculars,
  Wine,
  UtensilsCrossed,
  SlidersHorizontal,
  FileText,
  LogOut,
  Check,
  Info,
  ShieldCheck,
  Search,
  Plus,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Download,
} from "lucide-react";
import { api, getToken } from "@/lib/api";
import { Button } from "@/components/staff/ui/Button";
import { Badge } from "@/components/staff/ui/Badge";
import { Drawer } from "@/components/staff/ui/Drawer";
import { Alert } from "@/components/staff/ui/Alert";
import { PrintableInvoiceModal } from "@/components/staff/billing/PrintableInvoiceModal";

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
];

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

function getTodayInputValue() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function methodLabel(method) {
  if (method === "BANK_TRANSFER") return "Bank transfer";
  if (method === "CARD") return "Card";
  return "Cash";
}

const DEMO_STAYS = [
  {
    reservationId: 1,
    reference: "RFH-0261",
    status: "CHECKED_IN",
    guest: { fullName: "Nimal Fernando", idNumber: "199145607890", phone: "+94 71 987 6543" },
    cabana: "One private cabana",
    checkInDate: "2026-10-08",
    checkOutDate: "2026-10-10",
    nights: 2,
    grandTotal: 49100,
    totalPaid: 25000,
    balanceDue: 24100,
    paymentStatus: "PARTIALLY_PAID",
    isFinalized: false,
  },
];

const DEMO_BILL = {
  reservation: {
    id: 1,
    reference: "RFH-0261",
    status: "CHECKED_IN",
    checkInDate: "2026-10-08",
    checkOutDate: "2026-10-10",
    nights: 2,
    adults: 2,
    children: 0,
    cabana: { id: 1, name: "One private cabana" },
    package: { id: 1, name: "Couple" },
    guest: { fullName: "Nimal Fernando", idNumber: "199145607890", phone: "+94 71 987 6543" },
    isFinalized: false,
    invoice: null,
  },
  charges: {
    accommodation: {
      id: "acc-1",
      nights: 2,
      nightlyRate: 15000,
      checkInDate: "2026-10-08",
      checkOutDate: "2026-10-10",
      amount: 30000,
    },
    activities: [
      { id: "act-1", name: "Sunrise river safari", scheduledAt: "2026-10-09T06:30:00Z", participants: 2, unitPrice: 5000, amount: 10000 },
      { id: "act-2", name: "Guided nature walk", scheduledAt: "2026-10-09T16:00:00Z", participants: 2, unitPrice: 2000, amount: 4000 },
    ],
    bar: [
      { id: "bar-1", name: "Lion Lager", recordedAt: "2026-10-08T19:00:00Z", quantity: 2, unitPrice: 900, amount: 1800 },
      { id: "bar-2", name: "Ceylon arrack", recordedAt: "2026-10-09T20:00:00Z", quantity: 1, unitPrice: 1100, amount: 1100 },
    ],
    foodBeverage: [
      {
        id: "fnb-1",
        sourceId: 1,
        placedAt: "2026-10-08T13:00:00Z",
        items: [
          { name: "Chicken rice & curry", quantity: 1, unitPrice: 1800, customization: "Single serving" },
          { name: "Vegetable kottu", quantity: 1, unitPrice: 1400, customization: "Single serving" },
        ],
        amount: 3200,
      },
    ],
    adjustments: [
      { id: "adj-1", description: "Welcome discount", reason: "Signed correction · included in subtotal", createdAt: "2026-10-08T14:00:00Z", amount: -1000 },
    ],
  },
  payments: [
    { id: "pay-1", paidAt: "2026-10-05T10:00:00Z", method: "BANK_TRANSFER", isAdvance: true, note: "Deposit · bank reference", recordedBy: "Front desk", amount: 15000 },
    { id: "pay-2", paidAt: "2026-10-08T15:00:00Z", method: "CASH", isAdvance: false, note: "Reception receipt", recordedBy: "Front desk", amount: 10000 },
  ],
  financials: {
    subtotalAccommodation: 30000,
    subtotalActivities: 14000,
    subtotalBar: 2900,
    subtotalFoodBeverage: 3200,
    subtotalAdjustments: -1000,
    grossCharges: 49100,
    serviceChargePercent: 0,
    serviceChargeAmount: 0,
    taxPercent: 0,
    taxAmount: 0,
    grandTotal: 49100,
    totalPaid: 25000,
    balanceDue: 24100,
    paymentStatus: "PARTIALLY_PAID",
  },
};

function GroupHeader({ icon: Icon, title }) {
  return (
    <tr className="bg-surface/40">
      <td colSpan={4} className="px-6 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-brand">
          <Icon size={15} />
          <span>{title}</span>
        </div>
      </td>
    </tr>
  );
}

export default function BillingPage() {
  const [stays, setStays] = useState([]);
  const [loadingStays, setLoadingStays] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [selectedResId, setSelectedResId] = useState(null);
  const [activeBill, setActiveBill] = useState(null);
  const [loadingBill, setLoadingBill] = useState(false);

  // Drawers & Modals
  const [chargeDrawerOpen, setChargeDrawerOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [invoicePreviewOpen, setInvoicePreviewOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [customInvoiceNumber, setCustomInvoiceNumber] = useState("");

  // Charge posting form state
  const [chargeType, setChargeType] = useState("BAR");
  const [barItems, setBarItems] = useState([]);
  const [selectedBarItem, setSelectedBarItem] = useState("");
  const [barQuantity, setBarQuantity] = useState(1);

  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState("");
  const [activityParticipants, setActivityParticipants] = useState(2);
  const [activityScheduledAt, setActivityScheduledAt] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });

  const [adjustmentDesc, setAdjustmentDesc] = useState("");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");

  // Inline Record Payment form state (matches mockup right column)
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [payDate, setPayDate] = useState(() => getTodayInputValue());

  const [isPending, startTransition] = useTransition();

  const flashSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  const refreshStays = () =>
    api("/billing/active-stays")
      .then((res) => setStays(res.data || []))
      .catch(() => {});

  const refreshBill = (resId) => {
    if (!resId) return Promise.resolve();
    return api(`/billing/reservations/${resId}/bill`)
      .then((bill) => {
        setActiveBill(bill);
        setError("");
      })
      .catch((err) => {
        setError(err.message || "Failed to load bill for this reservation.");
      });
  };

  // Load active stays, bar items, and activities on mount
  useEffect(() => {
    let isMounted = true;
    const isDemo = getToken() === "demo_staff_token";

    if (isDemo) {
      queueMicrotask(() => {
        if (!isMounted) return;
        setStays(DEMO_STAYS);
        setSelectedResId(DEMO_STAYS[0].reservationId);
        setActiveBill(DEMO_BILL);
        setBarItems([
          { id: 1, name: "Lion Lager", unitPrice: 900 },
          { id: 2, name: "Ceylon arrack", unitPrice: 1100 },
        ]);
        setSelectedBarItem(1);
        setActivities([
          { id: 1, name: "Sunrise river safari", unitPrice: 5000 },
          { id: 2, name: "Guided nature walk", unitPrice: 2000 },
        ]);
        setSelectedActivity(1);
        setLoadingStays(false);
        setLoadingBill(false);
      });
      return () => {
        isMounted = false;
      };
    }

    api("/billing/active-stays")
      .then((res) => {
        if (!isMounted) return;
        const data = res.data || [];
        setStays(data);
        if (data.length > 0) {
          setSelectedResId(data[0].reservationId);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setStays([]);
        setSelectedResId(null);
        setError(err.message || "Unable to load active stays from the server.");
      })
      .finally(() => {
        if (isMounted) setLoadingStays(false);
      });

    api("/activities")
      .then((res) => {
        if (isMounted && res.data?.length > 0) {
          setActivities(res.data);
          setSelectedActivity(res.data[0].id);
        }
      })
      .catch(() => {});

    api("/bar-items?active=true")
      .then((res) => {
        if (isMounted && res.data?.length > 0) {
          setBarItems(res.data);
          setSelectedBarItem(res.data[0].id);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch bill whenever selected reservation changes
  useEffect(() => {
    if (!selectedResId) return;
    if (getToken() === "demo_staff_token") return;
    let isMounted = true;
    api(`/billing/reservations/${selectedResId}/bill`)
      .then((bill) => {
        if (!isMounted) return;
        setActiveBill(bill);
        setError("");
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || "Failed to load bill for this reservation.");
      })
      .finally(() => {
        if (isMounted) setLoadingBill(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedResId]);

  async function handleSyncBill() {
    if (!selectedResId) return;
    startTransition(async () => {
      if (getToken() === "demo_staff_token") {
        flashSuccess("Bill verified (Demo Mode) — 0 duplicates found.");
        return;
      }

      try {
        setError("");
        const res = await api(`/billing/reservations/${selectedResId}/sync`, { method: "POST" });
        setActiveBill(res.bill);
        flashSuccess("Bill synchronized — all charges verified with 0 duplicates.");
      } catch (err) {
        setError(err.message || "Sync failed.");
      }
    });
  }

  async function handlePostCharge(e) {
    if (e?.preventDefault) e.preventDefault();
    if (!selectedResId) return;

    setError("");
    startTransition(async () => {
      if (getToken() === "demo_staff_token") {
        setChargeDrawerOpen(false);
        flashSuccess("Charge posted (Demo Mode).");
        return;
      }

      try {
        let endpoint = "";
        let payload = {};

        if (chargeType === "BAR") {
          if (!selectedBarItem) {
            setError("No active bar items are available to post.");
            return;
          }
          endpoint = `/billing/reservations/${selectedResId}/charges/bar`;
          payload = {
            barItemId: Number(selectedBarItem),
            quantity: Number(barQuantity),
          };
        } else if (chargeType === "ACTIVITY") {
          if (!selectedActivity) {
            setError("No activities are available to post.");
            return;
          }
          endpoint = `/billing/reservations/${selectedResId}/charges/activity`;
          payload = {
            activityId: Number(selectedActivity),
            participants: Number(activityParticipants),
            scheduledAt: new Date(activityScheduledAt).toISOString(),
          };
        } else if (chargeType === "ADJUSTMENT") {
          endpoint = `/billing/reservations/${selectedResId}/adjustments`;
          payload = {
            description: adjustmentDesc,
            amount: parseFloat(adjustmentAmount),
            reason: adjustmentReason,
          };
        }

        const result = await api(endpoint, { method: "POST", body: payload });
        setChargeDrawerOpen(false);
        setAdjustmentDesc("");
        setAdjustmentAmount("");
        setAdjustmentReason("");
        await refreshBill(selectedResId);
        await refreshStays();

        flashSuccess(
          result.deduplicated
            ? "Duplicate charge detected and prevented. Bill reflects verified totals."
            : "Charge successfully posted to guest bill."
        );
      } catch (err) {
        setError(err.message || "Failed to post charge.");
      }
    });
  }

  async function handlePostPayment(e) {
    e.preventDefault();
    if (!selectedResId) return;

    const amount = parseFloat(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount greater than 0.");
      return;
    }

    setError("");
    startTransition(async () => {
      if (getToken() === "demo_staff_token") {
        setActiveBill((prev) => {
          if (!prev) return prev;
          const nextPayments = [
            ...prev.payments,
            {
              id: `pay-${Date.now()}`,
              paidAt: payDate || getTodayInputValue(),
              method: payMethod,
              isAdvance: false,
              note: "Reception receipt",
              recordedBy: "Front desk",
              amount,
            },
          ];
          const totalPaid = nextPayments.reduce((sum, p) => sum + Number(p.amount), 0);
          return {
            ...prev,
            payments: nextPayments,
            financials: {
              ...prev.financials,
              totalPaid,
              balanceDue: Math.max(0, Number(prev.financials.grandTotal) - totalPaid),
            },
          };
        });
        setPayAmount("");
        setPayDate(getTodayInputValue());
        flashSuccess("Payment recorded (Demo Mode).");
        return;
      }

      try {
        await api(`/billing/reservations/${selectedResId}/payments`, {
          method: "POST",
          body: {
            amount,
            method: payMethod,
            isAdvance: false,
            note: payDate ? `Received at reception · ${payDate}` : "Received at reception",
          },
        });

        setPayAmount("");
        setPayDate(getTodayInputValue());
        await refreshBill(selectedResId);
        await refreshStays();
        flashSuccess("Payment recorded successfully.");
      } catch (err) {
        setError(err.message || "Failed to record payment.");
      }
    });
  }

  async function handleDownloadPdf(download = false) {
    if (!selectedResId) return;
    setDownloadingPdf(true);
    setError("");
    try {
      const token = getToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
      const url = `${apiUrl}/billing/reservations/${selectedResId}/invoice/pdf${download ? "?download=true" : ""}`;

      const response = await fetch(url, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate PDF invoice.");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      if (download) {
        const a = document.createElement("a");
        a.href = blobUrl;
        const invoiceNumber =
          activeBill?.reservation?.invoice?.invoiceNumber ||
          activeBill?.reservation?.reference ||
          "invoice";
        a.download = `Invoice-${invoiceNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        flashSuccess("PDF invoice downloaded.");
      } else {
        window.open(blobUrl, "_blank");
        flashSuccess("PDF invoice opened in a new tab.");
      }

      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      setError(err.message || "Failed to generate PDF invoice.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleCheckout() {
    if (!selectedResId) return;
    startTransition(async () => {
      if (getToken() === "demo_staff_token") {
        setCheckoutModalOpen(false);
        setActiveBill((prev) =>
          prev
            ? {
                ...prev,
                reservation: {
                  ...prev.reservation,
                  status: "CHECKED_OUT",
                  isFinalized: true,
                  invoice: { invoiceNumber: customInvoiceNumber.trim() || "INV-DEMO-0261" },
                },
              }
            : prev
        );
        flashSuccess("Bill finalized and checked out (Demo Mode).");
        return;
      }

      try {
        const res = await api(`/billing/reservations/${selectedResId}/checkout`, {
          method: "POST",
          body: { invoiceNumber: customInvoiceNumber.trim() || undefined },
        });
        setCheckoutModalOpen(false);
        setCustomInvoiceNumber("");
        await refreshBill(selectedResId);
        await refreshStays();
        flashSuccess(
          `Bill finalized and Invoice #${res.invoice?.invoiceNumber || ""} issued.`
        );
      } catch (err) {
        setError(err.message || "Failed to finalize bill.");
      }
    });
  }

  const filteredStays = stays.filter(
    (s) =>
      s.reference.toLowerCase().includes(search.toLowerCase()) ||
      s.guest?.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  // Derived itemized rows & summary numbers matching the mockup
  const reservation = activeBill?.reservation;
  const charges = activeBill?.charges;
  const payments = activeBill?.payments || [];
  const fin = activeBill?.financials;

  const accommodationRow = charges?.accommodation;
  const activityRows = charges?.activities || [];
  const barRows = charges?.bar || [];
  const fnbLineItems = (charges?.foodBeverage || []).flatMap((order) =>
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
  const adjustmentRows = charges?.adjustments || [];

  const totalEntries =
    (accommodationRow ? 1 : 0) +
    activityRows.length +
    barRows.length +
    fnbLineItems.length +
    adjustmentRows.length;

  const positiveAdjustments = adjustmentRows
    .filter((a) => Number(a.amount) > 0)
    .reduce((sum, a) => sum + Number(a.amount), 0);
  const discountsTotal = adjustmentRows
    .filter((a) => Number(a.amount) < 0)
    .reduce((sum, a) => sum + Math.abs(Number(a.amount)), 0);

  const subtotalBeforeDiscounts =
    Number(fin?.subtotalAccommodation || 0) +
    Number(fin?.subtotalActivities || 0) +
    Number(fin?.subtotalFoodBeverage || 0) +
    Number(fin?.subtotalBar || 0) +
    positiveAdjustments;

  const taxesAndService =
    Number(fin?.serviceChargeAmount || 0) + Number(fin?.taxAmount || 0);

  const partyText = reservation?.adults
    ? `${reservation.adults} ${reservation.adults === 1 ? "adult" : "adults"}${
        reservation.children
          ? `, ${reservation.children} ${reservation.children === 1 ? "child" : "children"}`
          : ""
      }`
    : null;

  const isFinalized = Boolean(reservation?.isFinalized);

  return (
    <div className="space-y-6">
      {/* Top Title & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Guest bill
          </h1>
          <p className="mt-1 text-sm text-muted">
            Review stay charges, record reception payments and prepare for check-out.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setInvoicePreviewOpen(true)}
            disabled={!selectedResId || !activeBill || isPending}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={16} className="text-brand" />
            Generate invoice (PDF)
          </button>

          <button
            type="button"
            onClick={() => setCheckoutModalOpen(true)}
            disabled={!selectedResId || isFinalized || isPending}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-ink transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={16} />
            {isFinalized ? "Checked out" : "Check out"}
          </button>
        </div>
      </div>

      {/* Compact Active Stay Switcher (shown when searching or switching stays) */}
      {stays.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-[260px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search stay or guest..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-surface/60 pl-8 pr-3 text-xs text-ink outline-none focus:border-brand focus:bg-white"
            />
          </div>
          <div className="flex flex-1 flex-wrap items-center gap-1.5 overflow-x-auto">
            {filteredStays.map((s) => {
              const selected = selectedResId === s.reservationId;
              return (
                <button
                  key={s.reservationId}
                  type="button"
                  onClick={() => setSelectedResId(s.reservationId)}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-brand bg-brand-soft text-brand-dark"
                      : "border-line bg-surface/50 text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  <span className="font-mono font-bold">{s.reference}</span>
                  <span className="hidden sm:inline">{s.guest?.fullName}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Alerts */}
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
      {successMsg && (
        <Alert tone="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{successMsg}</span>
          </div>
        </Alert>
      )}

      {loadingStays ? (
        <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted">
          Loading active stays...
        </div>
      ) : stays.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted">
          No active stays available for billing right now.
        </div>
      ) : loadingBill || !activeBill ? (
        <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-muted">
          <RefreshCw className="mx-auto mb-2 size-5 animate-spin text-brand" />
          Loading guest bill...
        </div>
      ) : (
        <>
          {/* Guest Summary Banner Card */}
          <section className="rounded-2xl border border-line bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-ink">
                  {reservation?.guest?.fullName || "Guest"}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Reservation <span className="font-mono font-semibold text-ink">{reservation?.reference}</span>
                  {partyText ? ` · ${partyText}` : ""}
                  {` · ${reservation?.cabana?.name || "One private cabana"}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {reservation?.package?.name && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    {reservation.package.name} package
                  </span>
                )}
                <Badge status={reservation?.status || "CHECKED_IN"} className="text-xs" />
                {isFinalized && reservation?.invoice?.invoiceNumber && (
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Invoice {reservation.invoice.invoiceNumber}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4">
              <div>
                <div className="text-xs text-muted">Check-in</div>
                <div className="mt-0.5 text-sm font-bold text-ink">
                  {formatDate(reservation?.checkInDate)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted">Check-out</div>
                <div className="mt-0.5 text-sm font-bold text-ink">
                  {formatDate(reservation?.checkOutDate)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted">Duration</div>
                <div className="mt-0.5 text-sm font-bold text-ink">
                  {reservation?.nights || 0} {reservation?.nights === 1 ? "night" : "nights"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted">Accommodation rate</div>
                <div className="mt-0.5 text-sm font-bold text-ink">
                  {formatLkr(accommodationRow?.nightlyRate)} / night
                </div>
              </div>
            </div>
          </section>

          {/* Main 2-Column Layout */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Itemized Charges + Payments */}
            <div className="space-y-6 lg:col-span-8">
              {/* Itemized Charges Card */}
              <section className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
                  <div>
                    <h2 className="text-xl font-extrabold text-ink">Itemized charges</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {totalEntries} {totalEntries === 1 ? "entry" : "entries"} · 5 charge groups
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-xs font-medium text-muted">All amounts in LKR</span>
                    <button
                      type="button"
                      onClick={handleSyncBill}
                      disabled={isPending}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-muted hover:bg-surface hover:text-ink disabled:opacity-50"
                      title="Verify and deduplicate charges"
                    >
                      <RefreshCw size={12} className={isPending ? "animate-spin" : ""} />
                      Sync
                    </button>
                    {!isFinalized && (
                      <button
                        type="button"
                        onClick={() => setChargeDrawerOpen(true)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-brand/30 bg-brand-soft/60 px-2.5 text-xs font-bold text-brand hover:bg-brand-soft"
                      >
                        <Plus size={13} />
                        Add charge
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs font-semibold text-muted">
                        <th className="px-6 py-3">Description</th>
                        <th className="px-4 py-3 text-right">Qty</th>
                        <th className="px-4 py-3 text-right">Unit price</th>
                        <th className="px-6 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {/* 1. Accommodation */}
                      <GroupHeader icon={BedDouble} title="Accommodation" />
                      {accommodationRow && (
                        <tr>
                          <td className="px-6 py-3.5">
                            <div className="font-semibold text-ink">
                              {reservation?.package?.name || "Stay"} package × {accommodationRow.nights}{" "}
                              {accommodationRow.nights === 1 ? "night" : "nights"}
                            </div>
                            <div className="mt-0.5 text-xs text-muted">
                              {formatLkr(accommodationRow.nightlyRate)} each ·{" "}
                              {reservation?.cabana?.name || "One private cabana"}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                            {accommodationRow.nights} {accommodationRow.nights === 1 ? "night" : "nights"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                            {formatLkr(accommodationRow.nightlyRate)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right font-bold text-ink">
                            {formatLkr(accommodationRow.amount)}
                          </td>
                        </tr>
                      )}

                      {/* 2. Activities and safaris */}
                      <GroupHeader icon={Binoculars} title="Activities and safaris" />
                      {activityRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-3 text-xs text-muted">
                            No activities booked for this stay.
                          </td>
                        </tr>
                      ) : (
                        activityRows.map((a) => (
                          <tr key={a.id}>
                            <td className="px-6 py-3.5">
                              <div className="font-semibold text-ink">{a.name}</div>
                              <div className="mt-0.5 text-xs text-muted">
                                {formatDate(a.scheduledAt)} · {a.participants}{" "}
                                {a.participants === 1 ? "guest" : "guests"}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                              {a.participants}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                              {formatLkr(a.unitPrice)}
                            </td>
                            <td className="whitespace-nowrap px-6 py-3.5 text-right font-bold text-ink">
                              {formatLkr(a.amount)}
                            </td>
                          </tr>
                        ))
                      )}

                      {/* 3. Bar */}
                      <GroupHeader icon={Wine} title="Bar" />
                      {barRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-3 text-xs text-muted">
                            No bar orders recorded for this stay.
                          </td>
                        </tr>
                      ) : (
                        barRows.map((b) => (
                          <tr key={b.id}>
                            <td className="px-6 py-3.5">
                              <div className="font-semibold text-ink">{b.name}</div>
                              <div className="mt-0.5 text-xs text-muted">
                                {formatDate(b.recordedAt)}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                              {b.quantity}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                              {formatLkr(b.unitPrice)}
                            </td>
                            <td className="whitespace-nowrap px-6 py-3.5 text-right font-bold text-ink">
                              {formatLkr(b.amount)}
                            </td>
                          </tr>
                        ))
                      )}

                      {/* 4. Food and beverage */}
                      <GroupHeader icon={UtensilsCrossed} title="Food and beverage" />
                      {fnbLineItems.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-3 text-xs text-muted">
                            No food &amp; beverage orders recorded for this stay.
                          </td>
                        </tr>
                      ) : (
                        fnbLineItems.map((item) => (
                          <tr key={item.id}>
                            <td className="px-6 py-3.5">
                              <div className="font-semibold text-ink">{item.name}</div>
                              <div className="mt-0.5 text-xs text-muted">
                                {formatDate(item.placedAt)}
                                {item.customization ? ` · ${item.customization}` : " · Single serving"}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                              {item.quantity}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted">
                              {formatLkr(item.unitPrice)}
                            </td>
                            <td className="whitespace-nowrap px-6 py-3.5 text-right font-bold text-ink">
                              {formatLkr(item.amount)}
                            </td>
                          </tr>
                        ))
                      )}

                      {/* 5. Adjustments */}
                      <GroupHeader icon={SlidersHorizontal} title="Adjustments" />
                      {adjustmentRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-3 text-xs text-muted">
                            No adjustments recorded for this stay.
                          </td>
                        </tr>
                      ) : (
                        adjustmentRows.map((adj) => (
                          <tr key={adj.id}>
                            <td className="px-6 py-3.5">
                              <div className="font-semibold text-ink">{adj.description}</div>
                              <div className="mt-0.5 text-xs text-muted">
                                {formatDate(adj.createdAt)} · {adj.reason || "Signed correction"}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right text-xs text-muted">—</td>
                            <td className="px-4 py-3.5 text-right text-xs text-muted">—</td>
                            <td
                              className={`whitespace-nowrap px-6 py-3.5 text-right font-bold ${
                                Number(adj.amount) < 0 ? "text-emerald-700" : "text-ink"
                              }`}
                            >
                              {Number(adj.amount) < 0 ? "− " : "+ "}
                              {formatLkr(Math.abs(Number(adj.amount)))}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-2 border-t border-line bg-surface/60 px-6 py-3 text-xs text-muted">
                  <Info size={15} className="shrink-0 text-brand" />
                  <span>
                    Signed adjustments are included in subtotal. Discounts are deducted in the bill summary.
                  </span>
                </div>
              </section>

              {/* Payments Card */}
              <section className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-5">
                  <div>
                    <h2 className="text-xl font-extrabold text-ink">Payments</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      External payments received at reception
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(true)}
                    disabled={downloadingPdf}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-muted hover:bg-surface hover:text-ink disabled:opacity-50"
                  >
                    <Download size={12} />
                    Download PDF
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs font-semibold text-muted">
                        <th className="px-6 py-3">Date</th>
                        <th className="px-4 py-3">Method / reception record</th>
                        <th className="px-4 py-3">Recorded by</th>
                        <th className="px-6 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {payments.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-6 text-center text-xs text-muted">
                            No payments recorded yet.
                          </td>
                        </tr>
                      ) : (
                        payments.map((p) => (
                          <tr key={p.id}>
                            <td className="whitespace-nowrap px-6 py-3.5 text-xs text-muted">
                              {formatDate(p.paidAt)}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-ink">{methodLabel(p.method)}</div>
                              <div className="mt-0.5 text-xs text-muted">
                                {p.isAdvance ? "Advance deposit" : "Reception receipt"}
                                {p.note ? ` · ${p.note}` : ""}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted">
                              {p.recordedBy || "Staff"}
                            </td>
                            <td className="whitespace-nowrap px-6 py-3.5 text-right font-bold text-ink">
                              {formatLkr(p.amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-2 border-t border-line bg-surface/60 px-6 py-3 text-xs text-muted">
                  <Info size={15} className="shrink-0 text-brand" />
                  <span>
                    These records contribute to Paid. Recording a payment does not charge a card or initiate a transfer.
                  </span>
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Bill Summary + Inline Record Payment */}
            <div className="space-y-6 lg:col-span-4">
              {/* Bill Summary Card */}
              <section className="rounded-2xl border border-line bg-white p-6">
                <h2 className="text-xl font-extrabold text-ink">Bill summary</h2>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted">Subtotal</span>
                    <span className="font-semibold text-ink">{formatLkr(subtotalBeforeDiscounts)}</span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-muted">Taxes / service charge</div>
                      <div className="text-[11px] text-muted">(if applicable)</div>
                    </div>
                    <span className="font-semibold text-ink">{formatLkr(taxesAndService)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted">Discounts</span>
                    <span className="font-semibold text-ink">
                      {discountsTotal > 0 ? `− ${formatLkr(discountsTotal)}` : formatLkr(0)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                    <span className="text-base font-bold text-ink">Total</span>
                    <span className="text-base font-extrabold text-brand">
                      {formatLkr(fin?.grandTotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted">Paid</span>
                    <span className="font-semibold text-ink">{formatLkr(fin?.totalPaid)}</span>
                  </div>
                </div>

                {/* Highlighted Outstanding Box */}
                <div className="mt-4 rounded-xl bg-brand p-4 text-white">
                  <div className="text-xs font-medium text-white/80">Outstanding</div>
                  <div className="mt-1 text-2xl font-extrabold tracking-tight">
                    {formatLkr(fin?.balanceDue)}
                  </div>
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  Subtotal includes signed adjustments. Total = subtotal + applicable charges − discounts. Outstanding = total − paid.
                </p>
              </section>

              {/* Inline Record Payment Card */}
              <section className="rounded-2xl border border-line bg-white p-6">
                <h2 className="text-xl font-extrabold text-ink">Record payment</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Log a payment already received at reception for{" "}
                  <span className="font-semibold text-ink">{reservation?.guest?.fullName || "Guest"}</span>{" "}
                  · <span className="font-mono font-semibold text-ink">{reservation?.reference}</span>.
                </p>

                <form onSubmit={handlePostPayment} className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="pay-amount" className="mb-1.5 block text-xs font-semibold text-ink">
                      Amount received (LKR)
                    </label>
                    <input
                      id="pay-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      disabled={isFinalized}
                      placeholder={
                        fin?.balanceDue > 0 ? String(fin.balanceDue) : "LKR amount"
                      }
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-surface"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-semibold text-ink">Method</div>
                    <div className="space-y-2">
                      {PAYMENT_METHODS.map((opt) => {
                        const active = payMethod === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={isFinalized}
                            onClick={() => setPayMethod(opt.value)}
                            className={`flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
                              active
                                ? "border-brand bg-brand-soft/60 font-bold text-ink"
                                : "border-line bg-white font-medium text-ink hover:bg-surface"
                            }`}
                          >
                            <span
                              className={`grid size-4 place-items-center rounded-full border ${
                                active ? "border-brand" : "border-muted/50"
                              }`}
                            >
                              {active && <span className="size-2 rounded-full bg-brand" />}
                            </span>
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pay-date" className="mb-1.5 block text-xs font-semibold text-ink">
                      Payment date
                    </label>
                    <input
                      id="pay-date"
                      type="date"
                      disabled={isFinalized}
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-surface"
                    />
                  </div>

                  <p className="text-[11px] leading-relaxed text-muted">
                    Cash received, card paid on the reception terminal, or bank transfer confirmed externally. This form records only.
                  </p>

                  <button
                    type="submit"
                    disabled={isFinalized || isPending}
                    className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-ink transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={16} />}
                    {isFinalized ? "Bill finalized" : "Record payment"}
                  </button>
                </form>
              </section>

              <div className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" />
                <span>
                  Before check-out, verify all charges and confirm that the outstanding balance has been settled.
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Post Charge Drawer */}
      <Drawer
        open={chargeDrawerOpen}
        onClose={() => setChargeDrawerOpen(false)}
        title="Post service charge"
        footer={
          <div className="flex w-full gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setChargeDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" onClick={handlePostCharge} disabled={isPending}>
              Post charge
            </Button>
          </div>
        }
      >
        <form onSubmit={handlePostCharge} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-ink">Charge type</label>
            <select
              value={chargeType}
              onChange={(e) => setChargeType(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
            >
              <option value="BAR">Bar order</option>
              <option value="ACTIVITY">Activity / safari booking</option>
              <option value="ADJUSTMENT">Bill adjustment (surcharge / discount)</option>
            </select>
          </div>

          {chargeType === "BAR" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Select bar item</label>
                <select
                  value={selectedBarItem}
                  onChange={(e) => setSelectedBarItem(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
                >
                  {barItems.length === 0 && <option value="">No active bar items loaded</option>}
                  {barItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} - {formatLkr(item.unitPrice)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={barQuantity}
                  onChange={(e) => setBarQuantity(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                  required
                />
              </div>
            </>
          )}

          {chargeType === "ACTIVITY" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Select activity</label>
                <select
                  value={selectedActivity}
                  onChange={(e) => setSelectedActivity(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
                >
                  {activities.length === 0 && <option value="">No activities loaded</option>}
                  {activities.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} - {formatLkr(a.unitPrice || a.pricePerPerson)} / person
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Participants</label>
                <input
                  type="number"
                  min="1"
                  value={activityParticipants}
                  onChange={(e) => setActivityParticipants(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Scheduled date &amp; time</label>
                <input
                  type="datetime-local"
                  value={activityScheduledAt}
                  onChange={(e) => setActivityScheduledAt(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                  required
                />
              </div>
            </>
          )}

          {chargeType === "ADJUSTMENT" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Late checkout fee or courtesy discount"
                  value={adjustmentDesc}
                  onChange={(e) => setAdjustmentDesc(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">
                  Amount (LKR) <span className="font-normal text-muted">(negative for discount)</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 2500 or -1500"
                  value={adjustmentAmount}
                  onChange={(e) => setAdjustmentAmount(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-ink">Reason / notes</label>
                <textarea
                  placeholder="Explanation for the adjustment..."
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  className="w-full rounded-xl border border-line p-3 text-sm outline-none focus:border-brand"
                  rows={3}
                />
              </div>
            </>
          )}
        </form>
      </Drawer>

      {/* Printable Invoice Preview Modal */}
      <PrintableInvoiceModal
        open={invoicePreviewOpen}
        bill={activeBill}
        isDemoMode={getToken() === "demo_staff_token"}
        downloadingPdf={downloadingPdf}
        onDownloadPdf={() => handleDownloadPdf(true)}
        onClose={() => setInvoicePreviewOpen(false)}
      />

      {/* Checkout & Finalize Invoice Modal */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-extrabold text-ink">Finalize bill &amp; check out</h2>
            <p className="text-xs leading-relaxed text-muted">
              Issuing an invoice snapshots all charges and payments, marks the reservation as checked out, and disables guest portal access.
            </p>
            <div className="space-y-1.5 rounded-xl bg-surface p-3.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Total charges</span>
                <span className="font-bold text-ink">{formatLkr(fin?.grandTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Paid</span>
                <span className="font-bold text-emerald-700">{formatLkr(fin?.totalPaid)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-2 font-extrabold text-ink">
                <span>Outstanding</span>
                <span className="text-brand">{formatLkr(fin?.balanceDue)}</span>
              </div>
            </div>
            <div>
              <label htmlFor="custom-invoice-no" className="mb-1 block text-xs font-semibold text-ink">
                Custom invoice number{" "}
                <span className="font-normal text-muted">(optional, auto-generated if blank)</span>
              </label>
              <input
                id="custom-invoice-no"
                type="text"
                placeholder="e.g. INV-RFH-2026-001"
                value={customInvoiceNumber}
                onChange={(e) => setCustomInvoiceNumber(e.target.value)}
                className="h-11 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-line pt-3">
              <Button variant="outline" onClick={() => setCheckoutModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleCheckout} disabled={isPending}>
                {isPending && <Loader2 size={14} className="animate-spin" />}
                Confirm check out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
