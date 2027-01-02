import { io } from "socket.io-client";
import { getToken, getGuestToken } from "./api";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:4000";

// Separate connections prevent staff and guest tokens from being mixed.
let socket;
let guestSocket;

// Staff socket connection.
export function connectSocket() {
  const token = getToken();

  if (!token) {
    return null;
  }

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.auth = { token };
    socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    autoConnect: false,
    auth: { token },
  });

  socket.connect();

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Guest socket connection.
export function connectGuestSocket() {
  const token = getGuestToken();

  if (!token) {
    return null;
  }

  if (guestSocket?.connected) {
    return guestSocket;
  }

  if (guestSocket) {
    guestSocket.auth = { token };
    guestSocket.connect();
    return guestSocket;
  }

  guestSocket = io(SOCKET_URL, {
    autoConnect: false,
    auth: { token },
  });

  guestSocket.connect();

  return guestSocket;
}

export function getGuestSocket() {
  return guestSocket;
}

export function disconnectGuestSocket() {
  if (guestSocket) {
    guestSocket.disconnect();
    guestSocket = null;
  }
}