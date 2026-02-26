import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('pharmalink_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 — auto logout
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('pharmalink_token');
      localStorage.removeItem('pharmalink_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/update-profile', data),
  updateLocation: (lat, lng) => api.patch('/auth/update-location', { lat, lng }),
  sendOtp: () => api.post('/auth/send-otp'),
  verifyOtp: (otp) => api.post('/auth/verify-otp', { otp }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }),
};

// ─── Search ────────────────────────────────────────────────────────────────────
export const searchAPI = {
  search: (params) => api.get('/search', { params }),
  autocomplete: (q) => api.get('/search/autocomplete', { params: { q } }),
};

// ─── Products ─────────────────────────────────────────────────────────────────
export const productAPI = {
  list: (params) => api.get('/products', { params }),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.patch(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

// ─── Stockist ─────────────────────────────────────────────────────────────────
export const stockistAPI = {
  getProfile: (id) => api.get(`/stockists/${id}`),
  getMyInventory: (params) => api.get('/stockists/my/inventory', { params }),
  addToInventory: (data) => api.post('/stockists/my/inventory', data),
  updateInventory: (id, data) => api.patch(`/stockists/my/inventory/${id}`, data),
  deleteInventory: (id) => api.delete(`/stockists/my/inventory/${id}`),
  getDashboard: () => api.get('/stockists/my/dashboard'),
};

// ─── Inquiries ────────────────────────────────────────────────────────────────
export const inquiryAPI = {
  send: (data) => api.post('/inquiries', data),
  getMyInquiries: (params) => api.get('/inquiries/my', { params }),
  respond: (id, data) => api.patch(`/inquiries/${id}/respond`, data),
};

// ─── Payments ─────────────────────────────────────────────────────────────────
export const paymentAPI = {
  getPlans: () => api.get('/payments/plans'),
  createOrder: (plan) => api.post('/payments/create-order', { plan }),
  verifyPayment: (data) => api.post('/payments/verify', data),
  getSubscriptionStatus: () => api.get('/payments/subscription-status'),
};

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, { status }),
  verifyDrugLicense: (id) => api.patch(`/admin/users/${id}/verify-drug-license`),
};

// ─── Upload ───────────────────────────────────────────────────────────────────
export const uploadAPI = {
  drugLicense: (formData) => api.post('/upload/drug-license', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  profilePhoto: (formData) => api.post('/upload/profile-photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export default api;
