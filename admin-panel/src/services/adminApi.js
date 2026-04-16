import axios from 'axios';

const getBaseUrl = () => localStorage.getItem('backendUrl') || 'http://localhost:3000';

const adminApi = axios.create({
  timeout: 10000,
});

// Request interceptor: dynamic baseURL + JWT token
adminApi.interceptors.request.use((config) => {
  config.baseURL = getBaseUrl();
  const token = localStorage.getItem('jwtToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: timeout, network errors, server errors
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      return Promise.reject({ type: 'TIMEOUT', message: 'Request timed out' });
    }
    if (!error.response) {
      return Promise.reject({ type: 'NETWORK', message: 'Backend unreachable' });
    }
    return Promise.reject(error.response.data);
  }
);

export default adminApi;
