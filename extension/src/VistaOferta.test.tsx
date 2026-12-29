import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { VistaOferta, explicar } from './VistaOferta'

it('explica cuánto menciona el CV sugerido', () => {
  expect(explicar(5, ['docker'])).toBe(
    'Menciona 4 de las 5 habilidades que pide la oferta y tienes. No menciona: docker.')
  expect(explicar(5, ['docker', 'git', 'sql'])).toContain('No menciona: docker, git y sql.')
  expect(explicar(2, [])).toBe('Menciona todo lo que pide la oferta y está en tu perfil.')
})

it('muestra un giro mientras compara, oculto para el lector de pantalla', () => {
  const html = renderToStaticMarkup(<VistaOferta oferta={{ texto: 'x', url: '', titulo: '' }} version={0}
    cvs={[]} alComparar={() => {}} alGuardar={() => {}} />)

  expect(html).toContain('class="giro" aria-hidden="true"')
  expect(html).toContain('Comparando…')
})
