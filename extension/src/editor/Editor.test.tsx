// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, ErrorApi, type ContenidoCv } from '../api'
import { EJEMPLO, tipoDeEntrada } from './contenido'
import { Editor } from './Editor'

// la vista previa espera 1 s sin escribir: el 1 s por defecto de Testing Library no alcanza
configure({ asyncUtilTimeout: 3000 })

const contenido: ContenidoCv = {
  nombre: 'Ana', titulo: 'Dev', contacto: ['Santiago'],
  secciones: [
    { titulo: 'RESUMEN', parrafos: ['Hola'], categorias: [], entradas: [] },
    { titulo: 'PROYECTOS', parrafos: [], categorias: [], entradas: [{ titulo: 'App', detalle: '', logros: ['Java'] }] },
  ],
}
const detalle = (c: ContenidoCv) => ({ id: 7, base: 'QA' as const, adaptado: false, nombre: null, contenido: c, desactualizado: false })
const boton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const titulos = () => screen.getAllByLabelText<HTMLInputElement>('Título de la sección').map((i) => i.value)

beforeEach(() => {
  vi.spyOn(api, 'verCv').mockResolvedValue(detalle(contenido))
  vi.spyOn(api, 'vistaPrevia').mockResolvedValue({ html: '', menciona: ['java'], fueraDelPerfil: [] })
  vi.spyOn(api, 'verPerfil').mockResolvedValue({ nombre: 'Ana', habilidades: [] })
})
beforeEach(() => { vi.spyOn(api, 'verPlan').mockResolvedValue({ completo: false, correo: null, adaptados: 0, limite: 2 }) })
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); history.replaceState(null, '', '/') })

it('crea un CV y después sigue editando el mismo', async () => {
  const crear = vi.spyOn(api, 'crearCv').mockResolvedValue(detalle(contenido))
  const editar = vi.spyOn(api, 'editarCv').mockResolvedValue(detalle(contenido))
  render(<Editor id={null} />)

  fireEvent.change(await screen.findByLabelText(/^Tipo/), { target: { value: 'QA' } })
  fireEvent.click(boton('Guardar CV'))
  await screen.findByText('CV guardado.')
  expect(crear).toHaveBeenCalledWith('QA', expect.objectContaining({ nombre: 'Ana' }), false, '')
  expect(location.search).toBe('?cv=7')

  fireEvent.change(screen.getByLabelText('Título profesional'), { target: { value: 'QA' } })
  fireEvent.click(boton('Guardar CV'))
  await waitFor(() => expect(editar).toHaveBeenCalledWith(7, expect.objectContaining({ titulo: 'QA' }), ''))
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
  fireEvent.click(await screen.findByRole('button', { name: 'Quitar Proyecto 1' }))
  expect(screen.queryByLabelText('Nombre del proyecto')).toBeNull()
  fireEvent.click(boton('Deshacer'))
  expect(screen.getByLabelText<HTMLInputElement>('Nombre del proyecto').value).toBe('App')

  fireEvent.click(boton('Quitar Sección 1'))
  expect(titulos()).toEqual(['PROYECTOS'])
  fireEvent.click(boton('Deshacer'))
  expect(titulos()).toEqual(['RESUMEN', 'PROYECTOS'])
})

it('si el backend lo rechaza, dice por qué y conserva lo escrito', async () => {
  vi.spyOn(api, 'editarCv').mockRejectedValue(new ErrorApi(400, 'El CV necesita un nombre'))
  render(<Editor id={7} />)
  fireEvent.change(await screen.findByLabelText('Título profesional'), { target: { value: 'Docker' } })
  fireEvent.click(boton('Guardar CV'))

  expect((await screen.findByRole('alert')).textContent).toContain('necesita un nombre')
  expect(screen.getByLabelText<HTMLInputElement>('Título profesional').value).toBe('Docker')
})

it('avisa lo que no está en el perfil, pero deja guardar', async () => {
  vi.spyOn(api, 'vistaPrevia').mockResolvedValue({ html: '', menciona: ['docker', 'java'], fueraDelPerfil: ['docker'] })
  const editar = vi.spyOn(api, 'editarCv').mockResolvedValue(detalle(contenido))
  render(<Editor id={7} />)

  await screen.findByText(/no está en tu perfil: docker\./)
  fireEvent.change(screen.getByLabelText('Título profesional'), { target: { value: 'Docker' } })
  fireEvent.click(boton('Guardar CV'))
  await screen.findByText('CV guardado.')
  expect(editar).toHaveBeenCalled()
})

