"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BedDouble, RefreshCw } from "lucide-react";
import { getToken } from "@/lib/api";
import { fnbApi, friendlyApiError } from "@/lib/fnb-api";
import { useStaff } from "@/lib/staff-context";
import { useOrderSocket } from "@/lib/use-order-socket";
import {
  applyOrderCreatedEvent,
  applyOrderStatusChangedEvent,
  canTransitionOrder,
} from "@/lib/order-queue-helpers";
import { Alert } from "@/components/staff/ui/Alert";
import { Button } from "@/components/staff/ui/Button";
import { Card } from "@/components/staff/ui/Card";
import { OrderQueuePanel } from "./OrderQueuePanel";
import { MenuPanel } from "./MenuPanel";
import { BarEntryPanel } from "./BarEntryPanel";
import {
  DEMO_BAR_ITEMS,
  DEMO_BAR_ORDERS,
  DEMO_CATEGORIES,
  DEMO_FNB_ORDERS,
  DEMO_MENU_ITEMS,
  DEMO_STAYS,
} from "./demo-data";

export function FoodAndBeverageWorkspace({ defaultTab = "orders" }) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[320px] place-items-center text-muted">
          Loading food &amp; beverage...
        </div>
      }
    >
      <FoodAndBeverageContent defaultTab={defaultTab} />
    </Suspense>
  );
}

