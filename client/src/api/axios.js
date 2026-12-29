import axios from 'axios';

// Base URL dynamically picks up VITE_API_URL in production or defaults to '/api' for Vite dev proxy
const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  // Allow a free Render service time to wake from sleep, while bounding requests.
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Intercept requests to attach Authorization header if token exists in storage
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('labpartner_token') || localStorage.getItem('labpartner_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercept responses to handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear local storage if session expired while on protected route
      const path = window.location.hash.startsWith('#/')
        ? window.location.hash.slice(1).split('?')[0]
        : window.location.pathname;
      const isAuthRoute = path === '/login' || path === '/register' || path === '/';

      if (!isAuthRoute) {
        localStorage.removeItem('labpartner_token');
        localStorage.removeItem('labpartner_user');
        sessionStorage.removeItem('labpartner_token');
        sessionStorage.removeItem('labpartner_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
