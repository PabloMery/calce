import { expect, it } from 'vitest'
import { explicar } from './VistaOferta'

it('explica cuánto menciona el CV sugerido', () => {
  expect(explicar(5, ['docker'])).toBe(
    'Menciona 4 de las 5 habilidades que pide la oferta y tienes. No menciona: docker.')
  expect(explicar(5, ['docker', 'git', 'sql'])).toContain('No menciona: docker, git y sql.')
  expect(explicar(2, [])).toBe('Menciona todo lo que pide la oferta y está en tu perfil.')
})
