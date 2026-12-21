import { useRef, useState, type FormEvent } from 'react'
import { api, mensajeDe, type ContenidoCv } from '../api'

const LARGO_MAXIMO = 50000 // el mismo límite del motor

/** Botón y diálogo para ordenar el texto pegado de un CV en un borrador. No guarda nada: eso lo decide el editor. */
export function Importar({ hayContenido, alImportar }: {
  hayContenido: boolean
  alImportar: (borrador: ContenidoCv) => void
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const abrir = useRef<HTMLButtonElement>(null)
  const texto = useRef<HTMLTextAreaElement>(null)
  const pedido = useRef(0) // al cerrar sube: una respuesta tardía ya no aplica
  const [escrito, setEscrito] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [ordenando, setOrdenando] = useState(false)
  const [error, setError] = useState('')

  function abrirDialogo() {
    dialogo.current?.showModal()
    texto.current?.focus()
  }

  // Esc y "Cancelar" llegan aquí; el texto pegado se descarta
  function alCerrar() {
    pedido.current++
    setEscrito(''); setConfirmando(false); setOrdenando(false); setError('')
    abrir.current?.focus()
  }

  function ordenar(evento: FormEvent) {
    evento.preventDefault()
    if (hayContenido && !confirmando) { setConfirmando(true); return }
    void importar()
  }

  async function importar() {
    const este = ++pedido.current
    setOrdenando(true); setError(''); setConfirmando(false)
    try {
      const borrador = await api.importar(escrito)
      if (este !== pedido.current) return
      alImportar(borrador)
      dialogo.current?.close()
    } catch (e) {
      if (este === pedido.current) { setError(mensajeDe(e)); setOrdenando(false) }
    }
  }

  return (
    <>
      <button type="button" className="secundario" ref={abrir} onClick={abrirDialogo}>Importar desde texto</button>
      <dialog ref={dialogo} className="importar" aria-labelledby="importar-titulo" onClose={alCerrar}>
        <form onSubmit={ordenar}>
          <h2 id="importar-titulo">Importar desde texto</h2>
          <p className="detalle">Copia todo el texto de tu CV (desde el PDF o Word) y pégalo aquí. Calce lo ordena
            en secciones; revisa cada una antes de guardar: no agrega ni quita nada.</p>
          <label>Texto de tu CV
            <textarea ref={texto} rows={12} maxLength={LARGO_MAXIMO} value={escrito} disabled={ordenando}
              onChange={(e) => { setEscrito(e.target.value); setConfirmando(false) }} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {confirmando && (
            <p className="aviso-vista" role="alert">
              <span className="marca" aria-hidden="true">⚠</span>
              <span>Esto reemplaza lo que hay en el editor. ¿Continuar?</span>
            </p>
          )}
          <div className="fila">
            <button disabled={ordenando || escrito.trim() === ''}>
              {confirmando ? 'Reemplazar y ordenar' : ordenando ? 'Ordenando…' : 'Ordenar en secciones'}
            </button>
            <button type="button" className="secundario" onClick={() => dialogo.current?.close()}>Cancelar</button>
          </div>
        </form>
      </dialog>
    </>
  )
}
