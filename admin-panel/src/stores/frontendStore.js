import { create } from 'zustand';
import adminApi from '../services/adminApi';
import { generateFrontendProject } from '../generators/frontendCode';

const useFrontendStore = create((set, get) => ({
  // State
  entities: [],           // Array<{ name: string, fieldCount: number, fields: Array }>
  selectedEntities: [],   // Array<string> — entity names
  generatedFiles: null,   // Record<string, string> | null
  generating: false,
  loading: false,
  error: null,

  // Actions
  loadEntities: async () => {
    set({ loading: true, error: null });
    try {
      const res = await adminApi.get('/api/admin/entities');
      const rawEntities = res.data.data?.entities || res.data.entities || [];
      set({
        entities: rawEntities.map((entry) => {
          // Handle both new format (object with name+fields) and old format (plain string)
          if (typeof entry === 'string') {
            return { name: entry, fields: [], fieldCount: 0 };
          }
          const fields = entry.fields || [];
          return { name: entry.name, fields, fieldCount: fields.length };
        }),
        loading: false,
      });
    } catch (err) {
      set({ error: 'Failed to load entities', loading: false });
    }
  },

  toggleEntity: (entityName) => {
    set((state) => {
      const selected = state.selectedEntities.includes(entityName)
        ? state.selectedEntities.filter((n) => n !== entityName)
        : [...state.selectedEntities, entityName];
      return { selectedEntities: selected };
    });
  },

  selectAll: () => {
    set((state) => ({
      selectedEntities: state.entities.map((e) => e.name),
    }));
  },

  deselectAll: () => {
    set({ selectedEntities: [] });
  },

  generate: () => {
    const { selectedEntities, entities } = get();
    if (selectedEntities.length === 0) return;

    set({ generating: true, error: null });
    try {
      const backendUrl = localStorage.getItem('backendUrl') || 'http://localhost:3000';
      const entitySchemas = selectedEntities.map((name) => {
        const entity = entities.find((e) => e.name === name);
        return { entityName: name, fields: entity?.fields || [] };
      });
      const files = generateFrontendProject(entitySchemas, { backendUrl });
      set({ generatedFiles: files, generating: false });
    } catch (err) {
      set({ error: 'Generation failed: ' + err.message, generating: false });
    }
  },

  clearPreview: () => {
    set({ generatedFiles: null });
  },
}));

export default useFrontendStore;
