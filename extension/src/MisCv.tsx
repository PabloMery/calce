import { etiquetaBase, urlPdfCv, type Cv } from './api'

export function MisCv({ cvs, sugerido }: { cvs: Cv[]; sugerido: number | null }) {
  const vigentes = cvs.filter((cv) => !cv.desactualizado)
  const anteriores = cvs.filter((cv) => cv.desactualizado)
  if (cvs.length === 0) return <p className="vacio">Todavía no tienes CV guardados.</p>

  return (
    <>
      {vigentes.length === 0 && (
        <p className="vacio">Tu perfil cambió y ningún CV está al día. Vuelve a cargarlos para reutilizarlos.</p>
      )}
      <Lista cvs={vigentes} sugerido={sugerido} />
      {anteriores.length > 0 && (
        <details>
          <summary>⚠ Desactualizados ({anteriores.length})</summary>
          <Lista cvs={anteriores} sugerido={sugerido} />
        </details>
      )}
    </>
  )
}

function Lista({ cvs, sugerido }: { cvs: Cv[]; sugerido: number | null }) {
  return (
    <ul className="lista">
      {cvs.map((cv) => (
        <li key={cv.id}>
          <div className="encabezado">
            <b>{etiquetaBase(cv.base)} <small>n.º {cv.id}</small></b>
            <a href={urlPdfCv(cv.id)} target="_blank" rel="noreferrer">Ver PDF</a>
          </div>
          {cv.id === sugerido && <p className="destacado">Sirve para esta oferta</p>}
          <p className="detalle">{[...cv.cubre].sort().join(', ')}</p>
        </li>
      ))}
    </ul>
  )
}
