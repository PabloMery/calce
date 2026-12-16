import { useState } from 'react'
import { api, enlaceSeguro, etiquetaBase, etiquetaEstado, mensajeDe, urlPdfEnviado, type Cv, type Estado, type Postulacion } from './api'

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })

export function MisPostulaciones({ postulaciones, cvs, sugerido, alCambiar }: {
  postulaciones: Postulacion[]; cvs: Cv[]; sugerido: number | null; alCambiar: () => void
}) {
  const [error, setError] = useState('')

  async function ejecutar(accion: Promise<unknown>) {
    try {
      await accion
      setError('')
      alCambiar()
    } catch (e) {
      setError(mensajeDe(e))
    }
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
          const url = enlaceSeguro(p.url)
          return (
            <li key={p.id}>
              <b>{url ? <a href={url} target="_blank" rel="noreferrer">{p.titulo}</a> : p.titulo}</b>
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
            {etiquetaBase(cv.base)} n.º {cv.id}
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
      <a href={urlPdfEnviado(p.id)} target="_blank" rel="noreferrer">PDF enviado</a>
    </div>
  )
}
