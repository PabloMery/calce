// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, POLITICA, type EstadoPlan } from './api'
import { MiPlan } from './MiPlan'

const COMPLETO: EstadoPlan = { completo: true, correo: 'ana@ejemplo.cl', adaptados: 3, limite: 2 }
const GRATIS: EstadoPlan = { completo: false, correo: null, adaptados: 1, limite: 2 }

beforeEach(() => { vi.spyOn(api, 'verPlan').mockResolvedValue(COMPLETO) })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

const pulsar = async (nombre: string) => fireEvent.click(await screen.findByRole('button', { name: nombre }))

it('pide confirmación, devuelve el foco al cancelar y no borra nada', async () => {
  const borrar = vi.spyOn(api, 'borrarCuenta').mockResolvedValue()
  render(<MiPlan version={0} alCambiar={() => {}} />)

  await pulsar('Borrar mi cuenta')
  expect((await screen.findByRole('alert')).textContent).toContain('Esto borra de Calce tu correo y tu código')
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' })))

  await pulsar('Cancelar')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Borrar mi cuenta' }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(borrar).not.toHaveBeenCalled()
})

it('al confirmar borra la cuenta, avisa y recarga el plan', async () => {
  const borrar = vi.spyOn(api, 'borrarCuenta').mockResolvedValue()
  const alCambiar = vi.fn()
  render(<MiPlan version={0} alCambiar={alCambiar} />)

  await pulsar('Borrar mi cuenta')
  await pulsar('Sí, borrar mi cuenta')
  await screen.findByText('Tu cuenta se borró de Calce.')
  expect(borrar).toHaveBeenCalledOnce()
  expect(alCambiar).toHaveBeenCalled()
})

it('si falla, muestra el motivo y la confirmación sigue abierta', async () => {
  vi.spyOn(api, 'borrarCuenta').mockRejectedValue(new Error('No pude conectar con Calce.'))
  const alCambiar = vi.fn()
  render(<MiPlan version={0} alCambiar={alCambiar} />)

  await pulsar('Borrar mi cuenta')
  await pulsar('Sí, borrar mi cuenta')
  await screen.findByText('No pude conectar con Calce.')
  expect(screen.getByRole('button', { name: 'Sí, borrar mi cuenta' })).toBeTruthy()
  expect(alCambiar).not.toHaveBeenCalled()
})

it('enlaza la política en el plan completo y en el canje, y no ofrece borrar sin plan', async () => {
  const { unmount } = render(<MiPlan version={0} alCambiar={() => {}} />)
  expect((await screen.findByRole('link', { name: 'Política de privacidad' })).getAttribute('href')).toBe(POLITICA)
  unmount()

  vi.spyOn(api, 'verPlan').mockResolvedValue(GRATIS)
  render(<MiPlan version={0} alCambiar={() => {}} conGoogle />)
  expect((await screen.findByRole('link', { name: 'Política de privacidad' })).getAttribute('rel')).toBe('noreferrer')
  expect(screen.queryByRole('button', { name: 'Borrar mi cuenta' })).toBeNull()
})
