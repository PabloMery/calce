import { useEffect, useState } from 'react'
import { api, urlPdfCv, urlPdfEnviado, type Cv, type Estado, type Postulacion } from './api'

const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'Algo salió mal.')
const nombreCv = (cv: Cv) => `n.º ${cv.id} · ${cv.base === 'QA' ? 'QA' : 'Full Stack'}`

interface Props { version: number; sugerido: number | null; alCambiar: () => void }

/** CV guardados y postulaciones. Se vuelve a cargar cuando cambia "version". */
export function MisDatos({ version, sugerido, alCambiar }: Props) {
  const [cvs, setCvs] = useState<Cv[]>([])
  const [postulaciones, setPostulaciones] = useState<Postulacion[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    Promise.all([api.listarCvs(), api.listarPostulaciones()])
      .then(([c, p]) => {
        if (!vigente) return
        setCvs(c); setPostulaciones(p); setError('')
      })
      .catch((e) => vigente && setError(mensaje(e)))
    return () => { vigente = false }
  }, [version])

  async function ejecutar(accion: Promise<unknown>) {
    try {
      await accion
      alCambiar()
    } catch (e) {
      setError(mensaje(e))
    }
  }

  return (
    <>
      <details open={sugerido !== null}>
        <summary>Mis CV ({cvs.length})</summary>
        {cvs.length === 0 && <p>Todavía no tienes CV guardados.</p>}
        {cvs.map((cv) => (
          <p key={cv.id}>
            <a href={urlPdfCv(cv.id)} target="_blank" rel="noreferrer">Descargar {nombreCv(cv)}</a>
            {cv.id === sugerido && <b> ★ sirve para esta oferta</b>}
            {cv.desactualizado && <span> (desactualizado)</span>}
          </p>
        ))}
      </details>

      <details>
        <summary>Mis postulaciones ({postulaciones.length})</summary>
        {error && <p className="error">{error}</p>}
        {postulaciones.map((p) => (
          <article key={p.id}>
            <b>{p.titulo}</b>{p.empresa && ` · ${p.empresa}`}
            {p.estado === 'GUARDADA'
              ? <Envio cvs={cvs} sugerido={sugerido} alEnviar={(cvId) => ejecutar(api.enviar(p.id, cvId))} />
              : <Avance p={p} alCambiar={(estado) => ejecutar(api.cambiarEstado(p.id, estado))} />}
          </article>
        ))}
      </details>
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
          <option key={cv.id} value={cv.id}>{nombreCv(cv)}{cv.id === sugerido ? ' ★' : ''}</option>
        ))}
      </select>
      <button disabled={!elegido} onClick={() => alEnviar(Number(elegido))}>Marcar enviada</button>
    </div>
  )
}

function Avance({ p, alCambiar }: { p: Postulacion; alCambiar: (e: Estado) => void }) {
  return (
    <div className="fila">
      <select aria-label="Estado" value={p.estado} onChange={(e) => alCambiar(e.target.value as Estado)}>
        <option value="ENVIADA" disabled={p.estado !== 'ENVIADA'}>Enviada</option>
        <option value="ENTREVISTA">Entrevista</option>
        <option value="RECHAZADA">Rechazada</option>
        <option value="ACEPTADA">Aceptada</option>
      </select>
      <a href={urlPdfEnviado(p.id)} target="_blank" rel="noreferrer">PDF enviado</a>
    </div>
  )
}
