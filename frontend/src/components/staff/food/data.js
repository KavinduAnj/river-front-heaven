// Shared helpers and Demo Mode data for Food & Beverage and Bar screens

export const ORDER_TRANSITIONS = {
  PLACED: { next: "PREPARING", nextLabel: "Start preparing", canCancel: true },
  PREPARING: { next: "READY", nextLabel: "Mark ready", canCancel: true },
  READY: { next: "DELIVERED", nextLabel: "Mark delivered", canCancel: true },
  DELIVERED: { next: null, nextLabel: null, canCancel: false },
  CANCELLED: { next: null, nextLabel: null, canCancel: false },
};

export const ACTIVE_ORDER_STATUSES = ["PLACED", "PREPARING", "READY"];

export function formatLkr(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatHistoryTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const isToday = d.toDateString() === new Date().toDateString();
  if (isToday) {
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatStayDateRange(checkInDate, checkOutDate) {
  if (!checkInDate && !checkOutDate) return "";
  const parseDate = (v) => {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const start = checkInDate ? parseDate(checkInDate) : null;
  const end = checkOutDate ? parseDate(checkOutDate) : null;
  if (!start && !end) return "";
  const fmtFull = (d) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  if (start && !end) return fmtFull(start);
  if (!start && end) return fmtFull(end);

  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  if (sameMonth) {
    const startDay = start.toLocaleDateString("en-GB", { day: "2-digit" });
    return `${startDay}–${fmtFull(end)}`;
  }
  if (sameYear) {
    const startPart = start.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    return `${startPart} – ${fmtFull(end)}`;
  }
  return `${fmtFull(start)} – ${fmtFull(end)}`;
}

export function formatGuestCount(adults, children) {
  const hasAdults = typeof adults === "number" && Number.isFinite(adults);
  const hasChildren = typeof children === "number" && Number.isFinite(children);
  if (!hasAdults && !hasChildren) return "";
  const total = (hasAdults ? adults : 0) + (hasChildren ? children : 0);
  if (total <= 0) return "";
  return `${total} ${total === 1 ? "guest" : "guests"}`;
}

export function makeIdempotencyKey(prefix = "rfh") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// Demo Mode sample data (used only when rfh_token === "demo_staff_token")
export const DEMO_STAYS = [
  {
    reservationId: 1,
    reference: "RFH-0260",
    status: "CHECKED_IN",
    guest: { id: 1, fullName: "Amal Perera" },
  },
  {
    reservationId: 2,
    reference: "RFH-0261",
    status: "CONFIRMED",
    guest: { id: 2, fullName: "Nimal Fernando" },
  },
];

export const DEMO_CATEGORIES = [
  { id: 1, name: "Sri Lankan Mains", sortOrder: 1 },
  { id: 2, name: "Drinks & Shakes", sortOrder: 2 },
  { id: 3, name: "Desserts", sortOrder: 3 },
];

export const DEMO_MENU_ITEMS = [
  {
    id: 1,
    categoryId: 1,
    name: "River Fish Curry & Rice",
    description: "Fresh local catch with red rice and three seasonal curries.",
    price: 2400,
    isAvailable: true,
    category: { id: 1, name: "Sri Lankan Mains" },
  },
  {
    id: 2,
    categoryId: 1,
    name: "Chicken Kottu Roti",
    description: "Chopped godamba roti stir-fried with chicken, egg, and vegetables.",
    price: 1850,
    isAvailable: true,
    category: { id: 1, name: "Sri Lankan Mains" },
  },
  {
    id: 3,
    categoryId: 2,
    name: "Fresh King Coconut",
    description: "Chilled thambili served straight from the garden.",
    price: 450,
    isAvailable: true,
    category: { id: 2, name: "Drinks & Shakes" },
  },
  {
    id: 4,
    categoryId: 3,
    name: "Curd & Treacle",
    description: "Traditional buffalo curd with pure kitul treacle.",
    price: 750,
    isAvailable: true,
    category: { id: 3, name: "Desserts" },
  },
];

export const DEMO_FNB_ORDERS = [
  {
    id: 101,
    reservationId: 1,
    status: "PLACED",
    specialNotes: "Mild spice please, deliver to riverside deck.",
    totalCost: 4250,
    placedByGuest: true,
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    reservation: {
      id: 1,
      reference: "RFH-0260",
      guest: { fullName: "Amal Perera" },
    },
    items: [
      {
        id: 1,
        menuItemId: 1,
        quantity: 1,
        unitPriceAtOrder: 2400,
        customization: "Mild",
        menuItem: { id: 1, name: "River Fish Curry & Rice" },
      },
      {
        id: 2,
        menuItemId: 2,
        quantity: 1,
        unitPriceAtOrder: 1850,
        customization: null,
        menuItem: { id: 2, name: "Chicken Kottu Roti" },
      },
    ],
  },
  {
    id: 102,
    reservationId: 1,
    status: "PREPARING",
    specialNotes: null,
    totalCost: 900,
    placedByGuest: false,
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    reservation: {
      id: 1,
      reference: "RFH-0260",
      guest: { fullName: "Amal Perera" },
    },
    items: [
      {
        id: 3,
        menuItemId: 3,
        quantity: 2,
        unitPriceAtOrder: 450,
        customization: "Extra chilled",
        menuItem: { id: 3, name: "Fresh King Coconut" },
      },
    ],
  },
];

export const DEMO_BAR_ITEMS = [
  { id: 1, name: "Lion Beer (625ml)", unitPrice: 900, isActive: true },
  { id: 2, name: "Arrack Cocktail", unitPrice: 1600, isActive: true },
  { id: 3, name: "Mojito (Non-Alcoholic)", unitPrice: 850, isActive: true },
  { id: 4, name: "House Red Wine (Glass)", unitPrice: 1950, isActive: false },
];

export const DEMO_BAR_ORDERS = [
  {
    id: 201,
    reservationId: 1,
    barItemId: 1,
    quantity: 2,
    unitPriceAtOrder: 900,
    totalCost: 1800,
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    barItem: { id: 1, name: "Lion Beer (625ml)" },
    reservation: { id: 1, reference: "RFH-0260", guest: { fullName: "Amal Perera" } },
    recordedBy: { id: 1, fullName: "Front desk" },
  },
];
