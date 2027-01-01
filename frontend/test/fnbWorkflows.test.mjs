import test from "node:test";
import assert from "node:assert/strict";
import {
  applyOrderCreatedEvent,
  applyOrderStatusChangedEvent,
  canTransitionOrder,
  filterAndSortOrders,
  formatElapsed,
  formatLkr,
  formatStayDateRange,
  getCabanaName,
  getOrderCounts,
  getOrderStayInfo,
  validateBarEntry,
  validateBarItemForm,
  validateNewFnbOrder,
} from "../src/lib/order-queue-helpers.js";
import { createFnbApi, friendlyApiError } from "../src/lib/fnb-api.js";

const SAMPLE_STAYS = [
  { reservationId: 10, reference: "RFH-1010", status: "CHECKED_IN", guest: { fullName: "Amal Silva" }, cabana: { name: "River Cabana" } },
];

const SAMPLE_ORDERS = [
  {
    id: 1,
    reservationId: 10,
    status: "PLACED",
    specialNotes: "Extra lime",
    totalCost: 2200,
    createdAt: "2027-01-01T10:00:00.000Z",
    reservation: { id: 10, reference: "RFH-1010", guest: { fullName: "Amal Silva" } },
    items: [{ id: 1, menuItemId: 5, quantity: 1, customization: "Hot", menuItem: { id: 5, name: "Rice & Curry" } }],
  },
  {
    id: 2,
    reservationId: 10,
    status: "PREPARING",
    specialNotes: null,
    totalCost: 1600,
    createdAt: "2027-01-01T10:15:00.000Z",
    reservation: { id: 10, reference: "RFH-1010", guest: { fullName: "Amal Silva" } },
    items: [{ id: 2, menuItemId: 8, quantity: 2, customization: null, menuItem: { id: 8, name: "Fresh Juice" } }],
  },
  {
    id: 3,
    reservationId: 11,
    status: "DELIVERED",
    specialNotes: null,
    totalCost: 3200,
    createdAt: "2027-01-01T09:00:00.000Z",
    reservation: { id: 11, reference: "RFH-1011", guest: { fullName: "Saman Perera" } },
    items: [{ id: 3, menuItemId: 9, quantity: 1, customization: null, menuItem: { id: 9, name: "Grilled Fish" } }],
  },
  {
    id: 4,
    reservationId: 11,
    status: "READY",
    specialNotes: "Serve cold",
    totalCost: 900,
    createdAt: "2027-01-01T10:05:00.000Z",
    reservation: { id: 11, reference: "RFH-1011", guest: { fullName: "Saman Perera" } },
    items: [{ id: 4, menuItemId: 10, quantity: 1, customization: null, menuItem: { id: 10, name: "Iced Coffee" } }],
  },
];

test("canTransitionOrder matches T26 lifecycle rules", () => {
  assert.equal(canTransitionOrder("PLACED", "PREPARING"), true);
  assert.equal(canTransitionOrder("PLACED", "CANCELLED"), true);
  assert.equal(canTransitionOrder("PLACED", "READY"), false);
  assert.equal(canTransitionOrder("PLACED", "DELIVERED"), false);

  assert.equal(canTransitionOrder("PREPARING", "READY"), true);
  assert.equal(canTransitionOrder("PREPARING", "CANCELLED"), true);
  assert.equal(canTransitionOrder("PREPARING", "PLACED"), false);

  assert.equal(canTransitionOrder("READY", "DELIVERED"), true);
  assert.equal(canTransitionOrder("READY", "CANCELLED"), true);
  assert.equal(canTransitionOrder("READY", "PREPARING"), false);

  assert.equal(canTransitionOrder("DELIVERED", "CANCELLED"), false);
  assert.equal(canTransitionOrder("CANCELLED", "PLACED"), false);
});

