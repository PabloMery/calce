import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // sin esto Vitest entrega panel.css vacío y no se puede revisar el contraste
  test: { css: true },
  build: {
    rollupOptions: {
      input: { panel: 'panel.html', editor: 'editor.html', background: 'src/background.ts' },
      // el manifest necesita un nombre fijo para el service worker
      output: { entryFileNames: '[name].js' },
    },
  },
})
