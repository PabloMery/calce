import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'

/** Lista de grupos de campos que se pueden ordenar y quitar, también con el teclado. */
export function Bloques<T>({ id, nombre, items, alCambiar, alQuitar, children }: {
  id: string
  nombre: string
  items: T[]
  alCambiar: (items: T[]) => void
  alQuitar: (items: T[]) => void
  children: (item: T, cambiar: (cambios: Partial<T>) => void, id: string) => ReactNode
}) {
  function mover(i: number, paso: 1 | -1) {
    const destino = i + paso
    const nuevos = [...items]
    ;[nuevos[i], nuevos[destino]] = [nuevos[destino], nuevos[i]]
    flushSync(() => alCambiar(nuevos))
    // el foco sigue al bloque; en un extremo, el botón usado queda desactivado
    const [mismo, otro] = paso === 1 ? ['bajar', 'subir'] : ['subir', 'bajar']
    const enExtremo = destino === (paso === 1 ? items.length - 1 : 0)
    document.getElementById(`${id}-${destino}-${enExtremo ? otro : mismo}`)?.focus()
  }

  return items.map((item, i) => {
    const propio = `${id}-${i}`
    const etiqueta = `${nombre} ${i + 1}`
    return (
      <fieldset key={i} className="bloque">
        <legend>{etiqueta}</legend>
        {children(item, (cambios) => alCambiar(items.map((x, j) => (j === i ? { ...x, ...cambios } : x))), propio)}
        <div className="fila">
          <button type="button" id={`${propio}-subir`} className="secundario" disabled={i === 0}
            aria-label={`Subir ${etiqueta}`} onClick={() => mover(i, -1)}>↑ Subir</button>
          <button type="button" id={`${propio}-bajar`} className="secundario" disabled={i === items.length - 1}
            aria-label={`Bajar ${etiqueta}`} onClick={() => mover(i, 1)}>↓ Bajar</button>
          <button type="button" className="peligro" aria-label={`Quitar ${etiqueta}`}
            onClick={() => alQuitar(items.filter((_, j) => j !== i))}>Quitar {nombre.toLowerCase()}</button>
        </div>
      </fieldset>
    )
  })
}
