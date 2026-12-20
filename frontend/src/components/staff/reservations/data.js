// Initial data and helpers for River Front Heaven Reservations workspace

export const PACKAGES = [
  {
    id: 1,
    name: "Couple",
    pricePerNight: 15000,
    maxAdults: 2,
    maxChildren: 0,
    maxTotal: 2,
    inclusions: ["Breakfast"],
    description: "For two guests in the riverside cabana.",
  },
  {
    id: 2,
    name: "Family",
    pricePerNight: 22000,
    maxAdults: 4,
    maxChildren: 2,
    maxTotal: 6,
    inclusions: ["Breakfast", "Dinner"],
    description: "Spacious riverside stay with extra amenities for family.",
  },
];

export const INITIAL_GUESTS = [
  { id: 1, fullName: "Amal Perera", idNumber: "198823401234", phone: "+94 77 123 4567", email: "amal.perera@example.com", address: "Colombo, Sri Lanka" },
  { id: 2, fullName: "Nimal Fernando", idNumber: "199145607890", phone: "+94 71 987 6543", email: "nimal.f@example.com", address: "Kandy, Sri Lanka" },
  { id: 3, fullName: "Kamal Silva", idNumber: "198534509876", phone: "+94 70 333 4455", email: "kamal.silva@example.com", address: "Galle, Sri Lanka" },
  { id: 4, fullName: "Sunil Jayawardena", idNumber: "197912304567", phone: "+94 76 555 7788", email: "sunil.j@example.com", address: "Negombo, Sri Lanka" },
  { id: 5, fullName: "Chamari Atapattu", idNumber: "199056708901", phone: "+94 72 444 6699", email: "chamari.a@example.com", address: "Kurunegala, Sri Lanka" },
  { id: 6, fullName: "Dinesh Chandimal", idNumber: "198967803456", phone: "+94 77 888 1122", email: "dinesh.c@example.com", address: "Matara, Sri Lanka" },
];

export const INITIAL_RESERVATIONS = [
  {
    id: 1,
    reference: "RFH-0260",
    guestId: 1,
    guestName: "Amal Perera",
    source: "WALK_IN",
    packageId: 1,
    packageName: "Couple",
    checkInDate: "2026-10-02",
    checkOutDate: "2026-10-05",
    nights: 3,
    adults: 2,
    children: 0,
    nightlyRate: 15000,
    advancePayment: 15000,
    status: "CHECKED_IN",
    notes: "Late check-in requested via WhatsApp.",
  },
  {
    id: 2,
    reference: "RFH-0261",
    guestId: 2,
    guestName: "Nimal Fernando",
    source: "PHONE",
    packageId: 1,
    packageName: "Couple",
    checkInDate: "2026-10-08",
    checkOutDate: "2026-10-11",
    nights: 3,
    adults: 2,
    children: 0,
    nightlyRate: 15000,
    advancePayment: 10000,
    status: "CONFIRMED",
    notes: "Requires river-facing safari package details.",
  },
  {
    id: 3,
    reference: "RFH-0262",
    guestId: 3,
    guestName: "Kamal Silva",
    source: "PHONE",
    packageId: 2,
    packageName: "Family",
    checkInDate: "2026-10-09",
    checkOutDate: "2026-10-12",
    nights: 3,
    adults: 3,
    children: 1,
    nightlyRate: 22000,
    advancePayment: 0,
    status: "CANCELLED",
    notes: "Guest cancelled due to unexpected travel schedule change.",
  },
  {
    id: 4,
    reference: "RFH-0263",
    guestId: 4,
    guestName: "Sunil Jayawardena",
    source: "PHONE",
    packageId: 2,
    packageName: "Family",
    checkInDate: "2026-10-13",
    checkOutDate: "2026-10-16",
    nights: 3,
    adults: 4,
    children: 2,
    nightlyRate: 22000,
    advancePayment: 10000,
    status: "PENDING",
    notes: "Awaiting bank transfer confirmation slip.",
  },
  {
    id: 5,
    reference: "RFH-0264",
    guestId: 5,
    guestName: "Chamari Atapattu",
    source: "WALK_IN",
    packageId: 1,
    packageName: "Couple",
    checkInDate: "2026-10-20",
    checkOutDate: "2026-10-23",
    nights: 3,
    adults: 2,
    children: 0,
    nightlyRate: 15000,
    advancePayment: 45000,
    status: "CONFIRMED",
    notes: "Paid in full at front desk.",
  },
  {
    id: 6,
    reference: "RFH-0265",
    guestId: 6,
    guestName: "Dinesh Chandimal",
    source: "PHONE",
    packageId: 2,
    packageName: "Family",
    checkInDate: "2026-10-27",
    checkOutDate: "2026-10-30",
    nights: 3,
    adults: 3,
    children: 1,
    nightlyRate: 22000,
    advancePayment: 15000,
    status: "PENDING",
    notes: "Arrival time to be confirmed by phone.",
  },
];

export const INITIAL_MAINTENANCE = [
  {
    id: 1,
    reference: "MNT-001",
    title: "Cabana maintenance",
    startDate: "2026-10-17",
    endDate: "2026-10-19",
    nights: 2,
    note: "Scheduled deep cleaning and riverside deck timber sealing.",
  },
];

// Active reservation statuses that block cabana availability (matches backend)
export const ACTIVE_RESERVATION_STATUSES = ["PENDING", "CONFIRMED", "CHECKED_IN"];

