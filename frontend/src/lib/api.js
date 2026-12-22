const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const TOKEN_KEY = "rfh_token";
const GUEST_TOKEN_KEY = "rfh_guest_token";

export const getToken = () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY));
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const getGuestToken = () => (typeof window === "undefined" ? null : localStorage.getItem(GUEST_TOKEN_KEY));
export const setGuestToken = (token) => localStorage.setItem(GUEST_TOKEN_KEY, token);
export const clearGuestToken = () => localStorage.removeItem(GUEST_TOKEN_KEY);

async function request(path, { method = "GET", body, token, onUnauthorized } = {}) {
  const res = await fetch(API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) {
      onUnauthorized();
    }
    const err = new Error(data?.error || "Something went wrong");
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return data;
}

// Calls the backend with the staff login token and returns the JSON.
// On failure it throws an Error with .status and .code (see the API specification).
export function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  return request(path, {
    method,
    body,
    token,
    onUnauthorized: () => {
      if (!path.startsWith("/auth/staff/login")) {
        clearToken();
        // A full page load is intended here: it also resets all page state
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/staff/login";
      }
    },
  });
}

// Calls the backend with the guest portal token and returns the JSON.
export function guestApi(path, { method = "GET", body } = {}) {
  const token = getGuestToken();
  return request(path, {
    method,
    body,
    token,
    onUnauthorized: () => {
      if (!path.startsWith("/auth/guest/login")) {
        clearGuestToken();
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/guest/login";
      }
    },
  });
}
