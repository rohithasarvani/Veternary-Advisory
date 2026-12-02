import client from './axiosClient';

export const authApi = {
  register: (payload) => client.post('/auth/register', payload),
  login: (payload) => client.post('/auth/login', payload),
  logout: () => client.post('/auth/logout'),
  refresh: () => client.post('/auth/refresh'),
  forgotPassword: (payload) => client.post('/auth/forgot-password', payload),
  forgotPasswordVerify: (payload) => client.post('/auth/forgot-password/verify', payload),
  resetPassword: (payload) => client.post('/auth/reset-password', payload),
};

export const usersApi = {
  me: () => client.get('/users/me'),
  updateMe: (payload) => client.put('/users/me', payload),
  list: (params) => client.get('/admin/users', { params }),
  create: (payload) => client.post('/admin/users', payload),
  setRole: (mobile, role) => client.patch(`/admin/users/${mobile}/role`, { role }),
  deactivate: (mobile) => client.patch(`/admin/users/${mobile}/deactivate`),
  reactivate: (mobile) => client.patch(`/admin/users/${mobile}/reactivate`),
  delete: (mobile) => client.delete(`/admin/users/${mobile}`),
};

export const breedsApi = {
  list: (animalType) => client.get('/breeds', { params: { animal_type: animalType } }),
};

export const nutrientsApi = {
  requirements: (payload) => client.post('/nutrients/requirements', payload),
};

export const ingredientsApi = {
  list: (params) => client.get('/ingredients', { params }),
  catalog: (params) => client.get('/ingredients/catalog', { params }),
  get: (id) => client.get(`/ingredients/${id}`),
  create: (payload) => client.post('/ingredients', payload),
  update: (id, payload) => client.put(`/ingredients/${id}`, payload),
  deactivate: (id) => client.patch(`/ingredients/${id}/deactivate`),
  prices: (id) => client.get(`/ingredients/${id}/prices`),
  upsertPrice: (id, payload) => client.put(`/ingredients/${id}/prices`, payload),
  bulkUploadPrices: (payload) => client.post('/ingredients/bulk/prices', payload),
  bulkUploadIngredients: (payload) => client.post('/ingredients/bulk/ingredients', payload),
};

export const feedPlansApi = {
  optimize: (payload) => client.post('/feed-plans/optimize', payload),
  save: (payload) => client.post('/feed-plans', payload),
  list: (params) => client.get('/feed-plans', { params }),
  get: (id) => client.get(`/feed-plans/${id}`),
  remove: (id) => client.delete(`/feed-plans/${id}`),
};

export const translationsApi = {
  getAll: (params) => client.get('/translations', { params }),
  getByLang: (lang) => client.get('/translations', { params: { lang } }),
  getLanguages: () => client.get('/translations/languages'),
  addLanguage: (payload) => client.post('/translations/languages', payload),
  updateKey: (key, payload) => client.put(`/translations/${encodeURIComponent(key)}`, payload),
  createKey: (payload) => client.post('/translations', payload),
  getAdminTable: () => client.get('/translations/admin/table'),
};
