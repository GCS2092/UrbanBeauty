import api from './axios';

export const bundlesApi = {
  getAll: (params) => api.get('/api/bundles', { params }),
  getById: (id) => api.get(`/api/bundles/${id}`),
  getBySlug: (slug) => api.get(`/api/bundles/slug/${slug}`),
  checkApplicable: (cartItems) => api.post('/api/bundles/check', { cartItems }),
  create: (data) => api.post('/api/bundles', data),
  update: (id, data) => api.put(`/api/bundles/${id}`, data),
  delete: (id) => api.delete(`/api/bundles/${id}`),
};
