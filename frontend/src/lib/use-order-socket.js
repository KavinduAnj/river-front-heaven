"use client";
import { useEffect, useRef, useState } from "react";
import { connectSocket } from "./socket";

/**
 * Subscribes a staff screen to T27 live F&B order events with reconnect/resync support.
 *
 * Events handled:
 * - `fnb:order-created` -> `onOrderCreated(payload)`
 * - `fnb:order-status-changed` -> `onOrderStatusChanged(payload)`
 * - `connect` after a disconnect -> `onReconnect()` to resync missed events
 *
 * @param {{
 *   enabled?: boolean,
 *   onOrderCreated?: (payload: any) => void,
 *   onOrderStatusChanged?: (payload: any) => void,
 *   onReconnect?: () => void,
 * }} options
 * @returns {{ status: "connecting" | "connected" | "disconnected" | "error" | "offline", error: string }}
 */
export function useOrderSocket({
  enabled = true,
  onOrderCreated,
  onOrderStatusChanged,
  onReconnect,
} = {}) {
  const [status, setStatus] = useState(enabled ? "connecting" : "offline");
  const [error, setError] = useState("");
  const hadConnectedOnceRef = useRef(false);

  const createdRef = useRef(onOrderCreated);
  const statusChangedRef = useRef(onOrderStatusChanged);
  const reconnectRef = useRef(onReconnect);

  useEffect(() => {
    createdRef.current = onOrderCreated;
    statusChangedRef.current = onOrderStatusChanged;
    reconnectRef.current = onReconnect;
  }, [onOrderCreated, onOrderStatusChanged, onReconnect]);

  useEffect(() => {
    if (!enabled) {
      queueMicrotask(() => {
        setStatus("offline");
        setError("");
      });
      return;
    }

    const socket = connectSocket();
    if (!socket) {
      queueMicrotask(() => {
        setStatus("offline");
        setError("");
      });
      return;
    }

    if (socket.connected) {
      hadConnectedOnceRef.current = true;
      queueMicrotask(() => {
        setStatus("connected");
        setError("");
      });
    } else {
      queueMicrotask(() => setStatus("connecting"));
    }

    const handleConnect = () => {
      const isReconnect = hadConnectedOnceRef.current;
      hadConnectedOnceRef.current = true;
      setStatus("connected");
      setError("");
      if (isReconnect) {
        reconnectRef.current?.();
      }
    };

    const handleDisconnect = () => {
      setStatus("disconnected");
    };

    const handleConnectError = (err) => {
      setStatus("error");
      setError(err?.message || "Live updates unavailable.");
    };

    const handleOrderCreated = (payload) => {
      createdRef.current?.(payload);
    };

    const handleOrderStatusChanged = (payload) => {
      statusChangedRef.current?.(payload);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("fnb:order-created", handleOrderCreated);
    socket.on("fnb:order-status-changed", handleOrderStatusChanged);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("fnb:order-created", handleOrderCreated);
      socket.off("fnb:order-status-changed", handleOrderStatusChanged);
    };
  }, [enabled]);

  return { status, error };
}
