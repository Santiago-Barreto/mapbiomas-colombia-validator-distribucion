/**
 * Base URL del backend FastAPI.
 * Local: http://127.0.0.1:8000
 * Otros entornos: VITE_API_URL
 */
const fromEnv = (import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");

export const API_URL =
  fromEnv ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "");
