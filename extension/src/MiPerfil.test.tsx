// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api } from './api'
import { MiPerfil } from './MiPerfil'

beforeEach(() => {
  vi.spyOn(api, 'verPerfil').mockResolvedValue({ nombre: 'Ana', habilidades: ['sql', 'java'], version: 1 })
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('deshacer recupera el nombre, las habilidades y lo que quedó a medio escribir', async () => {
  render(<MiPerfil version={0} alGuardar={() => {}} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Quitar java' }))
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Otra' } })
  fireEvent.change(screen.getByLabelText('Agregar habilidad'), { target: { value: 'Figma' } })

  fireEvent.click(screen.getByRole('button', { name: 'Deshacer cambios' }))

  expect(screen.getByRole('button', { name: 'Quitar java' })).toBeTruthy()
  expect(screen.getByLabelText<HTMLInputElement>('Nombre').value).toBe('Ana')
  expect(screen.getByLabelText<HTMLInputElement>('Agregar habilidad').value).toBe('')
  expect(screen.queryByRole('button', { name: 'Deshacer cambios' })).toBeNull()
})
