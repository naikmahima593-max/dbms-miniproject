// API client for Gym Management System
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('gym_auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const config = {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text || `Server returned status ${response.status}` };
    }

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('gym_auth_token');
        localStorage.removeItem('gym_admin_user');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    throw error;
  }
}

export const api = {
  // Auth
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => request('/auth/me'),

  // Dashboard
  getDashboardStats: () => request('/dashboard/stats'),

  // Members
  getMembers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/members${query ? `?${query}` : ''}`);
  },
  getMemberById: (id) => request(`/members/${id}`),
  createMember: (data) => request('/members', { method: 'POST', body: JSON.stringify(data) }),
  updateMember: (id, data) => request(`/members/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMember: (id) => request(`/members/${id}`, { method: 'DELETE' }),

  // Trainers
  getTrainers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/trainers${query ? `?${query}` : ''}`);
  },
  getTrainerById: (id) => request(`/trainers/${id}`),
  createTrainer: (data) => request('/trainers', { method: 'POST', body: JSON.stringify(data) }),
  updateTrainer: (id, data) => request(`/trainers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrainer: (id) => request(`/trainers/${id}`, { method: 'DELETE' }),

  // Plans
  getPlans: () => request('/plans'),
  getPlanById: (id) => request(`/plans/${id}`),
  createPlan: (data) => request('/plans', { method: 'POST', body: JSON.stringify(data) }),
  updatePlan: (id, data) => request(`/plans/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePlan: (id) => request(`/plans/${id}`, { method: 'DELETE' }),

  // Memberships
  getMemberships: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/memberships${query ? `?${query}` : ''}`);
  },
  getMembershipById: (id) => request(`/memberships/${id}`),
  assignMembership: (data) => request('/memberships', { method: 'POST', body: JSON.stringify(data) }),
  updateMembershipStatus: (id, status) => request(`/memberships/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteMembership: (id) => request(`/memberships/${id}`, { method: 'DELETE' }),

  // Payments
  getPayments: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/payments${query ? `?${query}` : ''}`);
  },
  getPaymentById: (id) => request(`/payments/${id}`),
  recordPayment: (data) => request('/payments', { method: 'POST', body: JSON.stringify(data) }),
  getPaymentStats: () => request('/payments/stats'),

  // Attendance
  getAttendance: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/attendance${query ? `?${query}` : ''}`);
  },
  getTodayAttendance: () => request('/attendance/today'),
  getMonthlyAttendanceSummary: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/attendance/monthly-summary${query ? `?${query}` : ''}`);
  },
  checkIn: (data) => request('/attendance/check-in', { method: 'POST', body: JSON.stringify(data) }),
  checkOut: (id, data = {}) => request(`/attendance/check-out/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAttendance: (id) => request(`/attendance/${id}`, { method: 'DELETE' }),

  // Reports & DBMS Showcase
  getViewsReport: (view) => request(`/reports/views${view ? `?view=${view}` : ''}`),
  getJoinsComparison: () => request('/reports/joins'),
  getAggregatesDemo: () => request('/reports/aggregates'),
  getSubqueriesDemo: () => request('/reports/subqueries'),
  getTriggersReport: () => request('/reports/triggers'),
  generateReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/reports/generate${query ? `?${query}` : ''}`);
  },
};

export default api;
