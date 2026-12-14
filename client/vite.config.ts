import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The API runs on its own port. The proxy keeps same-origin requests in dev,
// so there are no CORS surprises and no hard-coded host in the client code.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
