import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { api, enlaceSeguro, etiquetaEstado, mensajeDe, nombreCv, type Cv, type Estado, type Postulacion } from './api'
import { Descargar } from './Descargar'

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })

export function MisPostulaciones({ postulaciones, cvs, sugerido, alCambiar }: {
  postulaciones: Postulacion[]; cvs: Cv[]; sugerido: number | null; alCambiar: () => void
}) {
  const [error, setError] = useState('')
  const [editando, setEditando] = useState<number | null>(null)

  async function ejecutar(accion: Promise<unknown>) {
    try {
      await accion
      setError('')
      alCambiar()
    } catch (e) {
      setError(mensajeDe(e))
    }
  }

  // el botón "Editar" vuelve a existir al cerrar: ahí se le devuelve el foco
  function cerrar(id: number) {
    flushSync(() => setEditando(null))
    document.getElementById(`editar-${id}`)?.focus()
  }

  if (postulaciones.length === 0) {
    return <p className="vacio">Aún no guardas postulaciones. Compara una oferta y guárdala desde ahí.</p>
  }
  const recientes = [...postulaciones].sort((a, b) => b.id - a.id)

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="lista">
        {recientes.map((p) => {
          if (p.id === editando) {
            return (
              <li key={p.id}>
                <Editar p={p} alCerrar={() => cerrar(p.id)} alGuardar={alCambiar} />
              </li>
            )
          }
          const url = enlaceSeguro(p.url)
          return (
            <li key={p.id}>
              <div className="encabezado">
                <b>{url ? <a href={url} target="_blank" rel="noreferrer">{p.titulo}</a> : p.titulo}</b>
                <button id={`editar-${p.id}`} className="enlace" aria-label={`Editar ${p.titulo}`} onClick={() => setEditando(p.id)}>
                  Editar
                </button>
              </div>
              <p className="detalle">
                {[p.estado === 'GUARDADA' && etiquetaEstado(p.estado), p.empresa, p.enviadaEn && `enviada el ${fecha(p.enviadaEn)}`].filter(Boolean).join(' · ')}
              </p>
              {p.estado === 'GUARDADA'
                ? <Envio cvs={cvs} sugerido={sugerido} alEnviar={(cvId) => ejecutar(api.enviar(p.id, cvId))} />
                : <Avance p={p} alCambiar={(estado) => ejecutar(api.cambiarEstado(p.id, estado))} />}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Editar({ p, alCerrar, alGuardar }: {
  p: Postulacion; alCerrar: () => void; alGuardar: () => void
}) {
  const [titulo, setTitulo] = useState(p.titulo)
  const [empresa, setEmpresa] = useState(p.empresa ?? '')
  const [url, setUrl] = useState(p.url ?? '')
  const [error, setError] = useState('')

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    try {
      await api.editarPostulacion(p.id, { titulo, empresa, url })
      alCerrar()
      alGuardar()
    } catch (e) {
      setError(mensajeDe(e))
    }
  }

  return (
    <form onSubmit={guardar}>
      <label>Cargo
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} required autoFocus />
      </label>
      <label>Empresa
        <input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={200} />
      </label>
      <label>Enlace de la oferta
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="fila">
        <button>Guardar cambios</button>
        <button type="button" className="secundario" onClick={alCerrar}>Cancelar</button>
      </div>
    </form>
  )
}

function Envio({ cvs, sugerido, alEnviar }: {
  cvs: Cv[]; sugerido: number | null; alEnviar: (cvId: number) => void
}) {
  const [elegido, setElegido] = useState('')
  return (
    <div className="fila">
      <select aria-label="CV enviado" value={elegido} onChange={(e) => setElegido(e.target.value)}>
        <option value="">¿Con qué CV?</option>
        {cvs.map((cv) => (
          <option key={cv.id} value={cv.id}>
            {nombreCv(cv)}
            {cv.id === sugerido ? ' (sugerido)' : cv.desactualizado ? ' (desactualizado)' : ''}
          </option>
        ))}
      </select>
      <button disabled={!elegido} onClick={() => alEnviar(Number(elegido))}>Marcar enviada</button>
    </div>
  )
}

function Avance({ p, alCambiar }: { p: Postulacion; alCambiar: (e: Estado) => void }) {
  return (
    <div className="fila">
      <select aria-label="Estado" className={`estado ${p.estado.toLowerCase()}`} value={p.estado}
        onChange={(e) => alCambiar(e.target.value as Estado)}>
        <option value="ENVIADA" disabled={p.estado !== 'ENVIADA'}>{etiquetaEstado('ENVIADA')}</option>
        <option value="ENTREVISTA">{etiquetaEstado('ENTREVISTA')}</option>
        <option value="RECHAZADA">{etiquetaEstado('RECHAZADA')}</option>
        <option value="ACEPTADA">{etiquetaEstado('ACEPTADA')}</option>
      </select>
      <Descargar pedir={() => api.pdfEnviado(p.id)}>PDF enviado</Descargar>
    </div>
  )
}
