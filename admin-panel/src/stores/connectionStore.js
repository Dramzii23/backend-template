import { create } from 'zustand';

const useConnectionStore = create((set, get) => ({
  connections: [],
  currentConnection: null,

  createConnection: (config) => {
    const connection = {
      id: `conn_${Date.now()}`,
      projectName: config.projectName || '',
      framework: config.framework || 'react',
      backendUrl: config.backendUrl || 'http://localhost:3000',
      outputDir: config.outputDir || './src/api',
      generatedFiles: {},
    };
    set((state) => ({
      connections: [...state.connections, connection],
      currentConnection: connection,
    }));
  },

  generateClientCode: () => {
    // Client code generation is handled by the generators/clientCode.js module.
    // Pages call the generator functions directly and store results on the connection.
    const { currentConnection } = get();
    if (!currentConnection) return;
    // The actual generation is delegated to the page component which imports
    // the generator functions and calls set on the connection's generatedFiles.
  },

  downloadZip: async () => {
    // ZIP packaging is handled by utils/zipExport.js.
    // The page component orchestrates: generate code → createZip → downloadBlob.
    const { currentConnection } = get();
    if (!currentConnection || !Object.keys(currentConnection.generatedFiles).length) return;

    // Dynamic import to avoid bundling JSZip when not needed
    const { createZip, downloadBlob } = await import('../utils/zipExport.js');
    const blob = await createZip(currentConnection.generatedFiles);
    downloadBlob(blob, `${currentConnection.projectName || 'client-code'}.zip`);
  },
}));

export default useConnectionStore;
