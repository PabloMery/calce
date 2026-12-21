import { describe, expect, it } from 'vitest'
import { permisosDe } from './permisos.mjs'

describe('permisosDe', () => {
  it('sin dirección usa la local de hoy', () => {
    const hoy = { chrome: 'http://127.0.0.1:8080/*', firefox: 'http://127.0.0.1/*' }
    expect(permisosDe(undefined)).toEqual(hoy)
    expect(permisosDe('')).toEqual(hoy)
  })

  it('acepta https remoto, con o sin barra final', () => {
    const esperado = { chrome: 'https://calce-xyz.a.run.app/*', firefox: 'https://calce-xyz.a.run.app/*' }
    expect(permisosDe('https://calce-xyz.a.run.app')).toEqual(esperado)
    expect(permisosDe('https://calce-xyz.a.run.app/')).toEqual(esperado)
  })

  it('acepta un puerto local: Chrome lo conserva y Firefox no', () => {
    expect(permisosDe('http://localhost:9090')).toEqual({ chrome: 'http://localhost:9090/*', firefox: 'http://localhost/*' })
    expect(permisosDe('http://127.0.0.1')).toEqual({ chrome: 'http://127.0.0.1/*', firefox: 'http://127.0.0.1/*' })
  })

  it.each([
    'http://calce-xyz.a.run.app', // http remoto
    'https://calce-xyz.a.run.app/api', // con ruta
    'https://calce-xyz.a.run.app?x=1',
    'https://usuario@calce-xyz.a.run.app',
    '   ', // solo espacios
    ' https://calce-xyz.a.run.app',
    'calce-xyz.a.run.app', // sin protocolo
    'ftp://127.0.0.1',
    'http://127.0.0.1.evil.com',
  ])('rechaza %j', (valor) => {
    expect(() => permisosDe(valor)).toThrow(/no es válida/)
  })
})
