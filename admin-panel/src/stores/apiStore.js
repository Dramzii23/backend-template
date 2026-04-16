import { create } from 'zustand';
import adminApi from '../services/adminApi';
import axios from 'axios';

const useApiStore = create((set, get) => ({
  routes: [],
  selectedRoute: null,
  request: {
    params: {},
    query: {},
    headers: {},
    body: '',
  },
  response: {
    status: null,
    headers: {},
    body: null,
    time: null,
  },
  jwtToken: localStorage.getItem('jwtToken') || null,
  loading: false,

  loadRoutes: async () => {
    set({ loading: true });
    try {
      const res = await adminApi.get('/api/admin/routes');
      const routes = res.data.data?.routes || res.data.routes || [];
      set({ routes, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  selectRoute: (route) => {
    const { jwtToken } = get();
    const headers = {};
    if (jwtToken && route.middlewares?.includes('authMiddleware')) {
      headers['Authorization'] = `Bearer ${jwtToken}`;
    }
    set({
      selectedRoute: route,
      request: {
        params: {},
        query: {},
        headers,
        body: '',
      },
      response: { status: null, headers: {}, body: null, time: null },
    });
  },

  updateRequest: (field, value) => {
    set((state) => ({
      request: { ...state.request, [field]: value },
    }));
  },

  sendRequest: async () => {
    const { selectedRoute, request } = get();
    if (!selectedRoute) return;

    set({ loading: true, response: { status: null, headers: {}, body: null, time: null } });

    const baseUrl = localStorage.getItem('backendUrl') || 'http://localhost:3000';
    let url = selectedRoute.path;

    // Replace path params like :id with actual values
    if (request.params) {
      for (const [key, value] of Object.entries(request.params)) {
        url = url.replace(`:${key}`, encodeURIComponent(value));
      }
    }

    // Build query string
    const queryStr = new URLSearchParams(
      Object.entries(request.query || {}).filter(([, v]) => v !== '')
    ).toString();
    if (queryStr) url += `?${queryStr}`;

    const startTime = Date.now();

    try {
      const res = await axios({
        method: selectedRoute.method.toLowerCase(),
        url: `${baseUrl}${url}`,
        headers: request.headers || {},
        data: request.body ? JSON.parse(request.body) : undefined,
        timeout: 10000,
        validateStatus: () => true, // Don't throw on any status
      });

      set({
        loading: false,
        response: {
          status: res.status,
          headers: res.headers || {},
          body: res.data,
          time: Date.now() - startTime,
        },
      });
    } catch (error) {
      set({
        loading: false,
        response: {
          status: 0,
          headers: {},
          body: { error: error.message || 'Request failed' },
          time: Date.now() - startTime,
        },
      });
    }
  },

  setJwtToken: (token) => {
    if (token) {
      localStorage.setItem('jwtToken', token);
    } else {
      localStorage.removeItem('jwtToken');
    }
    set({ jwtToken: token });
  },
}));

export default useApiStore;
