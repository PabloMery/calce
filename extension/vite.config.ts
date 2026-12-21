import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { permisosDe } from './permisos.mjs'

export default defineConfig(({ command, mode }) => {
  // una dirección inválida detiene la compilación antes de escribir nada en dist/
  if (command === 'build') permisosDe(loadEnv(mode, process.cwd(), 'VITE_').VITE_API)
  return {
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
  }
})
