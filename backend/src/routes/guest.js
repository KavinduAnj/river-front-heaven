const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const { authenticateGuest } = require("../middleware/auth");
const chargePostingService = require("../services/chargePostingService");

const router = express.Router();
router.use(authenticateGuest); // every route here is for a checked-in guest, and only about their own stay

// GET /api/guest/stay: what the guest may see about their own booking
router.get("/stay", (req, res) => {
    const { reference, checkInDate, checkOutDate, adults, children, package: pkg, mustChangePassword } = req.reservation;
    res.json({ reference, checkInDate, checkOutDate, adults, children, package: pkg.name, mustChangePassword });
});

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