// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, ErrorApi, type ContenidoCv } from '../api'
import { Editor } from './Editor'

const contenido: ContenidoCv = {
  nombre: 'Ana', titulo: 'Dev', contacto: ['Santiago'],
  secciones: [
    { titulo: 'RESUMEN', parrafos: ['Hola'], categorias: [], entradas: [] },
    { titulo: 'PROYECTOS', parrafos: [], categorias: [], entradas: [{ titulo: 'App', detalle: '', logros: ['Java'] }] },
  ],
}
const detalle = (c: ContenidoCv) => ({ id: 7, base: 'QA' as const, contenido: c, desactualizado: false })
const boton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const titulos = () => screen.getAllByLabelText<HTMLInputElement>('Título de la sección').map((i) => i.value)

beforeEach(() => {
  vi.spyOn(api, 'verCv').mockResolvedValue(detalle(contenido))
  vi.spyOn(api, 'verPerfil').mockResolvedValue({ nombre: 'Ana', habilidades: [] })
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); history.replaceState(null, '', '/') })

it('crea un CV y después sigue editando el mismo', async () => {
  const crear = vi.spyOn(api, 'crearCv').mockResolvedValue(detalle(contenido))
  const editar = vi.spyOn(api, 'editarCv').mockResolvedValue(detalle(contenido))
  render(<Editor id={null} />)

  fireEvent.change(await screen.findByLabelText(/^Tipo/), { target: { value: 'QA' } })
  fireEvent.click(boton('Guardar CV'))
  await screen.findByText('CV guardado.')
  expect(crear).toHaveBeenCalledWith('QA', expect.objectContaining({ nombre: 'Ana' }))
  expect(location.search).toBe('?cv=7')

  fireEvent.change(screen.getByLabelText('Título profesional'), { target: { value: 'QA' } })
  fireEvent.click(boton('Guardar CV'))
  await waitFor(() => expect(editar).toHaveBeenCalledWith(7, expect.objectContaining({ titulo: 'QA' })))
  expect(crear).toHaveBeenCalledTimes(1)
})

it('edita los logros, uno por línea', async () => {
  const editar = vi.spyOn(api, 'editarCv').mockResolvedValue(detalle(contenido))
  render(<Editor id={7} />)

  fireEvent.change(await screen.findByLabelText(/^Logros/), { target: { value: 'Java\nSQL' } })
  fireEvent.click(boton('Guardar CV'))

  await waitFor(() => expect(editar).toHaveBeenCalled())
  expect(editar.mock.calls[0][1].secciones[1].entradas[0].logros).toEqual(['Java', 'SQL'])
})

it('al mover una sección, el foco la sigue', async () => {
  render(<Editor id={7} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Bajar Sección 1' }))

  expect(titulos()).toEqual(['PROYECTOS', 'RESUMEN'])
  expect(document.activeElement).toBe(boton('Subir Sección 2'))
})

it('deshace lo que se quitó, también dentro de una sección', async () => {
  render(<Editor id={7} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Quitar Entrada 1' }))
  expect(screen.queryByLabelText('Cargo, proyecto o título')).toBeNull()
  fireEvent.click(boton('Deshacer quitar'))
  expect(screen.getByLabelText<HTMLInputElement>('Cargo, proyecto o título').value).toBe('App')

  fireEvent.click(boton('Quitar Sección 1'))
  expect(titulos()).toEqual(['PROYECTOS'])
  fireEvent.click(boton('Deshacer quitar'))
  expect(titulos()).toEqual(['RESUMEN', 'PROYECTOS'])
})

it('si el backend lo rechaza, dice por qué y conserva lo escrito', async () => {
  vi.spyOn(api, 'editarCv').mockRejectedValue(new ErrorApi(409, 'no están en tu perfil: docker'))
  render(<Editor id={7} />)
  fireEvent.change(await screen.findByLabelText('Título profesional'), { target: { value: 'Docker' } })
  fireEvent.click(boton('Guardar CV'))

  expect((await screen.findByRole('alert')).textContent).toContain('docker')
  expect(screen.getByLabelText<HTMLInputElement>('Título profesional').value).toBe('Docker')
})

it('avisa antes de salir solo si hay cambios', async () => {
  render(<Editor id={7} />)
  const campo = await screen.findByLabelText('Título profesional')
  const salir = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

  expect(salir()).toBe(false)
  fireEvent.change(campo, { target: { value: 'Otro' } })
  expect(salir()).toBe(true)
})
