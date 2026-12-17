import { afterEach, expect, it, vi } from 'vitest'
import { pedirCredencial } from './google'

afterEach(() => vi.unstubAllGlobals())

const jwt = (nonce: string) => `x.${btoa(JSON.stringify({ nonce }))}.y`
const alAbrir = (responder: (pedido: URL) => string) => vi.stubGlobal('chrome', { identity: {
  getRedirectURL: () => 'https://calce.ejemplo/',
  launchWebAuthFlow: async ({ url }: { url: string }) => responder(new URL(url)),
} })

it('devuelve la credencial de este pedido y solo pide el correo', async () => {
  alAbrir((pedido) => {
    expect(pedido.searchParams.get('scope')).toBe('openid email')
    return `https://calce.ejemplo/#id_token=${jwt(pedido.searchParams.get('nonce')!)}`
  })
  expect(await pedirCredencial()).toMatch(/^x\..+\.y$/)
})

it('rechaza una respuesta de otro pedido, con error o cancelada', async () => {
  for (const responder of [
    () => `https://calce.ejemplo/#id_token=${jwt('otro')}`,
    () => 'https://calce.ejemplo/#error=access_denied',
    () => { throw new Error('cerrada') },
  ]) {
    alAbrir(responder)
    await expect(pedirCredencial()).rejects.toThrow('No se completó el acceso con Google')
  }
})
