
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

    // Authenticate staff before allowing a Socket.IO connection.
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const payload = verifyToken(token);

            // Only staff tokens are allowed.
            if (payload.type !== "staff" || !payload.sub) {
                return next(new Error("Invalid staff session"));
            }

            // Confirm that the staff account still exists and is active.
            const user = await prisma.user.findUnique({
                where: { id: Number(payload.sub) },
            });

            if (!user || !user.isActive) {
                return next(new Error("Staff account is inactive"));
            }

            // Store only the information needed by socket handlers.
            socket.data.user = {
                id: user.id,
                role: user.role,
            };

            next();
        } catch {
            next(new Error("Invalid or expired authentication token"));
        }
    });

    io.on("connection", (socket) => {
        console.log(`Staff socket connected: ${socket.data.user.id}`);

        socket.on("disconnect", () => {
            console.log(`Staff socket disconnected: ${socket.data.user.id}`);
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

module.exports = { initializeSocket, getIO };
