"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BedDouble, RefreshCw } from "lucide-react";
import { api, getToken } from "@/lib/api";
import { useStaff } from "@/lib/staff-context";
import { Alert } from "@/components/staff/ui/Alert";
import { Card } from "@/components/staff/ui/Card";
import { OrderQueueTab } from "@/components/staff/food/OrderQueueTab";
import { MenuPanel } from "@/components/staff/food/MenuPanel";
import { BarEntryTab } from "@/components/staff/food/BarEntryTab";
import {
  DEMO_BAR_ITEMS,
  DEMO_BAR_ORDERS,
  DEMO_CATEGORIES,
  DEMO_FNB_ORDERS,
  DEMO_MENU_ITEMS,
  DEMO_STAYS,
} from "@/components/staff/food/data";

export default function FoodAndBeveragePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted">Loading food, beverage and bar...</div>}>
      <FoodAndBeverageContent />
    </Suspense>
  );
}

function FoodAndBeverageContent() {
  const user = useStaff();
  const isAdmin = user?.role === "ADMIN";
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const initialTab =
    tabParam === "bar" || tabParam === "menu" ? tabParam : "orders";
  const [tab, setTab] = useState(initialTab);

  const [stays, setStays] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [barItems, setBarItems] = useState([]);
  const [barOrders, setBarOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const token = typeof window !== "undefined" ? getToken() : null;
  const isDemoMode = token === "demo_staff_token";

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
      setStays(DEMO_STAYS);
      setCategories(DEMO_CATEGORIES);
      setMenuItems(DEMO_MENU_ITEMS);
      setOrders(DEMO_FNB_ORDERS);
      setBarItems(DEMO_BAR_ITEMS);
      setBarOrders(DEMO_BAR_ORDERS);
      setError("");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) setRefreshing(true);
    try {
      const [staysRes, catRes, menuRes, ordersRes, barItemsRes, barOrdersRes] = await Promise.all([
        api("/billing/active-stays"),
        api("/menu/categories"),
        api("/menu/items"),
        api("/fnb-orders"),
        api("/bar-items"),
        api("/bar-orders"),
      ]);
      setStays(staysRes?.data || []);
      setCategories(catRes?.data || []);
      setMenuItems(menuRes?.data || []);
      setOrders(ordersRes?.data || []);
      setBarItems(barItemsRes?.data || []);
      setBarOrders(barOrdersRes?.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "Failed to load food & beverage data.");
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

  // F&B status transition handler
  async function handleUpdateOrderStatus(orderId, newStatus) {
    if (isDemoMode) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      showSuccess(`Order #${orderId} marked as ${newStatus.toLowerCase()} (Demo Mode).`);
      return;
    }

    try {
      const res = await api(`/fnb-orders/${orderId}/status`, {
        method: "PATCH",
        body: { status: newStatus },
      });
      const updated = res?.data;
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      }
      showSuccess(`Order #${orderId} marked as ${newStatus.toLowerCase()}.`);
    } catch (err) {
      setError(err.message || "Failed to update order status.");
    }
  }

  // Place new staff F&B order
  async function handlePlaceOrder(payload) {
    if (isDemoMode) {
      const stay = stays.find((s) => s.reservationId === payload.reservationId);
      const items = payload.items.map((it, idx) => {
        const menuItem = menuItems.find((m) => m.id === it.menuItemId);
        return {
          id: Date.now() + idx,
          menuItemId: it.menuItemId,
          quantity: it.quantity,
          unitPriceAtOrder: Number(menuItem?.price || 0),
          customization: it.customization || null,
          menuItem,
        };
      });
      const totalCost = items.reduce((s, it) => s + it.unitPriceAtOrder * it.quantity, 0);
      const created = {
        id: Date.now() % 10000,
        reservationId: payload.reservationId,
        status: "PLACED",
        specialNotes: payload.specialNotes || null,
        totalCost,
        placedByGuest: false,
        createdAt: new Date().toISOString(),
        reservation: {
          id: payload.reservationId,
          reference: stay?.reference || `#${payload.reservationId}`,
          guest: stay?.guest || { fullName: "Guest" },
        },
        items,
      };
      setOrders((prev) => [created, ...prev]);
      showSuccess(`Order #${created.id} placed (Demo Mode).`);
      return;
    }

    const res = await api("/fnb-orders", { method: "POST", body: payload });
    await loadData({ isRefresh: true });
    showSuccess(
      res?.deduplicated
        ? "Duplicate request prevented — existing order retained."
        : `Order #${res?.order?.id ?? ""} placed and posted to guest bill.`
    );
  }

  // Record bar order
  async function handleRecordBarOrder(payload) {
    if (isDemoMode) {
      const stay = stays.find((s) => s.reservationId === payload.reservationId);
      const barItem = barItems.find((i) => i.id === payload.barItemId);
      const unitPrice = Number(barItem?.unitPrice || 0);
      const created = {
        id: Date.now() % 10000,
        reservationId: payload.reservationId,
        barItemId: payload.barItemId,
        quantity: payload.quantity,
        unitPriceAtOrder: unitPrice,
        totalCost: unitPrice * payload.quantity,
        createdAt: new Date().toISOString(),
        barItem,
        reservation: {
          id: payload.reservationId,
          reference: stay?.reference || `#${payload.reservationId}`,
          guest: stay?.guest || { fullName: "Guest" },
        },
        recordedBy: { id: user?.id ?? 1, fullName: user?.fullName || "Front desk" },
      };
      setBarOrders((prev) => [created, ...prev]);
      showSuccess(`Bar order recorded for ${stay?.reference || "stay"} (Demo Mode).`);
      return;
    }

    const res = await api("/bar-orders", { method: "POST", body: payload });
    await loadData({ isRefresh: true });
    showSuccess(
      res?.deduplicated
        ? "Duplicate request prevented — existing bar order retained."
        : `Bar order posted to ${res?.reservationReference || "guest bill"}.`
    );
  }

  // Create or edit bar item (Admin only)
  async function handleSaveBarItem({ id, payload }) {
    if (isDemoMode) {
      if (id != null) {
        setBarItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...payload } : it)));
        showSuccess("Bar item updated (Demo Mode).");
      } else {
        setBarItems((prev) => [...prev, { id: Date.now(), ...payload }]);
        showSuccess("Bar item added (Demo Mode).");
      }
      return;
    }

    if (id != null) {
      const res = await api(`/bar-items/${id}`, { method: "PATCH", body: payload });
      const updated = res?.data;
      if (updated) {
        setBarItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      }
      showSuccess("Bar item updated.");
    } else {
      const res = await api("/bar-items", { method: "POST", body: payload });
      const created = res?.data;
      if (created) {
        setBarItems((prev) => [...prev, created]);
      }
      showSuccess("Bar item added.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Food, beverage and bar
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage the kitchen order queue and record bar charges directly to active stays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-brand-soft/60 px-4 py-2 text-xs font-semibold text-ink">
            <BedDouble size={15} className="text-brand" />
            One private cabana
          </span>
          {!isDemoMode && (
            <button
              type="button"
              onClick={() => loadData({ isRefresh: true })}
              disabled={refreshing || loading}
              className="flex h-9 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-xs font-semibold text-ink transition hover:bg-surface disabled:opacity-50"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-line">
        <div
          className="grid w-full grid-cols-3 sm:max-w-[360px]"
          role="tablist"
          aria-label="Food, beverage and bar sections"
        >
          {[
            { key: "orders", label: "Orders" },
            { key: "menu", label: "Menu" },
            { key: "bar", label: "Bar" },
          ].map(({ key, label }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                className={`-mb-px border-b-2 px-4 py-3 text-center text-sm transition ${
                  active
                    ? "border-brand font-bold text-brand-dark"
                    : "border-transparent font-normal text-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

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
      {successMsg && <Alert tone="success">{successMsg}</Alert>}

      {/* Content */}
      {loading ? (
        <Card className="p-12 text-center text-sm text-muted">
          Loading order queue and bar catalog...
        </Card>
      ) : tab === "orders" ? (
        <OrderQueueTab
          orders={orders}
          stays={stays}
          categories={categories}
          menuItems={menuItems}
          onUpdateStatus={handleUpdateOrderStatus}
          onPlaceOrder={handlePlaceOrder}
        />
      ) : tab === "menu" ? (
        <MenuPanel categories={categories} menuItems={menuItems} />
      ) : (
        <BarEntryTab
          isAdmin={isAdmin}
          stays={stays}
          barItems={barItems}
          barOrders={barOrders}
          onRecordBarOrder={handleRecordBarOrder}
          onSaveBarItem={handleSaveBarItem}
        />
      )}
    </div>
  );
}
