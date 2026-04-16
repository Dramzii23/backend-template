import { create } from 'zustand';

const useDockerStore = create((set, get) => ({
  mode: 'backend-only',
  frontendConfig: null,
  preview: null,

  setMode: (mode) => {
    set({
      mode,
      preview: null,
      frontendConfig: mode === 'full-stack' ? { framework: '', projectDir: '', buildCommand: 'npm run build' } : null,
    });
  },

  setFrontendConfig: (config) => {
    set((state) => ({
      frontendConfig: { ...state.frontendConfig, ...config },
    }));
  },

  generatePreview: () => {
    // Docker config generation is handled by generators/dockerConfig.js.
    // The page component imports the generator functions, calls them,
    // and stores the result via set({ preview }).
    // This action is a convenience hook for pages that want to trigger
    // generation through the store.
  },

  exportZip: async () => {
    const { preview } = get();
    if (!preview) return;

    const files = {};
    if (preview.dockerfile) files['Dockerfile'] = preview.dockerfile;
    if (preview.dockerCompose) files['docker-compose.yml'] = preview.dockerCompose;
    if (preview.nginxConf) files['nginx.conf'] = preview.nginxConf;
    if (preview.envExample) files['.env.example'] = preview.envExample;

    const { createZip, downloadBlob } = await import('../utils/zipExport.js');
    const blob = await createZip(files);
    downloadBlob(blob, 'docker-config.zip');
  },
}));

export default useDockerStore;
