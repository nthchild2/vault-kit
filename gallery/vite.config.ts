import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The gallery runs on this computer only, from the kit's source.
export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5199, fs: { allow: ['..'] } },
});
