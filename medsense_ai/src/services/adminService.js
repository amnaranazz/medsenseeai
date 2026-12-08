// src/services/adminService.js
import axios from 'axios';

// Use relative path for API calls (Vite proxy will handle routing to backend)
const API_BASE_URL = '/api';

// Get auth token from admin session in sessionStorage
const getAuthToken = () => {
  const adminSession = sessionStorage.getItem('medsense_admin_session');
  if (adminSession) {
    try {
      const parsed = JSON.parse(adminSession);
      return parsed.token;
    } catch (e) {
      return null;
    }
  }
  return null;
};

// Create axios instance with auth header
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const adminService = {
  /**
   * PHARMACIST APPROVAL APIs
   */
  
  // Get pending pharmacist approvals
  getPendingPharmacists: async () => {
    const response = await api.get('/admin/pharmacists/pending');
    return response.data;
  },

  // Get all pharmacists with optional status filter
  getAllPharmacists: async (status = 'all') => {
    const response = await api.get(`/admin/pharmacists?status=${status}`);
    return response.data;
  },

  // Approve a pharmacist
  approvePharmacist: async (pharmacistId) => {
    const response = await api.post(`/admin/pharmacists/${pharmacistId}/approve`);
    return response.data;
  },

  // Reject a pharmacist
  rejectPharmacist: async (pharmacistId, reason = '') => {
    const response = await api.post(`/admin/pharmacists/${pharmacistId}/reject`, {
      reason,
    });
    return response.data;
  },

  // Revoke pharmacist approval
  revokePharmacist: async (pharmacistId, reason = '') => {
    const response = await api.post(`/admin/pharmacists/${pharmacistId}/revoke`, {
      reason,
    });
    return response.data;
  },

  /**
   * BILLING & REVENUE APIs
   */
  
  // Get billing statistics
  getBillingStats: async (startDate = null, endDate = null) => {
    let url = '/admin/billing/stats';
    if (startDate && endDate) {
      url += `?startDate=${startDate}&endDate=${endDate}`;
    }
    const response = await api.get(url);
    return response.data;
  },

  /**
   * PROFIT ANALYTICS APIs
   */
  
  // Get profit statistics
  getProfitStats: async (startDate = null, endDate = null) => {
    let url = '/admin/profit/stats';
    if (startDate && endDate) {
      url += `?startDate=${startDate}&endDate=${endDate}`;
    }
    const response = await api.get(url);
    return response.data;
  },

  /**
   * DASHBOARD APIs
   */
  
  // Get dashboard overview
  getDashboard: async () => {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  /**
   * USER MANAGEMENT APIs
   */
  
  // Get all users
  getAllUsers: async (role = null, status = null) => {
    let url = '/admin/users?';
    if (role) url += `role=${role}&`;
    if (status) url += `status=${status}`;
    const response = await api.get(url);
    return response.data;
  },

  // Update user role
  updateUserRole: async (userId, newRole) => {
    const response = await api.put(`/admin/users/${userId}/role`, {
      role: newRole,
    });
    return response.data;
  },

  // Toggle user active status
  toggleUserStatus: async (userId) => {
    const response = await api.put(`/admin/users/${userId}/toggle-status`);
    return response.data;
  },
};

export default adminService;