it('avisa antes de salir solo si hay cambios', async () => {
  render(<Editor id={7} />)
  const campo = await screen.findByLabelText('Título profesional')
  const salir = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

  expect(salir()).toBe(false)
  fireEvent.change(campo, { target: { value: 'Otro' } })
  expect(salir()).toBe(true)
})

it('permite elegir otro tipo de contenido sin quitar la sección', async () => {
  render(<Editor id={7} />)
  fireEvent.click((await screen.findAllByRole('button', { name: '← Elegir otro tipo' }))[0])

  expect(titulos()).toEqual(['RESUMEN', 'PROYECTOS'])
  fireEvent.click(boton('Agregar categoría'))
  expect(screen.getByLabelText('Nombre de la categoría')).toBeTruthy()
})

it('al mover una sección plegada, sigue plegada', async () => {
  render(<Editor id={7} />)
  fireEvent.click(await screen.findByRole('button', { name: 'RESUMEN' }))
  fireEvent.click(boton('Bajar Sección 1'))

  expect(boton('RESUMEN').getAttribute('aria-expanded')).toBe('false')
  expect(boton('PROYECTOS').getAttribute('aria-expanded')).toBe('true')
})

it('abre el bloque plegado si un campo obligatorio quedó vacío', async () => {
  render(<Editor id={7} />)
  fireEvent.change((await screen.findAllByLabelText('Título de la sección'))[0], { target: { value: '' } })
  fireEvent.click(boton('Sección 1'))
  fireEvent.click(boton('Guardar CV'))

  expect(boton('Sección 1').getAttribute('aria-expanded')).toBe('true')
})

it('cada dato de contacto tiene su campo', async () => {
  const editar = vi.spyOn(api, 'editarCv').mockResolvedValue(detalle(contenido))
  render(<Editor id={7} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Agregar dato de contacto' }))
  fireEvent.change(screen.getByLabelText('Dato de contacto 2'), { target: { value: 'ana@ejemplo.cl' } })
  fireEvent.click(boton('Guardar CV'))

  await waitFor(() => expect(editar.mock.calls[0]?.[1].contacto).toEqual(['Santiago', 'ana@ejemplo.cl']))
})

it('muestra un ejemplo hasta que se escribe algo propio', async () => {
  render(<Editor id={null} />)
  await screen.findByRole('heading', { name: 'Ejemplo' })
  await waitFor(() => expect(api.vistaPrevia).toHaveBeenLastCalledWith(EJEMPLO))

  fireEvent.change(screen.getByLabelText('Título profesional'), { target: { value: 'QA' } })
  expect(screen.getByRole('heading', { name: 'Vista previa' })).toBeTruthy()
  await waitFor(() => expect(api.vistaPrevia).toHaveBeenLastCalledWith(expect.objectContaining({ titulo: 'QA' })))
})

it.each([
  ['PROYECTOS DESTACADOS', 'Proyecto'], ['PRÁCTICA PROFESIONAL', 'Experiencia'],
  ['CURSOS Y CERTIFICACIONES', 'Estudio'], ['VOLUNTARIADO', 'Experiencia, proyecto o estudio'],
])('en %s se agrega: %s', (titulo, nombre) => expect(tipoDeEntrada(titulo).nombre).toBe(nombre))

it('adaptar guarda una copia y muestra qué falta mencionar', async () => {
  const oferta = { texto: 'Java, SQL y Docker', url: '', titulo: 'Dev Jr' }
  vi.stubGlobal('chrome', { storage: { session: { get: vi.fn().mockResolvedValue({ oferta }) } } })
  vi.spyOn(api, 'comparar').mockResolvedValue({
    requisitos: ['docker', 'java', 'sql'], cumples: ['java', 'sql'], teFalta: ['docker'], sugerencia: null,
  })
  const crear = vi.spyOn(api, 'crearCv').mockResolvedValue({ ...detalle(contenido), id: 8, adaptado: true, nombre: 'Datos' })
  const editar = vi.spyOn(api, 'editarCv')
  render(<Editor id={7} adaptar />)

  // "menciona" es lo que responde la vista previa
  await screen.findByText('✓ En tu CV')
  expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
    'java ✓ En tu CV', 'sql + Falta en tu CV', 'docker ✕ No la tienes',
  ])

  const nombre = screen.getByLabelText<HTMLInputElement>(/^Nombre de este CV/)
  expect(nombre.value).toBe('Dev Jr') // parte del cargo de la oferta
  fireEvent.change(nombre, { target: { value: 'Datos' } })
  fireEvent.click(boton('Guardar CV'))
  await screen.findByRole('heading', { name: 'CV Datos (QA n.º 8)' })
  expect(crear).toHaveBeenCalledWith('QA', contenido, true, 'Datos')
  expect(editar).not.toHaveBeenCalled() // el original no se toca

  // cambiar solo el nombre también cuenta como un cambio por guardar
  editar.mockResolvedValue({ ...detalle(contenido), id: 8, adaptado: true, nombre: 'BI' })
  fireEvent.change(nombre, { target: { value: 'BI' } })
  fireEvent.click(boton('Guardar CV'))
  await waitFor(() => expect(editar).toHaveBeenCalledWith(8, contenido, 'BI'))
})

