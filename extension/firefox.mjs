// Copia la compilación de Chrome y adapta el manifest para Firefox
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'
import { permisosDe } from './permisos.mjs'

// la misma dirección que lee src/api.ts; si no es válida, la compilación se detiene
const permisos = permisosDe(loadEnv('production', process.cwd(), 'VITE_').VITE_API)

rmSync('dist-firefox', { recursive: true, force: true })
cpSync('dist', 'dist-firefox', { recursive: true })

const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'))
manifest.host_permissions = [permisos.chrome]
writeFileSync('dist/manifest.json', JSON.stringify(manifest, null, 2))
delete manifest.minimum_chrome_version
delete manifest.side_panel
manifest.permissions = manifest.permissions.filter((p) => p !== 'sidePanel')
manifest.background = { scripts: ['background.js'], type: 'module' }
manifest.sidebar_action = { default_panel: 'panel.html', default_title: manifest.name, default_icon: manifest.icons }
// Firefox ignora los patrones que llevan puerto, y la extensión queda sin permiso
manifest.host_permissions = [permisos.firefox]
// sin esto Firefox convierte http://127.0.0.1 en https y no llega al backend
manifest.content_security_policy = { extension_pages: "script-src 'self'" }
manifest.browser_specific_settings = {
  gecko: {
    id: 'calce@pablomery',
    strict_min_version: '128.0',
    // el CV y el texto de la oferta salen del navegador hacia el backend, aunque no los guarde
    data_collection_permissions: { required: ['personallyIdentifyingInfo', 'websiteContent'] },
  },
}
writeFileSync('dist-firefox/manifest.json', JSON.stringify(manifest, null, 2))
