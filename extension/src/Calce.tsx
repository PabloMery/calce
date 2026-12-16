import type { Comparacion } from './api'

const ESTADOS = {
  si: '✓ En tu CV',
  perfil: '✓ En tu perfil',
  falta: '+ Falta en tu CV',
  no: '✕ No la tienes',
}

/**
 * Cada requisito es una pieza con un hueco. Si tu CV lo menciona, la suya encaja; si lo tienes pero
 * falta en el CV, queda separada; si no está en tu perfil, el hueco queda vacío.
 * Sin "menciona" se compara con el perfil, porque no hay un CV que mostrar.
 */
export function Calce({ resultado, menciona }: { resultado: Comparacion; menciona?: string[] }) {
  const { requisitos, cumples, teFalta } = resultado
  if (requisitos.length === 0) {
    return <p className="vacio">No reconocí tecnologías en este texto. Prueba seleccionando la parte de los requisitos.</p>
  }
  const estadoDe = (h: string) => (!menciona ? 'perfil' : menciona.includes(h) ? 'si' : 'falta')
  return (
    <div className="calce">
      <p className="cifra"><b>Cumples {cumples.length} de {requisitos.length}</b> requisitos</p>
      <ul className="piezas" aria-label="Requisitos de la oferta">
        {/* el orden no depende del CV: las filas no saltan mientras escribes */}
        {[...cumples.map((h) => [h, estadoDe(h)] as const), ...teFalta.map((h) => [h, 'no'] as const)]
          .map(([habilidad, estado]) => (
            <li key={habilidad} className={estado}>
              <span className="hueco">{habilidad}</span> <span className="pieza">{ESTADOS[estado]}</span>
            </li>
          ))}
      </ul>
    </div>
  )
}