test("filterAndSortOrders supports active filter, search, and sorting modes", () => {
  const activeNewest = filterAndSortOrders(SAMPLE_ORDERS, { statusFilter: "ACTIVE", sortBy: "newest" });
  assert.deepEqual(activeNewest.map((o) => o.id), [2, 4, 1]);

  const activeOldest = filterAndSortOrders(SAMPLE_ORDERS, { statusFilter: "ACTIVE", sortBy: "oldest" });
  assert.deepEqual(activeOldest.map((o) => o.id), [1, 4, 2]);

  const byStatus = filterAndSortOrders(SAMPLE_ORDERS, { statusFilter: "ALL", sortBy: "status" });
  assert.deepEqual(byStatus.map((o) => o.id), [1, 2, 4, 3]);

  const searchGuest = filterAndSortOrders(SAMPLE_ORDERS, { statusFilter: "ALL", search: "saman" });
  assert.deepEqual(searchGuest.map((o) => o.id), [4, 3]);

  const searchItem = filterAndSortOrders(SAMPLE_ORDERS, { statusFilter: "ALL", search: "rice & curry" });
  assert.deepEqual(searchItem.map((o) => o.id), [1]);

  const searchNote = filterAndSortOrders(SAMPLE_ORDERS, { statusFilter: "ALL", search: "extra lime" });
  assert.deepEqual(searchNote.map((o) => o.id), [1]);
});

test("getOrderCounts reports accurate summary counts", () => {
  assert.deepEqual(getOrderCounts(SAMPLE_ORDERS), {
    ALL: 4,
    ACTIVE: 3,
    PLACED: 1,
    PREPARING: 1,
    READY: 1,
    DELIVERED: 1,
    CANCELLED: 0,
  });
});

test("applyOrderCreatedEvent prepends new socket orders, avoids duplicates, and flags resync", () => {
  // Sparse T27 socket payload (no reservation.guest)
  const sparse = applyOrderCreatedEvent(SAMPLE_ORDERS, {
    order: { id: 99, reservationId: 10, status: "PLACED", totalCost: 800, createdAt: "2027-01-01T11:00:00.000Z", items: [] },
  });
  assert.equal(sparse.orders.length, 5);
  assert.equal(sparse.orders[0].id, 99);
  assert.equal(sparse.needsResync, true);

  // Duplicate event must preserve rich metadata and not duplicate
  const dup = applyOrderCreatedEvent(SAMPLE_ORDERS, {
    order: { id: 1, reservationId: 10, status: "PLACED", totalCost: 2200, items: [] },
  });
  assert.equal(dup.orders.length, 4);
  assert.equal(dup.needsResync, false);
  assert.equal(dup.orders.find((o) => o.id === 1).reservation.guest.fullName, "Amal Silva");
  assert.equal(dup.orders.find((o) => o.id === 1).items.length, 1);
});

test("applyOrderStatusChangedEvent updates status while keeping metadata and flags missing orders", () => {
  const updated = applyOrderStatusChangedEvent(SAMPLE_ORDERS, {
    order: { id: 1, reservationId: 10, previousStatus: "PLACED", status: "PREPARING", items: [] },
  });
  assert.equal(updated.needsResync, false);
  const order1 = updated.orders.find((o) => o.id === 1);
  assert.equal(order1.status, "PREPARING");
  assert.equal(order1.reservation.guest.fullName, "Amal Silva");
  assert.equal(order1.items[0].menuItem.name, "Rice & Curry");

  const missing = applyOrderStatusChangedEvent(SAMPLE_ORDERS, {
    order: { id: 999, status: "READY" },
  });
  assert.equal(missing.needsResync, true);
  assert.equal(missing.orders.length, 4);
});

test("validateBarEntry validates fields and returns clean T26 payload", () => {
  const invalid = validateBarEntry({ reservationId: "", barItemId: 0, quantity: 0, notes: "x".repeat(251) });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.reservationId);
  assert.ok(invalid.errors.barItemId);
  assert.ok(invalid.errors.quantity);
  assert.ok(invalid.errors.notes);

  const fractional = validateBarEntry({ reservationId: 10, barItemId: 3, quantity: 1.5 });
  assert.equal(fractional.valid, false);
  assert.ok(fractional.errors.quantity);

  const tooHigh = validateBarEntry({ reservationId: 10, barItemId: 3, quantity: 100 });
  assert.equal(tooHigh.valid, false);
  assert.ok(tooHigh.errors.quantity);

  const valid = validateBarEntry({ reservationId: "10", barItemId: "3", quantity: "2", notes: "Evening shift" });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.payload, { reservationId: 10, barItemId: 3, quantity: 2 });
});

