// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import * as copia from './copia'
import { Respaldo } from './Respaldo'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

const VACIO = { formato: 'calce-respaldo-1', pdfs: {},
  datos: { perfil: null, cvs: [], postulaciones: [], siguienteId: 1, cambiadoEn: null } }
const elegir = (texto: string) => fireEvent.change(screen.getByLabelText('Archivo de respaldo'),
  { target: { files: [{ text: async () => texto }] } })

it('importar pide confirmación y dice qué se reemplaza', async () => {
  const importar = vi.spyOn(copia, 'importar').mockResolvedValue()
  const alCambiar = vi.fn()
  render(<Respaldo ultimo={null} cvs={5} postulaciones={11} alCambiar={alCambiar} />)

  elegir(JSON.stringify(VACIO))
  await screen.findByText(/lo que tienes ahora \(5 CV y 11 postulaciones\)/)
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(importar).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Importar respaldo' }))

  elegir(JSON.stringify(VACIO))
  fireEvent.click(await screen.findByRole('button', { name: 'Sí, reemplazar' }))
  await screen.findByText('Respaldo importado.')
  await waitFor(() => expect(alCambiar).toHaveBeenCalled())
})

it('un archivo que no sirve no llega a reemplazar nada', async () => {
  render(<Respaldo ultimo={null} cvs={5} postulaciones={11} alCambiar={() => {}} />)
  elegir('hola')
  expect((await screen.findByRole('alert')).textContent).toContain('no es un respaldo')
  expect(screen.queryByRole('button', { name: 'Sí, reemplazar' })).toBeNull()
})
