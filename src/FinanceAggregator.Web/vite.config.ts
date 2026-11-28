import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  envDir: '../../',
  resolve: {
    // Ensure `@` path aliases resolve properly during CI/CD compilation
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    // Ensure target directory aligns with your SWA workflow output_location: "dist"
    outDir: 'dist',
    assetsDir: 'assets',
    // Generate clean manifest for static asset linking
    manifest: true,
    sourcemap: false,
    // This solves the ff. warning during build:
    // (!) Some chunks are larger than 500 kB after minification. Consider:
    // - Using dynamic import() to code-split the application
    // - Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
    // - Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return id.toString().split('node_modules/')[1].split('/')[0].toString();
          }
        }
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    port: 3000, // Force the port to 3000
    strictPort: true, // If 3000 is taken, fail instead of picking a random port
  }
});
