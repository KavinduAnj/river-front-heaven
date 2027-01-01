const prisma = require("../db");

const ACTIVE = ["PENDING", "CONFIRMED", "CHECKED_IN"]; // these statuses occupy the cabana

// THE overlap rule: a stay covers the nights from check-in up to (not including) check-out.
// Two stays clash when each starts before the other ends, so a guest may arrive the day another leaves.
// Checks both active reservations and maintenance/blocked periods.
const findClash = async (from, to, excludeId) => {
  const reservation = await prisma.reservation.findFirst({
    where: {
      status: { in: ACTIVE },
      checkInDate: { lt: to },
      checkOutDate: { gt: from },
      ...(excludeId !== undefined && { id: { not: excludeId } }),
    },
  });

  if (reservation) {
    return {
      type: "RESERVATION",
      reference: reservation.reference,
      reason: `Conflicts with reservation ${reservation.reference}`,
      record: reservation,
    };
  }

  const blocked = await prisma.blockedPeriod.findFirst({
    where: {
      startDate: { lt: to },
      endDate: { gt: from },
    },
  });

  if (blocked) {
    const reference = `MNT-${String(blocked.id).padStart(3, "0")}`;
    return {
      type: "MAINTENANCE",
      reference,
      reason: `Conflicts with maintenance ${reference} (${blocked.reason})`,
      record: blocked,
    };
  }

  return null;
};

module.exports = { ACTIVE, findClash };