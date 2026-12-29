import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://127.0.0.1:8001',
      '/expenses': 'http://127.0.0.1:8001',
      '/dashboard': 'http://127.0.0.1:8001',
      '/budgets': 'http://127.0.0.1:8001',
      '/ai': 'http://127.0.0.1:8001'
    }
  }
});