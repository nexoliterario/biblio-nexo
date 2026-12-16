import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/nexo-books': {
        target: 'https://nexoliterario.com',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/nexo-books/, '/assets/img/books'),
      },
    },
  },
});
