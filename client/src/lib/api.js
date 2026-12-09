import axios from "axios";
import useAuthStore from "@/store/authStore";

// In development Vite proxies /api to the backend. In production set VITE_API_BASE.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || "/api",
});

api.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or revoked token signs the user out instead of leaving a broken session.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { token, logout } = useAuthStore.getState();
    if (error.response?.status === 401 && token && error.config?.headers?.Authorization) {
      logout();
    }
    return Promise.reject(error);
  },
);

/** Human-readable message from an axios error. */
export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.message || fallback;
}

export default api;
