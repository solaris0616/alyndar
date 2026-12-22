import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base works on both GitHub Pages subpaths and Vercel root deployments.
  base: './',
  plugins: [react(), tailwindcss()],
});
