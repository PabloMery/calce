import { afterEach, describe, expect, it, vi } from 'vitest'
import { agregarHabilidades, api, enlaceSeguro, etiquetaBase, separarHabilidades } from './api'

afterEach(() => vi.unstubAllGlobals())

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

describe('api', () => {
  it('avisa cuando el backend está apagado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin conexión')))

    await expect(api.comparar({ texto: 'Java', titulo: '' })).rejects.toMatchObject({ status: 0 })
  })

  it('no confunde un backend antiguo con que ningún CV sirva', async () => {
    const responder = (cuerpo: object) =>
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(cuerpo))))

    responder({ requisitos: [], cumples: [], teFalta: [], cvReutilizable: 3 })
    await expect(api.comparar({ texto: 'Java', titulo: '' })).rejects.toThrow('versión anterior')
    responder({ requisitos: [], cumples: [], teFalta: [], sugerencia: null })
    await expect(api.comparar({ texto: 'Java', titulo: '' })).resolves.toMatchObject({ sugerencia: null })
  })

  it('muestra el motivo que da el backend', async () => {
    const cuerpo = JSON.stringify({ detail: 'La postulación ya fue enviada' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(cuerpo, { status: 409 })))

    await expect(api.enviar(1, 2)).rejects.toThrow('La postulación ya fue enviada')
  })

  it('conserva el código de error del backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 409 })))

    await expect(api.guardarPostulacion({ titulo: 'Dev', empresa: '', url: '', texto: 'Java' }))
      .rejects.toMatchObject({ status: 409 })
  })
})
