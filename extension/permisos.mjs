// Dirección del backend y permisos de host que salen de ella (se usa en firefox.mjs y en las pruebas)
export const DIRECCION_LOCAL = 'http://127.0.0.1:8080'

/**
 * Valida `VITE_API` y devuelve los permisos de host de cada navegador.
 * Solo se acepta https o http hacia esta misma máquina: el CV no puede viajar sin cifrar.
 * Chrome acepta el puerto en el patrón; Firefox lo ignora, así que ahí va sin puerto.
 */
export function permisosDe(valor) {
  const texto = valor === undefined || valor === '' ? DIRECCION_LOCAL : valor
  const invalida = () => new Error(
    `VITE_API="${valor}" no es válida: debe ser https://... o http://127.0.0.1[:puerto] / http://localhost[:puerto], sin ruta ni espacios. ` +
    'El CV no puede viajar sin cifrar.')
  let url
  try { url = new URL(texto) } catch { throw invalida() }
  const local = ['127.0.0.1', 'localhost'].includes(url.hostname)
  const protocoloValido = url.protocol === 'https:' || (url.protocol === 'http:' && local)
  const sinExtras = url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password
  if (texto !== texto.trim() || !protocoloValido || !sinExtras) throw invalida()
  return { chrome: `${url.origin}/*`, firefox: `${url.protocol}//${url.hostname}/*` }
}
