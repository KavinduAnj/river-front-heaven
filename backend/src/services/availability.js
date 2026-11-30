const prisma = require("../db");

const ACTIVE = ["PENDING", "CONFIRMED", "CHECKED_IN"]; // these statuses occupy the cabana

// THE overlap rule: a stay covers the nights from check-in up to (not including) check-out.
// Two stays clash when each starts before the other ends, so a guest may arrive the day another leaves.
const findClash = (from, to, excludeId) =>
  prisma.reservation.findFirst({
    where: {
      status: { in: ACTIVE },
      checkInDate: { lt: to },
      checkOutDate: { gt: from },
      ...(excludeId !== undefined && { id: { not: excludeId } }),
    },
  });

module.exports = { ACTIVE, findClash };