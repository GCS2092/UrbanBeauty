import api from './axios';

export const geoApi = {
  overview: () => api.get('/api/admin/geo/overview').then((r) => r.data),
  detect: () => api.get('/api/admin/geo/detect').then((r) => r.data),
  products: (params) => api.get('/api/admin/geo/products', { params }).then((r) => r.data),
  product: (id) => api.get(`/api/admin/geo/products/${id}`).then((r) => r.data),
  save: (id, countryCodes) => api.put(`/api/admin/geo/products/${id}`, { countryCodes }),
  visibility: (productIds, isActive) => api.put('/api/admin/geo/visibility', { productIds, isActive }),
  block: (productIds, countryCodes) => api.put('/api/admin/geo/block', { productIds, countryCodes }),
  bulk: (body) => api.put('/api/admin/geo/bulk', body).then((r) => r.data),
};