it('sin cupo para adaptar, lo dice antes de escribir y no deja guardar', async () => {
  vi.stubGlobal('chrome', { storage: { session: { get: vi.fn().mockResolvedValue({}) } } })
  vi.spyOn(api, 'verPlan').mockResolvedValue({ completo: false, correo: null, adaptados: 2, limite: 2 })
  render(<Editor id={7} adaptar />)

  expect((await screen.findByRole('alert')).textContent).toContain('Ya tienes 2 CV adaptados')
  expect(boton('Guardar CV').disabled).toBe(true)
})

// ---- importar desde texto ----
const borrador: ContenidoCv = {
  nombre: 'Ana Importada', titulo: 'Analista', contacto: [],
  secciones: [{ titulo: 'EXPERIENCIA', parrafos: ['Texto importado'], categorias: [], entradas: [] }],
}

function simularDialogo() {
  // jsdom no implementa showModal ni close
  const proto = HTMLDialogElement.prototype
  proto.showModal = function (this: HTMLDialogElement) { this.setAttribute('open', '') }
  proto.close = function (this: HTMLDialogElement) {
    if (this.hasAttribute('open')) { this.removeAttribute('open'); this.dispatchEvent(new Event('close')) }
  }
}

async function pegar(texto: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Importar desde texto' }))
  fireEvent.change(screen.getByLabelText('Texto de tu CV'), { target: { value: texto } })
}

it('importa un texto, muestra el borrador y no guarda solo', async () => {
  simularDialogo()
  const importar = vi.spyOn(api, 'importar').mockResolvedValue(borrador)
  const crear = vi.spyOn(api, 'crearCv')
  render(<Editor id={null} />) // nuevo: en blanco, no pide confirmación

  await pegar('Ana Importada\nAnalista')
  expect(document.activeElement).toBe(screen.getByLabelText('Texto de tu CV'))
  fireEvent.click(boton('Ordenar en secciones'))

  await screen.findByText('Borrador importado: revisa cada sección y guarda cuando esté listo.')
  expect(importar).toHaveBeenCalledWith('Ana Importada\nAnalista')
  expect(screen.getByLabelText<HTMLInputElement>('Nombre').value).toBe('Ana Importada')
  expect(titulos()).toEqual(['EXPERIENCIA'])
  expect(document.querySelector('dialog')?.hasAttribute('open')).toBe(false)
  expect(document.activeElement).toBe(boton('Importar desde texto'))
  expect(crear).not.toHaveBeenCalled()
})

it('con contenido previo pide confirmación y, si se cancela, no cambia nada', async () => {
  simularDialogo()
  const importar = vi.spyOn(api, 'importar').mockResolvedValue(borrador)
  render(<Editor id={7} />)

  await pegar('otro texto')
  fireEvent.click(boton('Ordenar en secciones'))
  await screen.findByText('Esto reemplaza lo que hay en el editor. ¿Continuar?')
  expect(importar).not.toHaveBeenCalled()

  fireEvent.click(boton('Cancelar'))
  expect(importar).not.toHaveBeenCalled()
  expect(titulos()).toEqual(['RESUMEN', 'PROYECTOS'])
  expect(screen.queryByText(/Borrador importado/)).toBeNull()

  // confirmando sí reemplaza
  await pegar('otro texto')
  fireEvent.click(boton('Ordenar en secciones'))
  fireEvent.click(boton('Reemplazar y ordenar'))
  await screen.findByText(/Borrador importado/)
  expect(titulos()).toEqual(['EXPERIENCIA'])
})

it('si el motor falla, dice por qué y conserva el texto y el editor', async () => {
  simularDialogo()
  vi.spyOn(api, 'importar').mockRejectedValue(new ErrorApi(400, 'El texto no puede estar vacío'))
  render(<Editor id={null} />)

  await pegar('algo')
  fireEvent.click(boton('Ordenar en secciones'))

  expect((await screen.findByRole('alert')).textContent).toBe('El texto no puede estar vacío')
  expect(screen.getByLabelText<HTMLTextAreaElement>('Texto de tu CV').value).toBe('algo')
  expect(screen.queryByText(/Borrador importado/)).toBeNull()
})
