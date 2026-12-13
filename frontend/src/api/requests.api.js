import api from './axios';

export const requestsApi = {
  getActiveCountries: () => api.get('/api/catalog/countries'),
  getActiveCities: (countryCode) => api.get(`/api/catalog/cities?country=${countryCode}`),
  submitRequest: (data) => api.post('/api/requests', data),
  getRequestByNumber: (number) => api.get(`/api/requests/${number}`),
};
