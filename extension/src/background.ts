export {} // hace de este archivo un módulo

const MENU = 'comparar'

// El panel lateral se llama sidePanel en Chrome y sidebarAction en Firefox
declare const browser: { sidebarAction: { open(): Promise<void>; toggle(): Promise<void> } }

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: MENU, title: 'Comparar con Calce', contexts: ['selection'] })
  chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true })
})

// En Firefox el botón de la barra hay que conectarlo a mano
if (!chrome.sidePanel) {
  chrome.action.onClicked.addListener(() => {
    browser.sidebarAction.toggle()
  })
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU || !info.selectionText || tab?.id === undefined) return

  // abrir debe ir antes de cualquier await, o el navegador lo rechaza
  if (chrome.sidePanel) chrome.sidePanel.open({ tabId: tab.id })
  else browser.sidebarAction.open()

  chrome.storage.session.set({
    oferta: {
      texto: info.selectionText,
      url: info.pageUrl ?? tab.url ?? '',
      titulo: (tab.title ?? '').slice(0, 200),
    },
  })
})
