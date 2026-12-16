import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Calce } from './Calce'

describe('Calce', () => {
  it('muestra un tramo por requisito y llena los que se cumplen', () => {
    const html = renderToStaticMarkup(<Calce resultado={{
      requisitos: ['docker', 'java', 'sql'], cumples: ['java', 'sql'], teFalta: ['docker'], cvReutilizable: null,
    }} />)

    expect(html).toContain('2 de 3')
    expect(html.match(/<span/g)).toHaveLength(3)
    expect(html.match(/class="lleno"/g)).toHaveLength(2)
  })

  it('lo explica cuando la oferta no menciona tecnologías conocidas', () => {
    const html = renderToStaticMarkup(
      <Calce resultado={{ requisitos: [], cumples: [], teFalta: [], cvReutilizable: null }} />)

    expect(html).toContain('No reconocí tecnologías')
  })
})
