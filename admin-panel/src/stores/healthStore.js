import { create } from 'zustand';
import adminApi from '../services/adminApi';

const useHealthStore = create((set, get) => ({
  status: 'checking',
  uptime: null,
  mongoStatus: null,
  serverTime: null,
  backendUrl: localStorage.getItem('backendUrl') || 'http://localhost:3000',
  entityCount: 0,
  endpointCount: 0,
  appCount: 0,
  _intervalId: null,

  checkHealth: async () => {
    set({ status: 'checking' });
    try {
      const res = await adminApi.get('/health');
      const data = res.data.data || res.data;
      const apps = JSON.parse(localStorage.getItem('admin_apps') || '[]');
      set({
        status: 'online',
        uptime: data.uptime ?? null,
        mongoStatus: data.mongodb ?? null,
        serverTime: data.timestamp ?? null,
        entityCount: Array.isArray(data.entities) ? data.entities.length : 0,
        endpointCount: data.endpointCount ?? 0,
        appCount: apps.length,
      });
    } catch {
      set({ status: 'offline' });
    }
  },

  setBackendUrl: (url) => {
    localStorage.setItem('backendUrl', url);
    set({ backendUrl: url });
  },

  startPolling: () => {
    const { _intervalId } = get();
    if (_intervalId) return;
    const id = setInterval(() => {
      get().checkHealth();
    }, 30000);
    set({ _intervalId: id });
  },

  stopPolling: () => {
    const { _intervalId } = get();
    if (_intervalId) {
      clearInterval(_intervalId);
      set({ _intervalId: null });
    }
  },
}));

export default useHealthStore;
