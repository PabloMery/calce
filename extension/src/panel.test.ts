import { describe, expect, it } from 'vitest'
import css from './panel.css?raw'

type Paleta = Record<string, string>

const variables = (bloque: string): Paleta =>
  Object.fromEntries([...bloque.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]))

const [bloqueClaro, bloqueOscuro = ''] = css.split('@media (prefers-color-scheme: dark)')
const claro = variables(bloqueClaro)
const oscuro = { ...claro, ...variables(bloqueOscuro) }

/** Fórmula de contraste de WCAG 2: va de 1 (iguales) a 21 (negro sobre blanco). */
function contraste(a: string, b: string) {
  const [mayor, menor] = [a, b].map((hex) => {
    const [r, g, azul] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * azul
  }).sort((x, y) => y - x)
  return (mayor + 0.05) / (menor + 0.05)
}

const TEXTOS = [
  ['texto', 'fondo'], ['texto', 'superficie'], ['texto', 'ok-fondo'], ['texto', 'error-fondo'], ['texto', 'pieza'], ['texto', 'acento-fondo'], ['texto', 'aviso-fondo'],
  ['texto-suave', 'fondo'], ['texto-suave', 'superficie'],
  ['primario', 'fondo'], ['primario', 'superficie'], ['sobre-primario', 'primario'], ['sobre-acento', 'acento'],
  ['ok', 'ok-fondo'], ['aviso', 'aviso-fondo'], ['error', 'error-fondo'], ['aviso', 'fondo'], ['error', 'fondo'],
]
const CONTROLES = [['borde', 'fondo'], ['borde', 'superficie'], ['ok', 'fondo']]

describe.each([['claro', claro], ['oscuro', oscuro]])('contraste AA en modo %s', (_, paleta) => {
  it.each(TEXTOS)('texto: %s sobre %s', (a, b) => {
    expect(contraste(paleta[a], paleta[b])).toBeGreaterThanOrEqual(4.5)
  })
  it.each(CONTROLES)('control: %s sobre %s', (a, b) => {
    expect(contraste(paleta[a], paleta[b])).toBeGreaterThanOrEqual(3)
  })
})
