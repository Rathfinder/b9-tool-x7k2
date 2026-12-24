import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// 使用相對路徑 './' 或環境變數 VITE_BASE_PATH，方便直接部署到任意 GitHub Pages 專案路徑
// 例如若推送到 https://<user>.github.io/baseball9-dashboard/，可直接設定 VITE_BASE_PATH=/baseball9-dashboard/ 或維持 './'
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
