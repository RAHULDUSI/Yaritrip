import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8082/api",
  timeout: 30000,
});

// REQUEST INTERCEPTOR — attach JWT token (skip public auth endpoints)
api.interceptors.request.use(
  (config) => {
    const url = config.url || "";
    const isPublicAuth =
      url.includes("/auth/login") ||
      url.includes("/auth/register");

    const token = localStorage.getItem("token");
    if (token && !isPublicAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// RESPONSE INTERCEPTOR — handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";

    // Don't redirect for auth endpoints (login, register)
    const isAuthRequest = requestUrl.includes("/auth/");

    if (status === 401 && !isAuthRequest) {
      console.warn("Unauthorized - Redirecting to login");
      localStorage.removeItem("token");
      window.location.href = "/login";
    }

    if (status === 403) {
      console.error("Forbidden - Admin access required");
    }

    return Promise.reject(error);
  }
);

export default api;
