import { useEffect, useState } from 'react'
import { api, mensajeDe, type Comparacion, type Oferta } from '../api'
import { Calce } from '../Calce'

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
      {resultado && <Calce resultado={resultado} menciona={menciona} />}
      <p className="detalle">Menciona solo lo que puedas defender. Lo que no está en tu perfil no se puede guardar.</p>
      <details className="neutro">
        <summary>Ver el texto de la oferta</summary>
        <p className="texto-oferta">{oferta.texto}</p>
      </details>
    </section>
  )
}
