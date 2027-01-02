
const { Server } = require("socket.io");
const prisma = require("../db");
const { verifyToken } = require("./tokens");

let io;

function initializeSocket(httpServer) {
    io = new Server(httpServer, {
        cors: {
            origin: process.env.CORS_ORIGIN || "http://localhost:3000",
            methods: ["GET", "POST"],
        },
    });

    // Authenticate staff and guests before allowing connections.
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const payload = verifyToken(token);

            if (payload.type === "staff") {
                const userId = Number(payload.sub);

                if (!Number.isSafeInteger(userId) || userId <= 0) {
                    return next(new Error("Invalid staff session"));
                }

                const user = await prisma.user.findUnique({
                    where: { id: userId },
                });

                if (!user || !user.isActive) {
                    return next(new Error("Staff account is inactive"));
                }

                socket.data.user = {
                    id: user.id,
                    role: user.role,
                };

                socket.data.type = "staff";
                return next();
            }

            if (payload.type === "guest") {
                const reservationId = payload.reservationId;

                if (!Number.isSafeInteger(reservationId) || reservationId <= 0) {
                    return next(new Error("Invalid guest session"));
                }

                const reservation = await prisma.reservation.findUnique({
                    where: { id: reservationId },
                    select: {
                        id: true,
                        portalActive: true,
                    },
                });

                if (!reservation || !reservation.portalActive) {
                    return next(new Error("Guest stay is no longer active"));
                }

                socket.data.type = "guest";
                socket.data.reservationId = reservation.id;

                return next();
            }

            return next(new Error("Invalid session type"));
        } catch {
            return next(new Error("Invalid or expired authentication token"));
        }
    });

    io.on("connection", (socket) => {
        if (socket.data.type === "staff") {
            socket.join("staff");
            console.log(`Staff socket connected: ${socket.data.user.id}`);
        }

        if (socket.data.type === "guest") {
            const room = `reservation:${socket.data.reservationId}`;
            socket.join(room);
            console.log(`Guest socket connected to ${room}`);
        }

        socket.on("disconnect", () => {
            console.log("Socket disconnected");
        });
    });

    return io;
}

function getIO() {
    if (!io) {
        throw new Error("Socket.IO has not been initialized");
    }

    return io;
}

function emitReservationUpdate(reservation) {
    if (!io || !reservation) return;

    const eventData = {
        reservationId: reservation.id,
        reference: reservation.reference,
        status: reservation.status,
        checkInDate: reservation.checkInDate,
        checkOutDate: reservation.checkOutDate,
    };

    // Notify all connected staff.
    io.to("staff").emit("reservation:status-changed", eventData);

    // Notify only the guest belonging to this reservation.
    io.to(`reservation:${reservation.id}`).emit(
        "guest:reservation-updated",
        eventData
    );
}

module.exports = {
    initializeSocket,
    getIO,
    emitReservationUpdate,
};
