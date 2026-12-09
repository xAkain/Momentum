import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Bind on all interfaces so sandbox previews and LAN devices work.
    host: true,
    port: 5173,
    // Hosted dev previews (e.g. *.e2b.app) are forwarded from another origin,
    // so Vite's host allowlist has to accept them.
    allowedHosts: true,
  },
  preview: {
    host: true,
    allowedHosts: true,
  },
});
