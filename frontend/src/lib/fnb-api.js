import { api } from "./api.js";

/**
 * @typedef {"PLACED" | "PREPARING" | "READY" | "DELIVERED" | "CANCELLED"} OrderStatus
 *
 * @typedef {Object} MenuCategory
 * @property {number} id
 * @property {string} name
 * @property {number} sortOrder
 * @property {{ items: number }} [_count]
 *
 * @typedef {Object} MenuItem
 * @property {number} id
 * @property {number} categoryId
 * @property {string} name
 * @property {string | null} [description]
 * @property {string | number} price
 * @property {Array<{ name: string, choices: string[] }> | null} [options]
 * @property {boolean} isAvailable
 * @property {MenuCategory} [category]
 *
 * @typedef {Object} FnbOrderItem
 * @property {number} id
 * @property {number} menuItemId
 * @property {number} quantity
 * @property {string | number} [unitPriceAtOrder]
 * @property {string | null} [customization]
 * @property {{ id: number, name: string, price?: string | number } | null} [menuItem]
 *
 * @typedef {Object} FnbOrder
 * @property {number} id
 * @property {number} reservationId
 * @property {OrderStatus} status
 * @property {string | null} [specialNotes]
 * @property {string | number} totalCost
 * @property {boolean} [placedByGuest]
 * @property {string} createdAt
 * @property {string} [updatedAt]
 * @property {FnbOrderItem[]} items
 * @property {{ id: number, reference?: string, cabanaId?: number, status?: string, guest?: { id: number, fullName: string, phone?: string | null } }} [reservation]
 *
 * @typedef {Object} BarItem
 * @property {number} id
 * @property {string} name
 * @property {string | number} unitPrice
 * @property {boolean} isActive
 * @property {string} [updatedAt]
 *
 * @typedef {Object} BarOrder
 * @property {number} id
 * @property {number} reservationId
 * @property {number} barItemId
 * @property {number} quantity
 * @property {string | number} unitPriceAtOrder
 * @property {string | number} totalCost
 * @property {string} createdAt
 * @property {BarItem} [barItem]
 * @property {{ id: number, reference?: string, guest?: { id: number, fullName: string } }} [reservation]
 * @property {{ id: number, fullName: string }} [recordedBy]
 *
 * @typedef {Object} ActiveStay
 * @property {number} reservationId
 * @property {string} reference
 * @property {string} status
 * @property {string} [guestName]
 * @property {{ id?: number, fullName?: string }} [guest]
 * @property {{ id?: number, name?: string }} [cabana]
 */

/**
 * Converts API errors (including 401/403/409/5xx) into clear staff-facing messages.
 * @param {any} error
 * @param {string} [fallback]
 * @returns {string}
 */
export function friendlyApiError(error, fallback = "Something went wrong. Please try again.") {
  const status = error?.status;
  const code = error?.code;
  const message = error?.message;

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (status === 403) {
    return message && message !== "Something went wrong"
      ? message
      : "You do not have permission to perform this action.";
  }
  if (status === 409) {
    return message && message !== "Something went wrong"
      ? message
      : "This record conflicted with a recent update. Refresh and try again.";
  }
  if (code === "INVALID_STATUS_TRANSITION") {
    return message || "That order status change is no longer valid. Refreshing the queue.";
  }
  if (typeof status === "number" && status >= 500) {
    return "The server encountered an error. Please try again shortly.";
  }
  return message || fallback;
}

/**
 * Builds a query string from defined entries.
 * @param {Record<string, string | number | boolean | undefined | null>} params
 */
function toQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

/**
 * Creates a typed T26 API client. Accepts an optional `request` function for unit testing.
 * @param {typeof api} [request]
 */
export function createFnbApi(request = api) {
  return {
    /** @returns {Promise<ActiveStay[]>} */
    async listActiveStays() {
      const res = await request("/billing/active-stays");
      return res?.data ?? [];
    },

    /** @returns {Promise<MenuCategory[]>} */
    async listMenuCategories() {
      const res = await request("/menu/categories");
      return res?.data ?? [];
    },

    /**
     * @param {{ categoryId?: number, available?: boolean }} [filters]
     * @returns {Promise<MenuItem[]>}
     */
    async listMenuItems(filters = {}) {
      const res = await request(`/menu/items${toQuery(filters)}`);
      return res?.data ?? [];
    },

    /**
     * @param {{ status?: OrderStatus, reservationId?: number }} [filters]
     * @returns {Promise<FnbOrder[]>}
     */
    async listFnbOrders(filters = {}) {
      const res = await request(`/fnb-orders${toQuery(filters)}`);
      return res?.data ?? [];
    },

    /**
     * @param {{ reservationId: number, items: Array<{ menuItemId: number, quantity: number, customization?: string }>, specialNotes?: string, idempotencyKey?: string }} payload
     * @returns {Promise<{ order: FnbOrder, deduplicated?: boolean }>}
     */
    async createFnbOrder(payload) {
      return request("/fnb-orders", { method: "POST", body: payload });
    },

    /**
     * @param {number} orderId
     * @param {OrderStatus} status
     * @returns {Promise<FnbOrder>}
     */
    async updateFnbOrderStatus(orderId, status) {
      const res = await request(`/fnb-orders/${orderId}/status`, {
        method: "PATCH",
        body: { status },
      });
      return res?.data;
    },

    /**
     * @param {{ active?: boolean }} [filters]
     * @returns {Promise<BarItem[]>}
     */
    async listBarItems(filters = {}) {
      const res = await request(`/bar-items${toQuery(filters)}`);
      return res?.data ?? [];
    },

    /**
     * @param {{ name: string, unitPrice: number, isActive?: boolean }} payload
     * @returns {Promise<BarItem>}
     */
    async createBarItem(payload) {
      const res = await request("/bar-items", { method: "POST", body: payload });
      return res?.data;
    },

    /**
     * @param {number} id
     * @param {{ name?: string, unitPrice?: number, isActive?: boolean }} payload
     * @returns {Promise<BarItem>}
     */
    async updateBarItem(id, payload) {
      const res = await request(`/bar-items/${id}`, { method: "PATCH", body: payload });
      return res?.data;
    },

    /**
     * @param {{ reservationId?: number }} [filters]
     * @returns {Promise<BarOrder[]>}
     */
    async listBarOrders(filters = {}) {
      const res = await request(`/bar-orders${toQuery(filters)}`);
      return res?.data ?? [];
    },

    /**
     * @param {{ reservationId: number, barItemId: number, quantity: number, idempotencyKey?: string }} payload
     * @returns {Promise<{ order: BarOrder, deduplicated?: boolean }>}
     */
    async createBarOrder(payload) {
      return request("/bar-orders", { method: "POST", body: payload });
    },
  };
}

export const fnbApi = createFnbApi();
