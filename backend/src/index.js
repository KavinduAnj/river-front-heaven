require("dotenv").config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error("JWT_SECRET must be set in .env and be at least 32 characters long.");
    process.exit(1);
}

const http = require("http");
const app = require("./app");
const { initializeSocket } = require("./services/socket");

const port = process.env.PORT || 4000;

// Create one HTTP server for Express and Socket.IO.
const httpServer = http.createServer(app);

// Initialize Socket.IO.
initializeSocket(httpServer);

// Start the server.
httpServer.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
});
