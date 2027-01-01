/**
 * Pure domain helpers for T26/T27 Staff Order Queue and Bar Entry workflows.
 * Safe to import from both Next.js components and Node's built-in test runner.
 */

export const ORDER_STATUSES = ["PLACED", "PREPARING", "READY", "DELIVERED", "CANCELLED"];

export const ACTIVE_ORDER_STATUSES = ["PLACED", "PREPARING", "READY"];

export const ORDER_STATUS_LABELS = {
  PLACED: "Placed",
  PREPARING: "Preparing",
  READY: "Ready",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

/** Exact lifecycle transitions enforced by backend/src/routes/fnbOrders.js */
export const ALLOWED_TRANSITIONS = {
  PLACED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const NEXT_STATUS_ACTION = {
  PLACED: { status: "PREPARING", label: "Start preparing" },
  PREPARING: { status: "READY", label: "Mark ready" },
  READY: { status: "DELIVERED", label: "Mark delivered" },
  DELIVERED: null,
  CANCELLED: null,
};

/**
 * Checks whether a status transition is allowed by T26.
 * @param {string} fromStatus
 * @param {string} toStatus
 * @returns {boolean}
 */
export function canTransitionOrder(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

/**
 * Generates a unique idempotency key for safe retries / double-submit prevention.
 * @param {string} prefix
 * @returns {string}
 */
export function makeIdempotencyKey(prefix = "req") {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

/**
 * Formats an amount in LKR.
 * @param {number | string | null | undefined} value
 * @returns {string}
 */
export function formatLkr(value) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "LKR 0.00";
  return `LKR ${num.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formats an ISO timestamp for staff display.
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-LK", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formats a short relative age string (e.g., "Just now", "4m ago", "2h ago").
 * @param {string | Date | null | undefined} value
 * @param {number} [nowMs]
 * @returns {string}
 */
export function formatElapsed(value, nowMs = Date.now()) {
  if (!value) return "";
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return "";
  const diffMin = Math.floor((nowMs - time) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

/**
 * Normalizes a cabana field returned either as a string (from active-stays)
 * or as an object `{ name }` (from nested reservation includes).
 * @param {string | { name?: string } | null | undefined} cabana
 * @returns {string}
 */
export function getCabanaName(cabana) {
  if (!cabana) return "";
  if (typeof cabana === "string") return cabana;
  return cabana.name || "";
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Formats a compact stay date range (e.g. "03–06 Oct 2026" or "30 Sep – 02 Oct 2026").
 * @param {string | Date | null | undefined} checkIn
 * @param {string | Date | null | undefined} checkOut
 * @returns {string}
 */
export function formatStayDateRange(checkIn, checkOut) {
  if (!checkIn || !checkOut) return "";
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "";

  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();

  const day = (d) => String(d.getUTCDate()).padStart(2, "0");
  const month = (d) => SHORT_MONTHS[d.getUTCMonth()];

  if (sameMonth) {
    return `${day(start)}–${day(end)} ${month(end)} ${end.getUTCFullYear()}`;
  }
  if (sameYear) {
    return `${day(start)} ${month(start)} – ${day(end)} ${month(end)} ${end.getUTCFullYear()}`;
  }
  return `${day(start)} ${month(start)} ${start.getUTCFullYear()} – ${day(end)} ${month(end)} ${end.getUTCFullYear()}`;
}

/**
 * Formats time-only string (e.g. "12:05").
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
export function formatTimeOnly(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Resolves a human-readable guest/stay label for an order.
 * @param {any} order
 * @param {Array<any>} [stays]
 * @returns {{ reference: string, guestName: string, cabanaName: string }}
 */
export function getOrderStayInfo(order, stays = []) {
  const stayMatch = stays.find(
    (s) => Number(s.reservationId ?? s.id) === Number(order?.reservationId)
  );
  const reference =
    order?.reservation?.reference ||
    stayMatch?.reference ||
    `RES-${order?.reservationId ?? "?"}`;
  const guestName =
    order?.reservation?.guest?.fullName ||
    stayMatch?.guest?.fullName ||
    stayMatch?.guestName ||
    "Guest";
  const cabanaName =
    getCabanaName(order?.reservation?.cabana) ||
    getCabanaName(stayMatch?.cabana) ||
    (order?.reservation?.cabanaId ? `Cabana #${order.reservation.cabanaId}` : "");
  return { reference, guestName, cabanaName };
}

/**
 * Filters and sorts incoming F&B orders.
 * @param {Array<any>} orders
 * @param {{ statusFilter?: string, search?: string, sortBy?: "newest" | "oldest" | "status", stays?: Array<any> }} [options]
 * @returns {Array<any>}
 */
export function filterAndSortOrders(
  orders,
  { statusFilter = "ACTIVE", search = "", sortBy = "newest", stays = [] } = {}
) {
  const query = search.trim().toLowerCase();
  const statusRank = { PLACED: 0, PREPARING: 1, READY: 2, DELIVERED: 3, CANCELLED: 4 };

  const filtered = (orders || []).filter((order) => {
    const matchStatus =
      statusFilter === "ALL"
        ? true
        : statusFilter === "ACTIVE"
          ? ACTIVE_ORDER_STATUSES.includes(order.status)
          : order.status === statusFilter;

    if (!matchStatus) return false;
    if (!query) return true;

    const { reference, guestName, cabanaName } = getOrderStayInfo(order, stays);
    const itemsText = (order.items || [])
      .map((item) => `${item.menuItem?.name || ""} ${item.customization || ""}`)
      .join(" ");
    const haystack = [
      `#${order.id}`,
      String(order.id),
      reference,
      guestName,
      cabanaName,
      order.specialNotes || "",
      order.status || "",
      itemsText,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === "oldest") {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (sortBy === "status") {
      const rankDiff = (statusRank[a.status] ?? 99) - (statusRank[b.status] ?? 99);
      if (rankDiff !== 0) return rankDiff;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    // default: newest first
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Computes per-status queue summary counts.
 * @param {Array<any>} orders
 */
export function getOrderCounts(orders = []) {
  return {
    ALL: orders.length,
    ACTIVE: orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status)).length,
    PLACED: orders.filter((o) => o.status === "PLACED").length,
    PREPARING: orders.filter((o) => o.status === "PREPARING").length,
    READY: orders.filter((o) => o.status === "READY").length,
    DELIVERED: orders.filter((o) => o.status === "DELIVERED").length,
    CANCELLED: orders.filter((o) => o.status === "CANCELLED").length,
  };
}

/**
 * Applies a T27 `fnb:order-created` payload to the current list without duplicating.
 * Preserves existing rich order metadata if already present.
 * @param {Array<any>} orders
 * @param {{ order?: any }} payload
 * @returns {{ orders: Array<any>, needsResync: boolean }}
 */
export function applyOrderCreatedEvent(orders, payload) {
  const incoming = payload?.order;
  if (!incoming || incoming.id === undefined) {
    return { orders, needsResync: false };
  }

  const exists = orders.some((o) => Number(o.id) === Number(incoming.id));
  if (exists) {
    return {
      orders: orders.map((o) =>
        Number(o.id) === Number(incoming.id) ? { ...incoming, ...o, items: o.items?.length ? o.items : incoming.items } : o
      ),
      needsResync: false,
    };
  }

  const needsResync = !incoming.reservation?.guest;
  return {
    orders: [incoming, ...orders],
    needsResync,
  };
}

/**
 * Applies a T27 `fnb:order-status-changed` payload to the current list.
 * Signals `needsResync` if the order is missing locally.
 * @param {Array<any>} orders
 * @param {{ order?: any }} payload
 * @returns {{ orders: Array<any>, needsResync: boolean }}
 */
export function applyOrderStatusChangedEvent(orders, payload) {
  const incoming = payload?.order;
  if (!incoming || incoming.id === undefined) {
    return { orders, needsResync: false };
  }

  const index = orders.findIndex((o) => Number(o.id) === Number(incoming.id));
  if (index === -1) {
    return { orders, needsResync: true };
  }

  const updated = orders.map((existing, idx) => {
    if (idx !== index) return existing;
    return {
      ...existing,
      status: incoming.status,
      items: existing.items?.length ? existing.items : incoming.items || [],
    };
  });

  return { orders: updated, needsResync: false };
}

/**
 * Validates the bar entry form before submitting to POST /api/bar-orders.
 * @param {{ reservationId: string | number, barItemId: string | number, quantity: string | number, notes?: string }} input
 * @returns {{ valid: boolean, errors: Record<string, string>, payload?: { reservationId: number, barItemId: number, quantity: number } }}
 */
export function validateBarEntry({ reservationId, barItemId, quantity, notes = "" }) {
  const errors = {};
  const resId = Number(reservationId);
  const itemId = Number(barItemId);
  const qty = Number(quantity);

  if (!Number.isInteger(resId) || resId <= 0) {
    errors.reservationId = "Select an active stay / guest reference.";
  }
  if (!Number.isInteger(itemId) || itemId <= 0) {
    errors.barItemId = "Select an active drink or bar item.";
  }
  if (!Number.isInteger(qty) || qty < 1) {
    errors.quantity = "Quantity must be a whole number of at least 1.";
  } else if (qty > 99) {
    errors.quantity = "Quantity cannot exceed 99 per entry.";
  }
  if (String(notes).length > 250) {
    errors.notes = "Notes must be 250 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    payload: {
      reservationId: resId,
      barItemId: itemId,
      quantity: qty,
    },
  };
}

/**
 * Validates a staff-created F&B order payload before submitting to POST /api/fnb-orders.
 * @param {{ reservationId: string | number, cart: Array<{ menuItemId: number, quantity: number, customization?: string }>, specialNotes?: string }} input
 */
export function validateNewFnbOrder({ reservationId, cart = [], specialNotes = "" }) {
  const errors = {};
  const resId = Number(reservationId);

  if (!Number.isInteger(resId) || resId <= 0) {
    errors.reservationId = "Select an active stay for this order.";
  }
  if (!Array.isArray(cart) || cart.length === 0) {
    errors.cart = "Add at least one menu item to the order.";
  } else if (cart.some((c) => !Number.isInteger(Number(c.quantity)) || Number(c.quantity) < 1)) {
    errors.cart = "Each item quantity must be at least 1.";
  }
  if (String(specialNotes).length > 500) {
    errors.specialNotes = "Special notes must be 500 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    payload: {
      reservationId: resId,
      items: cart.map((item) => ({
        menuItemId: Number(item.menuItemId),
        quantity: Number(item.quantity),
        ...(item.customization?.trim() ? { customization: item.customization.trim() } : {}),
      })),
      ...(specialNotes.trim() ? { specialNotes: specialNotes.trim() } : {}),
    },
  };
}

/**
 * Validates an admin bar item create/edit form.
 * @param {{ name: string, unitPrice: string | number }} input
 */
export function validateBarItemForm({ name, unitPrice }) {
  const errors = {};
  const trimmed = String(name ?? "").trim();
  const price = Number(unitPrice);

  if (trimmed.length < 2 || trimmed.length > 150) {
    errors.name = "Item name must be between 2 and 150 characters.";
  }
  if (!Number.isFinite(price) || price <= 0) {
    errors.unitPrice = "Unit price must be greater than 0.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    payload: { name: trimmed, unitPrice: Number(price.toFixed(2)) },
  };
}
