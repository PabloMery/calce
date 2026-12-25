import { useEffect, useState } from 'react'
import { api, ErrorApi, mensajeDe, ritmo, type ContenidoCv } from '../api'
import { EJEMPLO, estaEnBlanco } from './contenido'

const ESPERA = 1000 // ms sin escribir antes de pedirla: menos peticiones al motor, y sigue sintiéndose inmediata
const LIMITE_POR_DEFECTO = 300 // si el backend no informa su límite
const AVISAR_DESDE = 0.2 // fracción del límite que queda al avisar que se está llegando al tope

/** La dibuja el backend con la plantilla del PDF, así no hay dos diseños que mantener iguales. */
export function VistaPrevia({ contenido, alMencionar }: {
  contenido: ContenidoCv
  alMencionar: (r: { menciona: string[]; fueraDelPerfil: string[] }) => void
}) {
  const [html, setHtml] = useState('')
  const [error, setError] = useState('')
  const [pausa, setPausa] = useState<number | null>(null) // segundos que faltan para reanudar tras llegar al límite
  const [quedan, setQuedan] = useState<number | null>(null) // actualizaciones restantes, solo si ya queda poco
  const enBlanco = estaEnBlanco(contenido)

  const pausada = pausa !== null

  // Mientras está en pausa no se pide nada; al reanudar, el efecto de abajo pide lo que hay escrito ahora
  useEffect(() => {
    if (pausa === null) return
    const reloj = setTimeout(() => setPausa(pausa > 1 ? pausa - 1 : null), 1000)
    return () => clearTimeout(reloj)
  }, [pausa])

  useEffect(() => {
    if (pausada) return
    let vigente = true
    const reloj = setTimeout(() => {
      api.vistaPrevia(enBlanco ? EJEMPLO : contenido)
        .then((r) => {
          if (!vigente) return
          setHtml(r.html); setError('')
          const actual = ritmo()
          setQuedan(actual && actual.restantes <= actual.limite * AVISAR_DESDE ? actual.restantes : null)
          alMencionar(enBlanco ? { menciona: [], fueraDelPerfil: [] } : r)
        })
        .catch((e) => {
          if (!vigente) return
          // Con 429 se conserva la vista anterior y se explica la pausa en vez de mostrar un error
          if (e instanceof ErrorApi && e.status === 429) { setError(''); setQuedan(null); setPausa(e.espera ?? 60) } else setError(mensajeDe(e))
        })
    }, ESPERA)
    return () => { vigente = false; clearTimeout(reloj) }
  }, [contenido, enBlanco, alMencionar, pausada])

  return (
    <aside className="vista" id="vista" aria-labelledby="vista-titulo">
      <h2 id="vista-titulo">{enBlanco ? 'Ejemplo' : 'Vista previa'}</h2>
      <p className="detalle">
        {enBlanco
          ? 'Datos ficticios. Cuando empieces a escribir, aquí verás tu CV.'
          : 'Incluye lo que aún no guardas. El corte de líneas puede variar un poco en el PDF.'}
      </p>
      {pausa !== null && (
        <p className="aviso-vista" role="status">
          <span className="marca" aria-hidden="true">⏸</span>
          <span>
            Vista previa en pausa: hasta {ritmo()?.limite ?? LIMITE_POR_DEFECTO} actualizaciones por minuto.
            Se reanuda sola <span aria-hidden="true">en {pausa} s</span>
            <span className="oculto">en menos de un minuto</span> y no pierdes nada de lo que escribiste.
          </span>
        </p>
      )}
      {pausa === null && quedan !== null && (
        <p className="aviso-vista suave" role="status">
          <span className="marca" aria-hidden="true">⚠</span>
          <span>
            Vas rápido: quedan {quedan} actualizaciones de la vista previa en este minuto.
            Si llegas a 0, se pausa unos segundos y luego sigue sola.
          </span>
        </p>
      )}
      {error && <p className="error" role="alert">No se pudo actualizar la vista previa: {error}</p>}
      {/* sandbox vacío: solo se dibuja, no ejecuta nada */}
      {/* tabIndex: en una ventana angosta la hoja se desplaza, y debe poder hacerse con el teclado */}
      <div className="hoja" tabIndex={0} role="region" aria-label="Hoja del CV">
        <iframe title="Vista previa del CV" sandbox="" srcDoc={html} />
      </div>
    </aside>
  )
}
