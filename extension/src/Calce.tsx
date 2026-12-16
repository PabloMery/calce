import type { Comparacion } from './api'

/** Cuánto calza el perfil con la oferta: un tramo por requisito y el detalle debajo. */
export function Calce({ resultado }: { resultado: Comparacion }) {
  const { requisitos, cumples, teFalta } = resultado
  if (requisitos.length === 0) {
    return <p className="vacio">No reconocí tecnologías en este texto. Prueba seleccionando la parte de los requisitos.</p>
  }
  return (
    <div className="calce">
      <p className="cifra"><b>{cumples.length} de {requisitos.length}</b> requisitos cumplidos</p>
      <div className="medidor" aria-hidden="true">
        {requisitos.map((r, i) => <span key={r} className={i < cumples.length ? 'lleno' : ''} />)}
      </div>
      <Lista titulo="Cumples" items={cumples} clase="si" />
      <Lista titulo="Te falta" items={teFalta} clase="no" />
      <p className="detalle">Calce solo reconoce las tecnologías de su catálogo y las de tu perfil. Revisa también el texto de la oferta.</p>
    </div>
  )
}

function Lista({ titulo, items, clase }: { titulo: string; items: string[]; clase: string }) {
  if (items.length === 0) return null
  return (
    <>
      <h2>{titulo}</h2>
      <ul className={`etiquetas ${clase}`}>
        {items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    </>
  )
}
