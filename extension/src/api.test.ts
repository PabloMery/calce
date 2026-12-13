import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, separarHabilidades } from './api'

afterEach(() => vi.unstubAllGlobals())

describe('separarHabilidades', () => {
  it('separa por comas o líneas e ignora vacíos', () => {
    expect(separarHabilidades('Java,  Spring Boot\nSQL, ,')).toEqual(['Java', 'Spring Boot', 'SQL'])
  })
})

describe('api', () => {
  it('avisa cuando el backend está apagado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin conexión')))

    await expect(api.comparar('Java')).rejects.toMatchObject({ status: 0 })
  })

  it('conserva el código de error del backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 409 })))

    await expect(api.guardarPostulacion({ titulo: 'Dev', empresa: '', url: '', texto: 'Java' }))
      .rejects.toMatchObject({ status: 409 })
  })
})
