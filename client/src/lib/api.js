import axios from 'axios';
import authStore from '@/store/authStore';

/**
 * api — configured axios instance for the SkateBase backend.
 *
 * - baseURL points to /api, which Vite proxies to the backend (localhost:3000)
   during development. In production set VITE_API_BASE to the backend origin.
 * - Automatically attaches the Bearer JWT from authStore on every request.
 */
const API_BASE = import.meta.env.VITE_API_BASE || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = authStore.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

export default api;