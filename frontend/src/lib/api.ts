import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token on every request
apiClient.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to login on 401
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      Cookies.remove('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

// ── Auth ──────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; password: string; name?: string }) =>
    apiClient.post('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    apiClient.post('/auth/login', data).then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),
};

// ── Farms ─────────────────────────────────────────────────────────────
export const farmsApi = {
  getAll: () => apiClient.get('/farms').then((r) => r.data),
  getOne: (id: string) => apiClient.get(`/farms/${id}`).then((r) => r.data),
  create: (data: { name: string; lat: number; lng: number; description?: string }) =>
    apiClient.post('/farms', data).then((r) => r.data),
  delete: (id: string) => apiClient.delete(`/farms/${id}`).then((r) => r.data),
};

// ── Weather ───────────────────────────────────────────────────────────
export const weatherApi = {
  getForFarm: (farmId: string) =>
    apiClient.get(`/weather/${farmId}`).then((r) => r.data),
};

// ── Alerts ───────────────────────────────────────────────────────────
export const alertsApi = {
  getAll: (limit?: number) =>
    apiClient.get('/alerts', { params: { limit } }).then((r) => r.data),
  getByFarm: (farmId: string) =>
    apiClient.get(`/alerts/farm/${farmId}`).then((r) => r.data),
};

// ── Notifications ─────────────────────────────────────────────────────
export const notificationsApi = {
  getVapidKey: () => apiClient.get('/notifications/vapid-key').then((r) => r.data),
  subscribe: (subscription: PushSubscription) =>
    apiClient.post('/notifications/subscribe', subscription).then((r) => r.data),
};
