import { useState } from 'react'
import { flushSync } from 'react-dom'
import { api, mensajeDe, nombreCv, type Cv, type Postulacion } from './api'
import { Descargar } from './Descargar'

export function MisCv({ cvs, postulaciones, sugerido, alBorrar }: {
  cvs: Cv[]; postulaciones: Postulacion[]; sugerido: number | null; alBorrar: () => void
}) {
  const vigentes = cvs.filter((cv) => !cv.desactualizado && !cv.adaptado)
  const adaptados = cvs.filter((cv) => !cv.desactualizado && cv.adaptado)
  const anteriores = cvs.filter((cv) => cv.desactualizado)
  // api aplica la misma regla: un CV enviado es parte del historial
  const enUso = new Set(postulaciones.map((p) => p.cvId))
  const borrables = anteriores.filter((cv) => !enUso.has(cv.id)).length
  const nuevo = <p className="fila"><a className="boton" href="editor.html" target="_blank" rel="noreferrer">Nuevo CV</a></p>
  if (cvs.length === 0) return <><p className="vacio">Todavía no tienes CV guardados.</p>{nuevo}</>

  return (
    <>
      {vigentes.length + adaptados.length === 0 && (
        <p className="vacio">Tu perfil cambió y ningún CV está al día. Edítalos para reutilizarlos.</p>
      )}
      <Lista cvs={vigentes} sugerido={sugerido} />
      {nuevo}
      {adaptados.length > 0 && (
        <details className="neutro">
          <summary>Adaptados a una oferta ({adaptados.length})</summary>
          <Lista cvs={adaptados} sugerido={sugerido} />
        </details>
      )}
      {anteriores.length > 0 && (
        <details>
          <summary>⚠ Desactualizados ({anteriores.length})</summary>
          <Lista cvs={anteriores} sugerido={sugerido} />
          {borrables < anteriores.length && (
            <p className="detalle">Los que usaste en una postulación se conservan.</p>
          )}
          {borrables > 0 && <Borrar cantidad={borrables} alBorrar={alBorrar} />}
        </details>
      )}
    </>
  )
}

function Borrar({ cantidad, alBorrar }: { cantidad: number; alBorrar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState('')

  async function borrar() {
    setBorrando(true)
    setError('')
    try {
      await api.borrarCvDesactualizados()
      setConfirmando(false)
      alBorrar()
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setBorrando(false)
    }
  }

  if (!confirmando) {
    return (
      <button id="borrar-cv" className="peligro" onClick={() => setConfirmando(true)}>
        Borrar {cantidad} sin usar
      </button>
    )
  }
  return (
    <div className="confirmar">
      <p>¿Borrar {cantidad} CV? No se puede deshacer.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="fila">
        <button className="peligro" disabled={borrando} onClick={borrar}>Sí, borrar</button>
        <button className="secundario" disabled={borrando} autoFocus onClick={() => {
          flushSync(() => setConfirmando(false))
          document.getElementById('borrar-cv')?.focus()
        }}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function Lista({ cvs, sugerido }: { cvs: Cv[]; sugerido: number | null }) {
  return (
    <ul className="lista">
      {cvs.map((cv) => (
        <li key={cv.id}>
          <div className="encabezado">
            <b>{nombreCv(cv)}</b>
            <span className="fila">
              <a href={`editor.html?cv=${cv.id}`} target="_blank" rel="noreferrer"
                aria-label={`Editar ${nombreCv(cv)}`}>Editar</a>
              <Descargar pedir={() => api.pdfDeCv(cv.id)}>Ver PDF</Descargar>
            </span>
          </div>
          {cv.id === sugerido && <p className="destacado">El más cercano a esta oferta</p>}
          <p className="detalle">{[...cv.cubre].sort().join(', ')}</p>
        </li>
      ))}
    </ul>
  )
}
