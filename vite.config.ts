import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// allowedHosts: the sandbox preview is served from a generated *.e2b.app host.
export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
});
