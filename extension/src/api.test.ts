import { describe, expect, it } from 'vitest'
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
