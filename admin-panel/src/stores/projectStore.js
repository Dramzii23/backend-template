import { create } from 'zustand';
import { applyDefaults, BASE_ENTITIES, toKebabCase } from '../utils/projectSerializer';
import useEntityStore from './entityStore';
import useDockerStore from './dockerStore';
import useConnectionStore from './connectionStore';
import useApiStore from './apiStore';

const STORAGE_KEY = 'admin_projects';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(applyDefaults).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } catch {
    return [];
  }
}

function saveToStorage(projects) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (e) {
    if (e?.name === 'QuotaExceededError' || e?.code === 22) {
      console.error('localStorage quota exceeded');
    }
    throw e;
  }
}

const useProjectStore = create((set, get) => ({
  projects: [],
  activeProjectId: null,

  loadProjects: () => {
    const projects = loadFromStorage();
    set({ projects });
  },

  createProject: (name) => {
    if (!name || !name.trim()) {
      return { error: 'El nombre del proyecto no puede estar vacío' };
    }

    const project = applyDefaults({
      id: `proj_${Date.now()}`,
      name: name.trim(),
      createdAt: new Date().toISOString(),
      entities: [...BASE_ENTITIES],
      dockerConfig: null,
      connectionConfig: null,
    });

    set((state) => {
      const projects = [project, ...state.projects];
      saveToStorage(projects);
      return { projects, activeProjectId: project.id };
    });

    return project;
  },

  deleteProject: (id) => {
    set((state) => {
      const projects = state.projects.filter((p) => p.id !== id);
      saveToStorage(projects);
      return {
        projects,
        activeProjectId: state.activeProjectId === id ? null : state.activeProjectId,
      };
    });
  },

  updateProject: (id, updates) => {
    set((state) => {
      const projects = state.projects.map((p) =>
        p.id === id ? { ...p, ...updates, id: p.id } : p
      );
      saveToStorage(projects);
      return { projects };
    });
  },

  setActiveProject: (id) => {
    const { activeProjectId, projects, updateProject } = get();

    // Capture current state from the outgoing active project
    if (activeProjectId) {
      const dockerState = useDockerStore.getState();
      const connectionState = useConnectionStore.getState();

      updateProject(activeProjectId, {
        dockerConfig: { mode: dockerState.mode, frontendConfig: dockerState.frontendConfig },
        connectionConfig: connectionState.currentConnection,
      });
    }

    // Set the new active project
    set({ activeProjectId: id });

    // Load the new project's data into the other stores
    const newProject = get().projects.find((p) => p.id === id);
    if (newProject) {
      // Sync entities to entityStore
      useEntityStore.setState({ existingEntities: newProject.entities || [] });

      // Sync docker config to dockerStore
      if (newProject.dockerConfig) {
        useDockerStore.setState({
          mode: newProject.dockerConfig.mode,
          frontendConfig: newProject.dockerConfig.frontendConfig,
        });
      } else {
        useDockerStore.setState({ mode: 'backend-only', frontendConfig: null });
      }

      // Sync connection config to connectionStore
      if (newProject.connectionConfig) {
        useConnectionStore.setState({ currentConnection: newProject.connectionConfig });
      } else {
        useConnectionStore.setState({ currentConnection: null });
      }
    }

    // Reset apiStore to initial state
    useApiStore.setState({
      routes: [],
      selectedRoute: null,
      request: { params: {}, query: {}, headers: {}, body: '' },
      response: { status: null, headers: {}, body: null, time: null },
    });
  },

  clearActiveProject: () => {
    set({ activeProjectId: null });

    // Reset related stores to their default state
    useEntityStore.setState({ existingEntities: [] });
    useDockerStore.setState({ mode: 'backend-only', frontendConfig: null });
    useConnectionStore.setState({ currentConnection: null });

    // Reset apiStore to initial state
    useApiStore.setState({
      routes: [],
      selectedRoute: null,
      request: { params: {}, query: {}, headers: {}, body: '' },
      response: { status: null, headers: {}, body: null, time: null },
    });
  },

  getActiveProject: () => {
    const { projects, activeProjectId } = get();
    if (!activeProjectId) return null;
    return projects.find((p) => p.id === activeProjectId) || null;
  },

  addEntityToProject: (entitySchema) => {
    const { activeProjectId } = get();
    if (!activeProjectId) return;

    set((state) => {
      const projects = state.projects.map((p) => {
        if (p.id !== activeProjectId) return p;
        const alreadyExists = p.entities.some(
          (e) => e.entityName === entitySchema.entityName
        );
        if (alreadyExists) return p;
        return { ...p, entities: [...p.entities, entitySchema] };
      });
      saveToStorage(projects);
      return { projects };
    });
  },

  updateEntityInProject: (entityName, updatedSchema) => {
    const { activeProjectId } = get();
    if (!activeProjectId) return;
    set((state) => {
      const projects = state.projects.map((p) => {
        if (p.id !== activeProjectId) return p;
        return {
          ...p,
          entities: p.entities.map((e) =>
            e.entityName === entityName ? { ...e, ...updatedSchema } : e
          ),
        };
      });
      saveToStorage(projects);
      return { projects };
    });
  },

  removeEntityFromProject: (entityName) => {
    const { activeProjectId } = get();
    if (!activeProjectId) return;

    set((state) => {
      const projects = state.projects.map((p) => {
        if (p.id !== activeProjectId) return p;
        return {
          ...p,
          entities: p.entities.filter((e) => e.entityName !== entityName),
        };
      });
      saveToStorage(projects);
      return { projects };
    });
  },

  exportProjectAsZip: async (id) => {
    const { projects } = get();
    const project = projects.find((p) => p.id === id);
    if (!project) return;

    try {
      const { createZip, downloadBlob } = await import('../utils/zipExport.js');

      const manifest = {
        name: project.name,
        createdAt: project.createdAt,
        entities: project.entities,
        dockerConfig: project.dockerConfig,
        connectionConfig: project.connectionConfig,
      };

      const files = {
        'project.json': JSON.stringify(manifest, null, 2),
        'README.md': `# ${project.name}\n\nProyecto exportado el ${new Date().toISOString()}.\n\n## Entidades\n\n${project.entities.map((e) => `- ${e.entityName} (${e.fields.length} campos)`).join('\n')}\n`,
      };

      const blob = await createZip(files);
      downloadBlob(blob, `${toKebabCase(project.name)}.zip`);
    } catch (error) {
      console.error('Error al exportar proyecto como ZIP:', error);
      throw error;
    }
  },

  exportProjectAsJson: (id) => {
    const { projects } = get();
    const project = projects.find((p) => p.id === id);
    if (!project) return;

    const { id: _id, ...data } = project;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${toKebabCase(project.name)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  importProjectFromJson: (jsonData) => {
    if (!jsonData || !jsonData.name) {
      return { error: 'El archivo JSON debe contener un campo "name" válido' };
    }

    const project = applyDefaults({
      id: `proj_${Date.now()}`,
      name: jsonData.name,
      createdAt: jsonData.createdAt || new Date().toISOString(),
      entities: Array.isArray(jsonData.entities) && jsonData.entities.length > 0
        ? jsonData.entities
        : [...BASE_ENTITIES],
      dockerConfig: jsonData.dockerConfig || null,
      connectionConfig: jsonData.connectionConfig || null,
    });

    set((state) => {
      const projects = [project, ...state.projects];
      saveToStorage(projects);
      return { projects, activeProjectId: project.id };
    });

    return project;
  },
}));

export default useProjectStore;