test("validateNewFnbOrder and validateBarItemForm catch invalid inputs", () => {
  const badOrder = validateNewFnbOrder({ reservationId: "", cart: [], specialNotes: "x".repeat(501) });
  assert.equal(badOrder.valid, false);
  assert.ok(badOrder.errors.reservationId);
  assert.ok(badOrder.errors.cart);
  assert.ok(badOrder.errors.specialNotes);

  const okOrder = validateNewFnbOrder({
    reservationId: "10",
    cart: [{ menuItemId: 5, quantity: 2, customization: " Mild " }],
    specialNotes: " No onion ",
  });
  assert.equal(okOrder.valid, true);
  assert.deepEqual(okOrder.payload, {
    reservationId: 10,
    items: [{ menuItemId: 5, quantity: 2, customization: "Mild" }],
    specialNotes: "No onion",
  });

  assert.equal(validateBarItemForm({ name: "A", unitPrice: -5 }).valid, false);
  assert.deepEqual(validateBarItemForm({ name: " Lion Lager ", unitPrice: "950.5" }), {
    valid: true,
    errors: {},
    payload: { name: "Lion Lager", unitPrice: 950.5 },
  });
});

test("createFnbApi calls exact T26 endpoints and handles query/body payloads", async () => {
  const calls = [];
  const mockRequest = async (path, options) => {
    calls.push({ path, options });
    if (path.startsWith("/fnb-orders/")) return { data: { id: 7, status: "READY" } };
    if (path === "/bar-orders" && options?.method === "POST") return { order: { id: 22 }, deduplicated: false };
    return { data: [] };
  };

  const client = createFnbApi(mockRequest);
  await client.listActiveStays();
  await client.listMenuCategories();
  await client.listMenuItems({ categoryId: 2, available: true });
  await client.listFnbOrders({ status: "PLACED" });
  await client.updateFnbOrderStatus(7, "READY");
  await client.listBarItems({ active: true });
  await client.listBarOrders({ reservationId: 10 });
  const barRes = await client.createBarOrder({ reservationId: 10, barItemId: 3, quantity: 2, idempotencyKey: "bar-1" });

  assert.equal(calls[0].path, "/billing/active-stays");
  assert.equal(calls[1].path, "/menu/categories");
  assert.equal(calls[2].path, "/menu/items?categoryId=2&available=true");
  assert.equal(calls[3].path, "/fnb-orders?status=PLACED");
  assert.deepEqual(calls[4], { path: "/fnb-orders/7/status", options: { method: "PATCH", body: { status: "READY" } } });
  assert.equal(calls[5].path, "/bar-items?active=true");
  assert.equal(calls[6].path, "/bar-orders?reservationId=10");
  assert.deepEqual(calls[7], {
    path: "/bar-orders",
    options: { method: "POST", body: { reservationId: 10, barItemId: 3, quantity: 2, idempotencyKey: "bar-1" } },
  });
  assert.equal(barRes.order.id, 22);
});

test("friendlyApiError maps 401, 403, 409, INVALID_STATUS_TRANSITION, and 5xx clearly", () => {
  assert.match(friendlyApiError({ status: 401 }), /session has expired/i);
  assert.match(friendlyApiError({ status: 403 }), /permission/i);
  assert.match(friendlyApiError({ status: 409 }), /conflict/i);
  assert.match(friendlyApiError({ status: 400, code: "INVALID_STATUS_TRANSITION" }), /status change/i);
  assert.match(friendlyApiError({ status: 503 }), /server encountered an error/i);
});

test("stay info and formatting helpers handle edge cases cleanly", () => {
  assert.deepEqual(getOrderStayInfo({ reservationId: 10 }, SAMPLE_STAYS), {
    reference: "RFH-1010",
    guestName: "Amal Silva",
    cabanaName: "River Cabana",
  });
  assert.equal(formatLkr(1500), "LKR 1,500.00");
  assert.equal(formatLkr(null), "LKR 0.00");

  const base = Date.parse("2027-01-01T12:00:00.000Z");
  assert.equal(formatElapsed("2027-01-01T11:59:45.000Z", base), "Just now");
  assert.equal(formatElapsed("2027-01-01T11:48:00.000Z", base), "12m ago");
  assert.equal(formatElapsed("2027-01-01T09:50:00.000Z", base), "2h 10m ago");

  assert.equal(getCabanaName("The River Cabana"), "The River Cabana");
  assert.equal(getCabanaName({ id: 1, name: "River Cabana" }), "River Cabana");
  assert.equal(getCabanaName(null), "");
  assert.equal(formatStayDateRange("2026-10-03", "2026-10-06"), "03–06 Oct 2026");
  assert.equal(formatStayDateRange("2026-09-30", "2026-10-02"), "30 Sep – 02 Oct 2026");
});
