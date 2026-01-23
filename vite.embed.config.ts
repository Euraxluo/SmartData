import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': '"production"'
  },
  build: {
    outDir: 'dist-embed',
    lib: {
      entry: path.resolve(__dirname, 'embed.tsx'),
      name: 'LogisticsAI',
      fileName: (format) => `embed.js`, // We'll just use one name
      formats: ['umd'] // UMD allows <script src="...">
    },
    rollupOptions: {
      // Bundle React and ReactDOM to ensure it works on non-React pages
      external: [],
      output: {
        globals: {}
      }
    },
    cssCodeSplit: false // Force single CSS file
  }
});
