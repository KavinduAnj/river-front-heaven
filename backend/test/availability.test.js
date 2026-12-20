const test = require("node:test");
const assert = require("node:assert/strict");
const prisma = require("../src/db");
const { ACTIVE, findClash } = require("../src/services/availability");

test("availability: returns reservation clash when active stay overlaps", async () => {
  const origRes = prisma.reservation.findFirst;
  const origBlock = prisma.blockedPeriod.findFirst;
  let capturedWhere = null;

  prisma.reservation.findFirst = async (args) => {
    capturedWhere = args.where;
    return { id: 10, reference: "RFH-100010", status: "CONFIRMED" };
  };
  prisma.blockedPeriod.findFirst = async () => {
    throw new Error("should not query blockedPeriod when reservation already clashes");
  };

  try {
    const clash = await findClash(new Date("2026-12-22"), new Date("2026-12-25"), 99);
    assert.deepEqual(capturedWhere.status, { in: ACTIVE });
    assert.deepEqual(capturedWhere.id, { not: 99 });
    assert.equal(clash.type, "RESERVATION");
    assert.equal(clash.reference, "RFH-100010");
  } finally {
    prisma.reservation.findFirst = origRes;
    prisma.blockedPeriod.findFirst = origBlock;
  }
});

test("availability: returns maintenance clash when blocked period overlaps", async () => {
  const origRes = prisma.reservation.findFirst;
  const origBlock = prisma.blockedPeriod.findFirst;
  let blockQuery = null;

  prisma.reservation.findFirst = async () => null;
  prisma.blockedPeriod.findFirst = async (args) => {
    blockQuery = args.where;
    return { id: 4, reason: "Deck sealing" };
  };

  try {
    const from = new Date("2026-12-22");
    const to = new Date("2026-12-25");
    const clash = await findClash(from, to);
    assert.deepEqual(blockQuery, { startDate: { lt: to }, endDate: { gt: from } });
    assert.equal(clash.type, "MAINTENANCE");
    assert.equal(clash.reference, "MNT-004");
    assert.match(clash.reason, /Deck sealing/);
  } finally {
    prisma.reservation.findFirst = origRes;
    prisma.blockedPeriod.findFirst = origBlock;
  }
});

test("availability: returns null when neither reservation nor blocked period overlaps", async () => {
  const origRes = prisma.reservation.findFirst;
  const origBlock = prisma.blockedPeriod.findFirst;

  prisma.reservation.findFirst = async () => null;
  prisma.blockedPeriod.findFirst = async () => null;

  try {
    const clash = await findClash(new Date("2026-12-22"), new Date("2026-12-25"));
    assert.equal(clash, null);
  } finally {
    prisma.reservation.findFirst = origRes;
    prisma.blockedPeriod.findFirst = origBlock;
  }
});
