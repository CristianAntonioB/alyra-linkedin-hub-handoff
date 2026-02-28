// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Enable with `npm run build:analyze` to generate dist/bundle-stats.html.
    (mode === 'analyze' || process.env.ANALYZE === 'true') &&
      visualizer({
        filename: 'dist/bundle-stats.html',
        template: 'treemap',
        gzipSize: true,
        brotliSize: true,
        open: false,
      }),
  ],
  build: {
    // Recharts is intentionally isolated in its own async vendor chunk; avoid noisy CI warnings.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return
          }

          // Keep heavy analytics internals isolated from the app shell and split for better caching.
          if (id.includes('victory-vendor')) {
            return 'vendor-recharts-victory'
          }

          if (id.includes('recharts')) {
            return 'vendor-recharts'
          }

          if (id.includes('@supabase/supabase-js') || id.includes('@supabase/')) {
            return 'vendor-supabase'
          }

          // File text extraction libraries — lazy-loaded only when uploading KB files.
          if (id.includes('pdfjs-dist')) {
            return 'vendor-pdfjs'
          }

          if (id.includes('mammoth')) {
            return 'vendor-mammoth'
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}))
