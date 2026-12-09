import axios from "axios";
import baseUrl from "../constants/baseUrl";
import useAuth from "../stores/useAuth";

// Axios instance: semua request ke API lewat sini, token otomatis ditambahkan
const api = axios.create({
  baseURL: baseUrl,
});

api.interceptors.request.use((config) => {
  const { token } = useAuth.getState();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or revoked token signs the user out instead of leaving a broken session.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { token, logout } = useAuth.getState();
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
