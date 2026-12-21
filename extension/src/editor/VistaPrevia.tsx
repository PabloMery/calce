import { useEffect, useState } from 'react'
import { api, mensajeDe, type ContenidoCv } from '../api'
import { EJEMPLO, estaEnBlanco } from './contenido'

const ESPERA = 1000 // ms sin escribir antes de pedirla: menos peticiones al motor, y sigue sintiéndose inmediata

/** La dibuja el backend con la plantilla del PDF, así no hay dos diseños que mantener iguales. */
export function VistaPrevia({ contenido, alMencionar }: {
  contenido: ContenidoCv
  alMencionar: (r: { menciona: string[]; fueraDelPerfil: string[] }) => void
}) {
  const [html, setHtml] = useState('')
  const [error, setError] = useState('')
  const enBlanco = estaEnBlanco(contenido)

  useEffect(() => {
    let vigente = true
    const reloj = setTimeout(() => {
      api.vistaPrevia(enBlanco ? EJEMPLO : contenido)
        .then((r) => { if (vigente) { setHtml(r.html); setError(''); alMencionar(enBlanco ? { menciona: [], fueraDelPerfil: [] } : r) } })
        .catch((e) => { if (vigente) setError(mensajeDe(e)) })
    }, ESPERA)
    return () => { vigente = false; clearTimeout(reloj) }
  }, [contenido, enBlanco, alMencionar])

  return (
    <aside className="vista" id="vista" aria-labelledby="vista-titulo">
      <h2 id="vista-titulo">{enBlanco ? 'Ejemplo' : 'Vista previa'}</h2>
      <p className="detalle">
        {enBlanco
          ? 'Datos ficticios. Cuando empieces a escribir, aquí verás tu CV.'
          : 'Incluye lo que aún no guardas. El corte de líneas puede variar un poco en el PDF.'}
      </p>
      {error && <p className="error" role="alert">No se pudo actualizar la vista previa: {error}</p>}
      {/* sandbox vacío: solo se dibuja, no ejecuta nada */}
      <div className="hoja"><iframe title="Vista previa del CV" sandbox="" srcDoc={html} /></div>
    </aside>
  )
}
