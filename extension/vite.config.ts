import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: { panel: 'panel.html', background: 'src/background.ts' },
      // el manifest necesita un nombre fijo para el service worker
      output: { entryFileNames: '[name].js' },
    },
  },
})
