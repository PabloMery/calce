import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Calce } from './Calce'

const resultado = { requisitos: ['docker', 'java', 'sql'], cumples: ['java', 'sql'], teFalta: ['docker'], sugerencia: null }
const texto = (html: string) => html.replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, '')

describe('Calce', () => {
  it('dice de cada requisito si está en el CV, si falta ahí o si no lo tienes', () => {
    const html = texto(renderToStaticMarkup(<Calce resultado={resultado} menciona={['java']} />))

    expect(html).toContain('Cumples 2 de 3')
    expect(html).toContain('java ✓ En tu CV')
    expect(html).toContain('sql + Falta en tu CV')
    expect(html).toContain('docker ✕ No la tienes')
  })

  it('sin un CV que comparar, se refiere al perfil', () => {
    expect(texto(renderToStaticMarkup(<Calce resultado={resultado} />))).toContain('java ✓ En tu perfil')
  })

  it('lo explica cuando la oferta no menciona tecnologías conocidas', () => {
    const html = renderToStaticMarkup(
      <Calce resultado={{ requisitos: [], cumples: [], teFalta: [], sugerencia: null }} />)

    expect(html).toContain('No reconocí tecnologías')
  })
})