// Format a Date object or ISO string to local YYYY-MM-DD
export function toDateKey(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${yr}-${mo}-${da}`;
}

// Get today's date as YYYY-MM-DD in local time
export function getTodayDateStr() {
  return toDateKey(new Date());
}

// Timezone-safe day arithmetic on a YYYY-MM-DD string
export function addDays(dateStr, days) {
  const key = toDateKey(dateStr);
  if (!key) return "";
  const [y, m, d] = key.split("-").map(Number);
  const next = new Date(y, m - 1, d + days);
  return toDateKey(next);
}

// Format date helper: "2026-10-02" or ISO timestamp -> "02 Oct 2026"
export function formatDate(dateString) {
  const key = toDateKey(dateString);
  if (!key) return "";
  const [year, month, day] = key.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const d = String(day).padStart(2, "0");
  const m = months[month - 1];
  return `${d} ${m} ${year}`;
}

// Calculate nights between two YYYY-MM-DD (or ISO) dates using UTC midnight to avoid DST issues
export function calculateNights(checkIn, checkOut) {
  const inKey = toDateKey(checkIn);
  const outKey = toDateKey(checkOut);
  if (!inKey || !outKey) return 0;
  const [y1, m1, d1] = inKey.split("-").map(Number);
  const [y2, m2, d2] = outKey.split("-").map(Number);
  const diffDays = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

// Normalize a StayPackage from the backend API into UI shape
export function normalizePackage(p) {
  const maxAdults = Number(p.maxAdults ?? 0);
  const maxChildren = Number(p.maxChildren ?? 0);
  return {
    ...p,
    id: Number(p.id),
    pricePerNight: Number(p.pricePerNight ?? 0),
    maxAdults,
    maxChildren,
    maxTotal: p.maxTotal != null ? Number(p.maxTotal) : maxAdults + maxChildren,
  };
}

// Normalize a BlockedPeriod from the backend API into maintenance block UI shape
export function normalizeMaintenance(m) {
  const startDate = toDateKey(m.startDate);
  const endDate = toDateKey(m.endDate);
  return {
    id: m.id,
    reference: m.reference || `MNT-${String(m.id).padStart(3, "0")}`,
    title: m.title || m.reason || "Cabana maintenance",
    startDate,
    endDate,
    nights: m.nights != null ? Number(m.nights) : calculateNights(startDate, endDate),
    note: m.note || m.reason || "",
  };
}

// Normalize a Reservation from the backend API into the flat UI shape
export function normalizeReservation(r) {
  const checkInDate = toDateKey(r.checkInDate);
  const checkOutDate = toDateKey(r.checkOutDate);
  const advanceFromPayments = Array.isArray(r.payments)
    ? r.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)
    : undefined;
  return {
    id: r.id,
    reference: r.reference || "",
    guestId: r.guestId ?? r.guest?.id ?? null,
    guestName: r.guestName || r.guest?.fullName || "Unknown guest",
    guestPhone: r.guestPhone ?? r.guest?.phone ?? "",
    guestEmail: r.guestEmail ?? r.guest?.email ?? "",
    guestIdNumber: r.guestIdNumber ?? r.guest?.idNumber ?? "",
    source: r.source || "PHONE",
    packageId: Number(r.packageId ?? r.package?.id ?? 0),
    packageName: r.packageName || r.package?.name || "Package",
    checkInDate,
    checkOutDate,
    nights: r.nights != null ? Number(r.nights) : calculateNights(checkInDate, checkOutDate),
    adults: Number(r.adults ?? 1),
    children: Number(r.children ?? 0),
    nightlyRate: Number(r.nightlyRate ?? r.package?.pricePerNight ?? 0),
    advancePayment: advanceFromPayments !== undefined ? advanceFromPayments : Number(r.advancePayment ?? 0),
    status: r.status || "PENDING",
    notes: r.notes || "",
    cancelReason: r.cancelReason || "",
  };
}

// Check availability: does [checkIn, checkOut) conflict with active reservations or maintenance?
export function checkAvailability(checkIn, checkOut, reservations, maintenance, excludeReservationId = null) {
  const inKey = toDateKey(checkIn);
  const outKey = toDateKey(checkOut);
  if (!inKey || !outKey || inKey >= outKey) {
    return { available: false, reason: "Check-out date must be after check-in date." };
  }

  // Only PENDING, CONFIRMED, and CHECKED_IN reservations block availability
  for (const r of reservations) {
    if (excludeReservationId != null && r.id === excludeReservationId) continue;
    if (!ACTIVE_RESERVATION_STATUSES.includes(r.status)) continue;

    // Interval overlap: [inKey, outKey) intersects [r.checkInDate, r.checkOutDate)
    if (inKey < r.checkOutDate && outKey > r.checkInDate) {
      return {
        available: false,
        conflictType: "RESERVATION",
        conflictRef: r.reference,
        reason: `Conflicts with reservation ${r.reference} (${r.guestName})`,
      };
    }
  }

  // Maintenance / blocked periods
  for (const m of maintenance) {
    if (inKey < m.endDate && outKey > m.startDate) {
      return {
        available: false,
        conflictType: "MAINTENANCE",
        conflictRef: m.reference,
        reason: `Conflicts with maintenance ${m.reference} (${m.title})`,
      };
    }
  }

  return { available: true };
}
