import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Cv, Postulacion } from './api'
import { MisCv } from './MisCv'

const cv = (id: number, desactualizado: boolean): Cv => ({ id, base: 'QA', adaptado: false, nombre: null, cubre: ['java'], desactualizado })
const enviadaCon = (cvId: number): Postulacion => ({
  id: 1, titulo: 'Dev', empresa: null, url: null, enviadaEn: null, estado: 'ENVIADA', cvId,
})
const dibujar = (cvs: Cv[], postulaciones: Postulacion[]) => renderToStaticMarkup(
  <MisCv cvs={cvs} postulaciones={postulaciones} sugerido={null} alBorrar={() => {}} />)

describe('borrar CV desactualizados', () => {
  it('cuenta solo los que ninguna postulación usa', () => {
    const html = dibujar([cv(1, true), cv(2, true), cv(3, false)], [enviadaCon(1)])

    expect(html).toContain('Borrar 1 sin usar')
    expect(html).toContain('se conservan')
  })

  it('no ofrece borrar si no sobra ninguno', () => {
    expect(dibujar([cv(1, true), cv(3, false)], [enviadaCon(1)])).not.toContain('Borrar')
    expect(dibujar([cv(3, false)], [])).not.toContain('Borrar')
  })
})
