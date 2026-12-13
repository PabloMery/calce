import { afterEach, describe, expect, it, vi } from 'vitest'

/** Carga background.ts con un navegador falso y devuelve lo que se llamó. */
async function cargar(esFirefox: boolean) {
  let alHacerClic: (info: object, tab: object) => void = () => {}
  const sidePanel = { open: vi.fn(), setPanelBehavior: vi.fn() }
  const sidebarAction = { open: vi.fn(), toggle: vi.fn() }
  const guardar = vi.fn()

  vi.stubGlobal('chrome', {
    sidePanel: esFirefox ? undefined : sidePanel,
    runtime: { onInstalled: { addListener: vi.fn() } },
    action: { onClicked: { addListener: vi.fn() } },
    contextMenus: { onClicked: { addListener: (f: typeof alHacerClic) => { alHacerClic = f } } },
    storage: { session: { set: guardar } },
  })
  vi.stubGlobal('browser', { sidebarAction })
  vi.resetModules()
  await import('./background')

  alHacerClic({ menuItemId: 'comparar', selectionText: 'Java', pageUrl: 'https://ejemplo.cl' },
    { id: 1, title: 'Dev' })
  return { sidePanel, sidebarAction, guardar }
}

afterEach(() => vi.unstubAllGlobals())

describe('menú Comparar con Calce', () => {
  const oferta = { oferta: { texto: 'Java', url: 'https://ejemplo.cl', titulo: 'Dev' } }

  it('en Chrome abre el panel y guarda la oferta', async () => {
    const r = await cargar(false)

    expect(r.sidePanel.open).toHaveBeenCalledWith({ tabId: 1 })
    expect(r.guardar).toHaveBeenCalledWith(oferta)
  })

  it('en Firefox abre la barra lateral y guarda la oferta', async () => {
    const r = await cargar(true)

    expect(r.sidebarAction.open).toHaveBeenCalled()
    expect(r.guardar).toHaveBeenCalledWith(oferta)
  })
})