function FoodAndBeverageContent({ defaultTab }) {
  const staffUser = useStaff();
  const isAdmin = staffUser?.role === "ADMIN";
  const searchParams = useSearchParams();

  const tabParam = searchParams.get("tab");
  const initialTab =
    tabParam === "bar" || tabParam === "menu" || tabParam === "orders"
      ? tabParam
      : defaultTab;
  const [activeTab, setActiveTab] = useState(initialTab);

  const [stays, setStays] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [barItems, setBarItems] = useState([]);
  const [barOrders, setBarOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingIds, setUpdatingIds] = useState(() => new Set());

  const successTimerRef = useRef(null);
  const token = typeof window !== "undefined" ? getToken() : null;
  const isDemoMode = token === "demo_staff_token";

  const flashSuccess = useCallback((message) => {
    setSuccess(message);
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => setSuccess(""), 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  // Lightweight order-only resync (called after socket events or 409 conflicts)
  const resyncOrders = useCallback(async () => {
    const activeToken = getToken();
    if (!activeToken || activeToken === "demo_staff_token") return;
    try {
      const latestOrders = await fnbApi.listFnbOrders();
      setOrders(latestOrders);
    } catch {
      // Non-fatal: manual refresh remains available
    }
  }, []);

  const loadAll = useCallback(async ({ isRefresh = false } = {}) => {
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
      const [staysData, categoriesData, menuData, ordersData, barItemsData, barOrdersData] =
        await Promise.all([
          fnbApi.listActiveStays(),
          fnbApi.listMenuCategories(),
          fnbApi.listMenuItems(),
          fnbApi.listFnbOrders(),
          fnbApi.listBarItems(),
          fnbApi.listBarOrders(),
        ]);

      setStays(staysData);
      setCategories(categoriesData);
      setMenuItems(menuData);
      setOrders(ordersData);
      setBarItems(barItemsData);
      setBarOrders(barOrdersData);
      setError("");
    } catch (err) {
      setError(friendlyApiError(err, "Failed to load food & beverage data."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  // T27 real-time Socket.io event handlers
  const handleSocketOrderCreated = useCallback(
    (payload) => {
      let shouldResync = false;
      setOrders((prev) => {
        const next = applyOrderCreatedEvent(prev, payload);
        shouldResync = next.needsResync;
        return next.orders;
      });
      if (payload?.order?.id) {
        flashSuccess(`New order #${payload.order.id} received.`);
      }
      if (shouldResync) {
        resyncOrders();
      }
    },
    [flashSuccess, resyncOrders]
  );

  const handleSocketOrderStatusChanged = useCallback(
    (payload) => {
      let shouldResync = false;
      setOrders((prev) => {
        const next = applyOrderStatusChangedEvent(prev, payload);
        shouldResync = next.needsResync;
        return next.orders;
      });
      if (shouldResync) {
        resyncOrders();
      }
    },
    [resyncOrders]
  );

  const { status: socketStatus, error: socketError } = useOrderSocket({
    enabled: Boolean(staffUser) && !isDemoMode,
    onOrderCreated: handleSocketOrderCreated,
    onOrderStatusChanged: handleSocketOrderStatusChanged,
    onReconnect: resyncOrders,
  });

  // Optimistic order status transition with double-submit guard & rollback on failure
  const handleTransitionOrder = useCallback(
    async (orderId, targetStatus) => {
      if (updatingIds.has(orderId)) return;

      const currentOrder = orders.find((o) => o.id === orderId);
      if (!currentOrder || !canTransitionOrder(currentOrder.status, targetStatus)) {
        setError(`Cannot change order #${orderId} to ${targetStatus}.`);
        return;
      }

      const previousStatus = currentOrder.status;
      setError("");
      setUpdatingIds((prev) => new Set(prev).add(orderId));

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: targetStatus } : o))
      );

      if (isDemoMode) {
        flashSuccess(`Order #${orderId} marked ${targetStatus.toLowerCase()} (Demo mode).`);
        setUpdatingIds((prev) => {
          const next = new Set(prev);
          next.delete(orderId);
          return next;
        });
        return;
      }

      try {
        const updated = await fnbApi.updateFnbOrderStatus(orderId, targetStatus);
        if (updated) {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        }
        flashSuccess(`Order #${orderId} marked ${targetStatus.toLowerCase()}.`);
      } catch (err) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: previousStatus } : o))
        );
        setError(friendlyApiError(err, `Failed to update order #${orderId}.`));
        if (err.status === 409 || err.code === "INVALID_STATUS_TRANSITION") {
          resyncOrders();
        }
      } finally {
        setUpdatingIds((prev) => {
          const next = new Set(prev);
          next.delete(orderId);
          return next;
        });
      }
    },
    [orders, updatingIds, isDemoMode, flashSuccess, resyncOrders]
  );

  // Place a new staff-assisted F&B order
  const handlePlaceOrder = useCallback(
    async (payload) => {
      if (isDemoMode) {
        const stay = stays.find((s) => Number(s.reservationId) === Number(payload.reservationId));
        const items = payload.items.map((item, idx) => {
          const menuItem = menuItems.find((m) => m.id === item.menuItemId);
          return {
            id: Date.now() + idx,
            ...item,
            unitPriceAtOrder: Number(menuItem?.price || 0),
            menuItem,
          };
        });
        const totalCost = items.reduce(
          (sum, item) => sum + item.unitPriceAtOrder * item.quantity,
          0
        );
        const demoOrder = {
          id: Math.max(500, ...orders.map((o) => o.id)) + 1,
          reservationId: payload.reservationId,
          status: "PLACED",
          specialNotes: payload.specialNotes || null,
          totalCost,
          placedByGuest: false,
          createdAt: new Date().toISOString(),
          reservation: stay,
          items,
        };
        setOrders((prev) => [demoOrder, ...prev]);
        flashSuccess(`Order #${demoOrder.id} added to queue (Demo mode).`);
        return demoOrder;
      }

      try {
        const res = await fnbApi.createFnbOrder(payload);
        await resyncOrders();
        flashSuccess(
          res?.deduplicated
            ? "Duplicate order prevented — existing order returned."
            : `Order #${res?.order?.id ?? ""} placed successfully.`
        );
        return res?.order;
      } catch (err) {
        throw new Error(friendlyApiError(err, "Failed to place F&B order."));
      }
    },
    [isDemoMode, stays, menuItems, orders, flashSuccess, resyncOrders]
  );

  // Record a bar usage entry via POST /api/bar-orders
  const handleRecordBarOrder = useCallback(
    async (payload) => {
      if (isDemoMode) {
        const stay = stays.find((s) => Number(s.reservationId) === Number(payload.reservationId));
        const item = barItems.find((b) => Number(b.id) === Number(payload.barItemId));
        const unitPrice = Number(item?.unitPrice || 0);
        const demoEntry = {
          id: Math.max(900, ...barOrders.map((b) => b.id)) + 1,
          reservationId: payload.reservationId,
          barItemId: payload.barItemId,
          quantity: payload.quantity,
          unitPriceAtOrder: unitPrice,
          totalCost: unitPrice * payload.quantity,
          createdAt: new Date().toISOString(),
          barItem: item,
          reservation: stay,
          recordedBy: { id: staffUser?.id || 1, fullName: staffUser?.fullName || "Front desk" },
        };
        setBarOrders((prev) => [demoEntry, ...prev]);
        flashSuccess(`Bar entry #${demoEntry.id} recorded (Demo mode).`);
        return { order: demoEntry, deduplicated: false };
      }

      try {
        const result = await fnbApi.createBarOrder(payload);
        const [latestBarOrders, latestStays] = await Promise.all([
          fnbApi.listBarOrders(),
          fnbApi.listActiveStays(),
        ]);
        setBarOrders(latestBarOrders);
        setStays(latestStays);
        flashSuccess(
          result?.deduplicated
            ? "Duplicate bar entry prevented — existing charge kept."
            : `Bar entry #${result?.order?.id ?? ""} recorded and posted to guest bill.`
        );
        return result;
      } catch (err) {
        throw new Error(friendlyApiError(err, "Failed to record bar usage."));
      }
    },
    [isDemoMode, stays, barItems, barOrders, staffUser, flashSuccess]
  );

  // Admin: create or update bar item
  const handleSaveBarItem = useCallback(
    async (payload, existingId) => {
      if (!isAdmin) {
        throw new Error("Only administrators can manage bar menu items.");
      }

      if (isDemoMode) {
        if (existingId) {
          setBarItems((prev) =>
            prev.map((item) => (item.id === existingId ? { ...item, ...payload } : item))
          );
          flashSuccess("Bar item updated (Demo mode).");
        } else {
          const nextId = Math.max(10, ...barItems.map((i) => i.id)) + 1;
          setBarItems((prev) => [...prev, { id: nextId, ...payload }]);
          flashSuccess("Bar item created (Demo mode).");
        }
        return;
      }

      try {
        if (existingId) {
          await fnbApi.updateBarItem(existingId, payload);
          flashSuccess("Bar item updated.");
        } else {
          await fnbApi.createBarItem(payload);
          flashSuccess("Bar item added.");
        }
        const refreshed = await fnbApi.listBarItems();
        setBarItems(refreshed);
      } catch (err) {
        throw new Error(friendlyApiError(err, "Could not save bar item."));
      }
    },
    [isAdmin, isDemoMode, barItems, flashSuccess]
  );

  if (!staffUser) {
    return (
      <div className="grid min-h-[320px] place-items-center text-muted">
        Verifying staff access...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Food, beverage and bar
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage guest orders, menu availability and bar usage in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-brand-soft/60 px-4 py-2 text-xs font-semibold text-ink">
            <BedDouble size={15} className="text-brand" /> One private cabana
          </span>
          <Button
            variant="outline"
            onClick={() => loadAll({ isRefresh: true })}
            disabled={loading || refreshing}
            className="h-9 px-3.5 text-xs"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-line" role="tablist" aria-label="Food, beverage and bar sections">
        {[
          { key: "orders", label: "Orders" },
          { key: "menu", label: "Menu" },
          { key: "bar", label: "Bar" },
        ].map(({ key, label }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(key)}
              className={`-mb-px border-b-2 px-5 py-3 text-sm font-semibold transition ${
                active
                  ? "border-brand text-brand-dark"
                  : "border-transparent text-muted hover:border-line hover:text-ink"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}

      {loading ? (
        <Card className="p-12 text-center text-muted">
          Loading orders, menu and bar items...
        </Card>
      ) : activeTab === "orders" ? (
        <OrderQueuePanel
          orders={orders}
          stays={stays}
          categories={categories}
          menuItems={menuItems}
          updatingIds={updatingIds}
          socketStatus={socketStatus}
          socketError={socketError}
          onTransition={handleTransitionOrder}
          onPlaceOrder={handlePlaceOrder}
        />
      ) : activeTab === "menu" ? (
        <MenuPanel categories={categories} menuItems={menuItems} />
      ) : (
        <BarEntryPanel
          staffUser={staffUser}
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
