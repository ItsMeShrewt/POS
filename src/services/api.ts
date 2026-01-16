import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Products API
export const productsAPI = {
  getAll: () => apiClient.get('/products'),
  getById: (id: number) => apiClient.get(`/products/${id}`),
  create: (data: any) => apiClient.post('/products', data),
  update: (id: number, data: any) => apiClient.put(`/products/${id}`, data),
  delete: (id: number) => apiClient.delete(`/products/${id}`),
};

// Inventory API
export const inventoryAPI = {
  getAll: () => apiClient.get('/inventories'),
  getById: (id: number) => apiClient.get(`/inventories/${id}`),
  create: (data: any) => apiClient.post('/inventories', data),
  update: (id: number, data: any) => apiClient.put(`/inventories/${id}`, data),
  delete: (id: number) => apiClient.delete(`/inventories/${id}`),
  getByProductId: (productId: number) => apiClient.get(`/inventories?product_id=${productId}`),
};

// Sales API
export const salesAPI = {
  getAll: () => apiClient.get('/sales'),
  create: (data: any) => apiClient.post('/sales', data),
};

// Sales Items API
export const saleItemsAPI = {
  getAll: () => apiClient.get('/sale-items'),
  getBySaleId: (saleId: number) => apiClient.get(`/sale-items?sale_id=${saleId}`),
  create: (data: any) => apiClient.post('/sale-items', data),
};
