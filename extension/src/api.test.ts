import { afterEach, describe, expect, it, vi } from 'vitest'
import { agregarHabilidades, enlaceSeguro, etiquetaBase, separarHabilidades } from './api'

describe('separarHabilidades', () => {
  it('separa por comas o líneas e ignora vacíos', () => {
    expect(separarHabilidades('Java,  Spring Boot\nSQL, ,')).toEqual(['Java', 'Spring Boot', 'SQL'])
  })
})

describe('agregarHabilidades', () => {
  it('suma las nuevas sin repetir', () => {
    expect(agregarHabilidades(['java'], 'Java, Figma, figma')).toEqual(['java', 'Figma'])
    expect(agregarHabilidades(['java'], '  ')).toEqual(['java'])
  })
})

describe('etiquetaBase', () => {
  it('muestra un nombre legible para cada tipo de CV', () => {
    expect(['QA', 'FULLSTACK', 'GENERAL'].map((b) => etiquetaBase(b as 'QA'))).toEqual(['QA', 'Full Stack', 'General'])
  })
})

describe('enlaceSeguro', () => {
  it('solo acepta direcciones web', () => {
    expect(enlaceSeguro('https://ejemplo.cl/1')).toBe('https://ejemplo.cl/1')
    expect(enlaceSeguro('javascript:alert(1)')).toBeNull()
    expect(enlaceSeguro(null)).toBeNull()
  })
})

describe('mensajes de conexión según la dirección del backend', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })

  it('con el backend local explican cómo encenderlo', async () => {
    const { SIN_CONEXION, BACKEND_ANTIGUO } = await import('./api')
    expect(SIN_CONEXION).toContain('docker compose up -d')
    expect(BACKEND_ANTIGUO).toContain('docker compose up -d --build')
  })

  it('con un backend en la nube no mencionan Docker', async () => {
    vi.stubEnv('VITE_API', 'https://calce-prueba.a.run.app/')
    vi.resetModules()
    const { SIN_CONEXION, BACKEND_ANTIGUO } = await import('./api')
    expect(SIN_CONEXION).toBe('No pude conectar con Calce. Revisa tu conexión a internet e inténtalo de nuevo.')
    expect(BACKEND_ANTIGUO).toBe('Esta versión de Calce quedó desactualizada. Actualiza la extensión.')
  })
})
