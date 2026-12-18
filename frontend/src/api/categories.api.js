import api from './axios';

export const categoriesApi = {
  getAll: (params) => api.get('/api/categories', { params }),
  getFlat: () => api.get('/api/categories/flat'),
  getById: (id) => api.get(`/api/categories/${id}`),
  getBySlug: (slug) => api.get(`/api/categories/slug/${slug}`),
  create: (data) => api.post('/api/categories', data),
  update: (id, data) => api.put(`/api/categories/${id}`, data),
  delete: (id) => api.delete(`/api/categories/${id}`),
};
