import axios from "axios";

const api = axios.create({
  // Production builds use the live API. In local dev, VITE_API_URL="" sends calls
  // to the Vite dev proxy instead (see vite.config.js).
  baseURL: import.meta.env.VITE_API_URL ?? "https://api.metaxtrader.com",
  withCredentials: true, // ✅ important for cookies & auth sync
});

// ✅ ALWAYS attach token correctly
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // ✅ THIS is the real token source

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
