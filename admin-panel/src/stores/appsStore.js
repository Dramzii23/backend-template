import { create } from 'zustand';

const STORAGE_KEY = 'admin_apps';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(apps) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
  } catch (e) {
    // QuotaExceededError — caller should handle
    throw e;
  }
}

const useAppsStore = create((set, get) => ({
  apps: loadFromStorage(),
  selectedApp: null,

  loadApps: () => {
    const apps = loadFromStorage();
    set({ apps });
  },

  saveApp: (app) => {
    const entry = {
      id: app.id || `app_${Date.now()}`,
      name: app.name || 'Untitled App',
      createdAt: app.createdAt || new Date().toISOString(),
      entities: app.entities || [],
      connections: app.connections || [],
      dockerConfig: app.dockerConfig || null,
      status: app.status || 'active',
    };

    set((state) => {
      const existing = state.apps.findIndex((a) => a.id === entry.id);
      let apps;
      if (existing >= 0) {
        apps = [...state.apps];
        apps[existing] = entry;
      } else {
        apps = [entry, ...state.apps];
      }
      saveToStorage(apps);
      return { apps };
    });
  },

  deleteApp: (id) => {
    set((state) => {
      const apps = state.apps.filter((a) => a.id !== id);
      saveToStorage(apps);
      return {
        apps,
        selectedApp: state.selectedApp?.id === id ? null : state.selectedApp,
      };
    });
  },

  exportApp: (id) => {
    const { apps } = get();
    const app = apps.find((a) => a.id === id);
    if (!app) return;

    const json = JSON.stringify(app, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${app.name.replace(/\s+/g, '-').toLowerCase()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  importApp: (json) => {
    try {
      const data = typeof json === 'string' ? JSON.parse(json) : json;
      if (!data.name) throw new Error('Invalid app: missing name');

      const entry = {
        id: `app_${Date.now()}`,
        name: data.name,
        createdAt: data.createdAt || new Date().toISOString(),
        entities: data.entities || [],
        connections: data.connections || [],
        dockerConfig: data.dockerConfig || null,
        status: data.status || 'active',
      };

      set((state) => {
        const apps = [entry, ...state.apps];
        saveToStorage(apps);
        return { apps };
      });
    } catch (e) {
      throw new Error(`Failed to import app: ${e.message}`);
    }
  },

  selectApp: (id) => {
    const { apps } = get();
    const app = apps.find((a) => a.id === id) || null;
    set({ selectedApp: app });
  },
}));

export default useAppsStore;
