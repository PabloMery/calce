import { useEffect, useState } from 'react'
import { api, mensajeDe, type Comparacion, type Oferta } from '../api'

/** Lo que pide la oferta, según lo que el CV menciona en este momento. */
export function Requisitos({ oferta, menciona }: { oferta: Oferta; menciona: string[] }) {
  const [resultado, setResultado] = useState<Comparacion | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    api.comparar(oferta.texto)
      .then((r) => { if (vigente) setResultado(r) })
      .catch((e) => { if (vigente) setError(mensajeDe(e)) })
    return () => { vigente = false }
  }, [oferta])

  return (
    <section className="requisitos" aria-labelledby="requisitos-titulo">
      <h2 id="requisitos-titulo">Lo que pide la oferta{oferta.titulo && `: ${oferta.titulo}`}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {resultado && (
        <>
          <Lista titulo="Ya lo menciona" clase="si" items={resultado.cumples.filter((h) => menciona.includes(h))} />
          <Lista titulo="Está en tu perfil, pero no en este CV" clase="falta"
            items={resultado.cumples.filter((h) => !menciona.includes(h))} />
          <Lista titulo="No está en tu perfil" clase="no" items={resultado.teFalta} />
          <p className="detalle">Menciona solo lo que puedas defender. Lo que no está en tu perfil no se puede guardar.</p>
        </>
      )}
      <details className="neutro">
        <summary>Ver el texto de la oferta</summary>
        <p className="texto-oferta">{oferta.texto}</p>
      </details>
    </section>
  )
}

function Lista({ titulo, items, clase }: { titulo: string; items: string[]; clase: string }) {
  if (items.length === 0) return null
  return (
    <>
      <h3>{titulo}</h3>
      <ul className={`etiquetas ${clase}`} aria-label={titulo}>{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </>
  )
}
