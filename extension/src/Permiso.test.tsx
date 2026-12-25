// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Permiso } from './Permiso'

const ORIGENES = { origins: ['https://nube.ejemplo/*'] }
const conPermiso = (tiene: boolean, acepta = false) => {
  const permissions = { contains: vi.fn().mockResolvedValue(tiene), request: vi.fn().mockResolvedValue(acepta) }
  vi.stubGlobal('chrome', { permissions, runtime: { getManifest: () => ({ host_permissions: ORIGENES.origins }) } })
  return permissions
}

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('con el permiso dado no muestra nada', async () => {
  const { contains } = conPermiso(true)
  render(<Permiso alPermitir={() => {}} />)
  await waitFor(() => expect(contains).toHaveBeenCalledWith(ORIGENES))
  expect(screen.queryByRole('alert')).toBeNull()
})

it('si falta lo pide para la dirección del manifiesto, avisa y desaparece', async () => {
  const { request } = conPermiso(false, true)
  const alPermitir = vi.fn()
  render(<Permiso alPermitir={alPermitir} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Permitir conexión' }))
  await waitFor(() => expect(alPermitir).toHaveBeenCalledOnce())
  expect(request).toHaveBeenCalledWith(ORIGENES)
  expect(screen.queryByRole('alert')).toBeNull()
})

it('si la persona lo rechaza, el aviso sigue', async () => {
  const { request } = conPermiso(false, false)
  const alPermitir = vi.fn()
  render(<Permiso alPermitir={alPermitir} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Permitir conexión' }))
  await waitFor(() => expect(request).toHaveBeenCalled())
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(alPermitir).not.toHaveBeenCalled()
})
