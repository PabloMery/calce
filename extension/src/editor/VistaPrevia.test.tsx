// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, ErrorApi, type ContenidoCv } from '../api'
import { VistaPrevia } from './VistaPrevia'

const contenido: ContenidoCv = { nombre: 'Ana', titulo: 'Dev', contacto: [], secciones: [] }
const respuesta = (html: string) => ({ html, menciona: [], fueraDelPerfil: [] })
const alMencionar = vi.fn()
const ritmoDe = vi.hoisted(() => ({ valor: null as null | { limite: number; restantes: number; reinicio: number } }))

vi.mock('../api', async (original) => ({ ...(await original<typeof import('../api')>()), ritmo: () => ritmoDe.valor }))

// de a un segundo: React deja los efectos para después de cada paso, así que un salto grande se salta ticks
const avanzar = async (ms: number) => { for (let t = 0; t < ms; t += 1000) await act(() => vi.advanceTimersByTimeAsync(1000)) }

beforeEach(() => { vi.useFakeTimers(); ritmoDe.valor = null })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers() })

it('con 429 conserva la vista, avisa con la cuenta regresiva y reintenta sola', async () => {
  const pedir = vi.spyOn(api, 'vistaPrevia')
    .mockResolvedValueOnce(respuesta('<p>primera</p>'))
    .mockRejectedValueOnce(new ErrorApi(429, 'x', 3))
    .mockResolvedValue(respuesta('<p>nueva</p>'))
  const { rerender } = render(<VistaPrevia contenido={contenido} alMencionar={alMencionar} />)
  await avanzar(1000)
  expect(document.querySelector('iframe')?.getAttribute('srcdoc')).toBe('<p>primera</p>')

  rerender(<VistaPrevia contenido={{ ...contenido, titulo: 'QA' }} alMencionar={alMencionar} />)
  await avanzar(1000)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByRole('status').textContent).toContain('Vista previa en pausa: hasta 300 actualizaciones por minuto. Se reanuda sola en 3 s')
  expect(document.querySelector('iframe')?.getAttribute('srcdoc')).toBe('<p>primera</p>')

  // lo que se escribe durante la pausa no se pide hasta que termina
  rerender(<VistaPrevia contenido={{ ...contenido, titulo: 'QA 2' }} alMencionar={alMencionar} />)
  await avanzar(2000)
  expect(screen.getByRole('status').textContent).toMatch(/en [12] s/) // la cuenta baja de a un segundo
  expect(pedir).toHaveBeenCalledTimes(2)

  await avanzar(4000)
  expect(pedir).toHaveBeenCalledTimes(3)
  expect(pedir).toHaveBeenLastCalledWith(expect.objectContaining({ titulo: 'QA 2' }))
  expect(screen.queryByRole('status')).toBeNull()
  expect(document.querySelector('iframe')?.getAttribute('srcdoc')).toBe('<p>nueva</p>')
})

it('avisa antes de llegar al tope y deja de avisar cuando vuelve a subir', async () => {
  vi.spyOn(api, 'vistaPrevia').mockResolvedValue(respuesta(''))
  ritmoDe.valor = { limite: 300, restantes: 60, reinicio: 20 }
  const { rerender } = render(<VistaPrevia contenido={contenido} alMencionar={alMencionar} />)
  await avanzar(1000)
  expect(screen.getByRole('status').textContent).toContain('Vas rápido: quedan 60 actualizaciones de la vista previa en este minuto.')

  ritmoDe.valor = { limite: 300, restantes: 61, reinicio: 20 }
  rerender(<VistaPrevia contenido={{ ...contenido, titulo: 'QA' }} alMencionar={alMencionar} />)
  await avanzar(1000)
  expect(screen.queryByRole('status')).toBeNull()
})

it('otros errores se muestran como error, igual que antes', async () => {
  vi.spyOn(api, 'vistaPrevia').mockRejectedValue(new ErrorApi(500, 'falló'))
  render(<VistaPrevia contenido={contenido} alMencionar={alMencionar} />)
  await avanzar(1000)
  expect(screen.getByRole('alert').textContent).toContain('falló')
  expect(screen.queryByRole('status')).toBeNull()
})
