import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let failedQueue = [];
let onAuthFailure = null;

export function setOnAuthFailure(handler) {
  onAuthFailure = handler;
}

export function getApiErrorMessage(err, fallback = "Something went wrong") {
  if (err?.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }
  if (!err?.response) {
    return "Network error. Please check your connection.";
  }
  return err.response?.data?.error || err.response?.data?.message || fallback;
}

function processQueue(error) {
  const queue = failedQueue;
  failedQueue = [];
  for (const { resolve, reject } of queue) {
    if (error) reject(error);
    else resolve();
  }
}

const SKIP_REFRESH_PATHS = [
  "/auth/login",
  "/auth/refresh",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/reset-password",
  "/auth/send-otp",
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const requestUrl = original?.url || "";
    const shouldSkip = SKIP_REFRESH_PATHS.some((p) => requestUrl.includes(p));

    if (error.response?.status === 401 && original && !original._retry && !shouldSkip) {
      original._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: () => resolve(api(original)),
            reject,
          });
        });
      }

      isRefreshing = true;
      try {
        await api.post("/auth/refresh");
        processQueue(null);
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError);
        if (typeof onAuthFailure === "function") {
          onAuthFailure();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
