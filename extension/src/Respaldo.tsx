import { useRef, useState, type ChangeEvent } from 'react'
import { flushSync } from 'react-dom'
import { mensajeDe } from './api'
import { descargar } from './Descargar'
import { exportar, importar, leerRespaldo, type Respaldo as Archivo } from './copia'

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })

/** Los datos no están en ningún servidor: sin un respaldo, desinstalar la extensión los pierde. */
export function Respaldo({ ultimo, cvs, postulaciones, alCambiar }: {
  ultimo: string | null; cvs: number; postulaciones: number; alCambiar: () => void
}) {
  const [elegido, setElegido] = useState<Archivo | null>(null)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef<HTMLInputElement>(null)

  async function ejecutar(accion: () => Promise<string>) {
    setOcupado(true)
    setAviso('')
    setError('')
    try {
      setAviso(await accion())
      alCambiar()
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setOcupado(false)
    }
  }

  async function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    evento.target.value = '' // permite volver a elegir el mismo
    if (!archivo) return
    setAviso('')
    setError('')
    try { setElegido(leerRespaldo(await archivo.text())) } catch (e) { setElegido(null); setError(mensajeDe(e)) }
  }

  return (
    <section className="separado respaldo" aria-labelledby="respaldo-titulo">
      <h2 id="respaldo-titulo">Respaldo</h2>
      <p className="detalle">Tu perfil, tus CV y tus postulaciones se guardan solo en este navegador: si desinstalas
        Calce, se borran. {ultimo ? `Último respaldo: ${fecha(ultimo)}.` : 'Todavía no tienes un respaldo.'}</p>
      {elegido ? (
        <div className="confirmar">
          <p>El respaldo tiene {elegido.datos.cvs.length} CV y {elegido.datos.postulaciones.length} postulaciones.
            Reemplazará lo que tienes ahora ({cvs} CV y {postulaciones} postulaciones). No se puede deshacer.</p>
          <div className="fila">
            <button className="peligro" disabled={ocupado} onClick={() => ejecutar(async () => {
              await importar(elegido)
              setElegido(null)
              return 'Respaldo importado.'
            })}>Sí, reemplazar</button>
            <button className="secundario" disabled={ocupado} autoFocus onClick={() => {
              flushSync(() => setElegido(null))
              document.getElementById('importar-respaldo')?.focus()
            }}>Cancelar</button>
          </div>
        </div>
      ) : (
        <div className="fila">
          <button disabled={ocupado} onClick={() => ejecutar(async () => {
            descargar(await exportar())
            return 'Respaldo descargado. Guárdalo en un lugar privado: incluye tus datos de contacto.'
          })}>Guardar respaldo</button>
          <button id="importar-respaldo" className="secundario" disabled={ocupado} onClick={() => campo.current?.click()}>Importar respaldo</button>
          <input ref={campo} type="file" accept=".json,application/json" hidden aria-label="Archivo de respaldo"
            onChange={elegir} />
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <p role="status">{aviso}</p>
    </section>
  )
}
