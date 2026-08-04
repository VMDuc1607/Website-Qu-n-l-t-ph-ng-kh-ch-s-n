import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Thêm interceptor để gửi token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Auth ---
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// --- Rooms (Admin) ---
export const roomAPI = {
  create: (data) => api.post('/rooms', data),
  update: (id, data) => api.put(`/rooms/${id}`, data),
  delete: (id) => api.delete(`/rooms/${id}`),
  getByHotel: (hotelId) => api.get(`/rooms/hotel/${hotelId}`),
};

// --- Stats (Admin) ---
export const statsAPI = {
  getRevenue: (period) => api.get(`/stats/revenue`, { params: { period } }),
  getOverview: () => api.get('/stats/overview'),
};

// --- Hotels ---
export const hotelAPI = {
  getAll: (params) => api.get('/hotels', { params }),
  getById: (id) => api.get(`/hotels/${id}`),
  getFeatured: () => api.get('/hotels/featured'),
  getDestinations: () => api.get('/hotels/destinations'),
};

// --- Bookings ---
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  getMyBookings: () => api.get('/bookings/my'),
  cancel: (id) => api.put(`/bookings/${id}/cancel`),
  getAll: () => api.get('/bookings/all'),
  approve: (id) => api.put(`/bookings/${id}/approve`),
  reject: (id) => api.put(`/bookings/${id}/reject`),
};

// --- Contact ---
export const contactAPI = {
  submit: (data) => api.post('/contact', data),
};

// --- Promotions ---
export const promoAPI = {
  getAll: () => api.get('/promotions'),
};

// --- Testimonials ---
export const testimonialAPI = {
  getAll: () => api.get('/testimonials'),
};

// --- VNPay ---
export const vnpayAPI = {
  createPayment: (data) => api.post('/vnpay/create-payment', data),
  queryTransaction: (data) => api.post('/vnpay/query', data),
};

// --- MoMo ---
export const momoAPI = {
  createPayment: (data) => api.post('/momo/create-payment', data),
  queryTransaction: (data) => api.post('/momo/query', data),
};

// --- Chat AI (Gemini) ---
export const chatAPI = {
  send: (message, history) => api.post('/chat', { message, history }),
};

export default api;
