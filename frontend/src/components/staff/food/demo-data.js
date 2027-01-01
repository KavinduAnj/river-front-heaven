// Demo-only fixtures used solely when StaffShell is signed in with `demo_staff_token`.
// Live staff sessions always read/write through the T26 backend and T27 Socket.io server.

export const DEMO_STAYS = [
  {
    reservationId: 101,
    reference: "RFH-1024",
    status: "CHECKED_IN",
    guest: { id: 1, fullName: "Nimal Perera" },
    cabana: { id: 1, name: "The River Cabana" },
  },
  {
    reservationId: 102,
    reference: "RFH-1025",
    status: "CONFIRMED",
    guest: { id: 2, fullName: "Maya Fernando" },
    cabana: { id: 1, name: "The River Cabana" },
  },
];

export const DEMO_CATEGORIES = [
  { id: 1, name: "Breakfast", sortOrder: 0 },
  { id: 2, name: "Mains", sortOrder: 1 },
  { id: 3, name: "Drinks", sortOrder: 2 },
];

export const DEMO_MENU_ITEMS = [
  { id: 1, categoryId: 1, name: "Sri Lankan Breakfast Set", price: 1800, isAvailable: true, category: DEMO_CATEGORIES[0] },
  { id: 2, categoryId: 2, name: "Rice & Curry Platter", price: 2200, isAvailable: true, category: DEMO_CATEGORIES[1] },
  { id: 3, categoryId: 2, name: "Grilled River Fish", price: 3200, isAvailable: true, category: DEMO_CATEGORIES[1] },
  { id: 4, categoryId: 3, name: "Fresh King Coconut", price: 450, isAvailable: true, category: DEMO_CATEGORIES[2] },
  { id: 5, categoryId: 3, name: "Lime & Mint Cooler", price: 800, isAvailable: true, category: DEMO_CATEGORIES[2] },
];

const minutesAgo = (min) => new Date(Date.now() - min * 60000).toISOString();

export const DEMO_FNB_ORDERS = [
  {
    id: 501,
    reservationId: 101,
    status: "PLACED",
    specialNotes: "No peanuts please",
    totalCost: 4400,
    placedByGuest: true,
    createdAt: minutesAgo(4),
    reservation: DEMO_STAYS[0],
    items: [
      { id: 1, menuItemId: 2, quantity: 2, unitPriceAtOrder: 2200, customization: "Medium spice", menuItem: DEMO_MENU_ITEMS[1] },
    ],
  },
  {
    id: 502,
    reservationId: 101,
    status: "PREPARING",
    specialNotes: "Serve drinks with lunch",
    totalCost: 4100,
    placedByGuest: false,
    createdAt: minutesAgo(14),
    reservation: DEMO_STAYS[0],
    items: [
      { id: 2, menuItemId: 3, quantity: 1, unitPriceAtOrder: 3200, customization: "Mild", menuItem: DEMO_MENU_ITEMS[2] },
      { id: 3, menuItemId: 4, quantity: 2, unitPriceAtOrder: 450, customization: null, menuItem: DEMO_MENU_ITEMS[3] },
    ],
  },
  {
    id: 503,
    reservationId: 102,
    status: "READY",
    specialNotes: null,
    totalCost: 1600,
    placedByGuest: true,
    createdAt: minutesAgo(26),
    reservation: DEMO_STAYS[1],
    items: [
      { id: 4, menuItemId: 5, quantity: 2, unitPriceAtOrder: 800, customization: "Less sugar", menuItem: DEMO_MENU_ITEMS[4] },
    ],
  },
];

export const DEMO_BAR_ITEMS = [
  { id: 1, name: "Lion Lager (330ml)", unitPrice: 900, isActive: true },
  { id: 2, name: "Arrack Sour Cocktail", unitPrice: 1600, isActive: true },
  { id: 3, name: "King Coconut Cooler", unitPrice: 550, isActive: true },
];

export const DEMO_BAR_ORDERS = [
  {
    id: 901,
    reservationId: 101,
    barItemId: 1,
    quantity: 2,
    unitPriceAtOrder: 900,
    totalCost: 1800,
    createdAt: minutesAgo(42),
    barItem: DEMO_BAR_ITEMS[0],
    reservation: DEMO_STAYS[0],
    recordedBy: { id: 1, fullName: "Front desk" },
  },
];
