const express = require("express");
const { z } = require("zod");
const prisma = require("../db");
const asyncHandler = require("../utils/asyncHandler");
const validate = require("../middleware/validate");
const { authenticateGuest } = require("../middleware/auth");
const chargePostingService = require("../services/chargePostingService");
const { getIO } = require("../services/socket");

const router = express.Router();
router.use(authenticateGuest); // every route here is for a checked-in guest, and only about their own stay

const createGuestOrderSchema = z.object({
    items: z
        .array(
            z.object({
                menuItemId: z.number().int().positive(),
                quantity: z.number().int().min(1),
                customization: z.string().trim().max(255).optional(),
            })
        )
        .min(1),
    specialNotes: z.string().trim().max(500).optional(),
    idempotencyKey: z.string().trim().max(100).optional(),
});

// GET /api/guest/stay: what the guest may see about their own booking
router.get("/stay", (req, res) => {
    const { reference, checkInDate, checkOutDate, adults, children, package: pkg, mustChangePassword } = req.reservation;
    res.json({ reference, checkInDate, checkOutDate, adults, children, package: pkg.name, mustChangePassword });
});

// GET /api/guest/menu: menu items for the guest ordering portal
router.get("/menu", asyncHandler(async (_req, res) => {
    const items = await prisma.menuItem.findMany({
        include: { category: true },
        orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
    });
    res.json({ data: items });
}));

// GET /api/guest/orders: orders placed for the currently checked-in guest's stay only
router.get("/orders", asyncHandler(async (req, res) => {
    const orders = await prisma.fnbOrder.findMany({
        where: { reservationId: req.reservation.id },
        include: {
            items: {
                include: { menuItem: true },
            },
        },
        orderBy: { createdAt: "desc" },
    });
    res.json({ data: orders });
}));

// POST /api/guest/orders: place a new F&B order for the currently checked-in guest's stay
router.post("/orders", validate(createGuestOrderSchema), asyncHandler(async (req, res) => {
    const result = await chargePostingService.postFnbCharge({
        reservationId: req.reservation.id,
        items: req.body.items,
        specialNotes: req.body.specialNotes,
        idempotencyKey: req.body.idempotencyKey,
        placedByGuest: true,
    });

    if (!result.deduplicated && result.order) {
        try {
            getIO().emit("fnb:order-created", {
                order: {
                    id: result.order.id,
                    reservationId: result.order.reservationId,
                    status: result.order.status,
                    totalCost: result.order.totalCost,
                    createdAt: result.order.createdAt,
                    items: result.order.items.map((item) => ({
                        id: item.id,
                        menuItemId: item.menuItemId,
                        quantity: item.quantity,
                        customization: item.customization,
                        menuItem: item.menuItem
                            ? { id: item.menuItem.id, name: item.menuItem.name }
                            : null,
                    })),
                },
            });
        } catch (error) {
            console.warn("F&B order event could not be emitted:", error.message);
        }
    }

    res.status(result.deduplicated ? 200 : 201).json(result);
}));

// GET /api/guest/bill: live running bill for the currently checked-in guest's own stay only
router.get("/bill", asyncHandler(async (req, res) => {
    const bill = await chargePostingService.getGuestBill(req.reservation.id);

    res.json({
        reservation: {
            reference: bill.reservation.reference,
            status: bill.reservation.status,
            checkInDate: bill.reservation.checkInDate,
            checkOutDate: bill.reservation.checkOutDate,
            nights: bill.reservation.nights,
            cabana: bill.reservation.cabana?.name || null,
            package: bill.reservation.package?.name || null,
            isFinalized: bill.reservation.isFinalized,
            invoiceNumber: bill.reservation.invoice?.invoiceNumber || null,
        },
        charges: bill.charges,
        payments: bill.payments.map(({ id, amount, method, isAdvance, paidAt, note }) => ({
            id,
            amount,
            method,
            isAdvance,
            paidAt,
            note,
        })),
        financials: bill.financials,
    });
}));

module.exports = router;