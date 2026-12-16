import { useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

/** Lista de grupos de campos que se pueden plegar, ordenar y quitar, también con el teclado. */
export function Bloques<T>({ id, nombre, nivel: Titulo, items, tituloDe, alCambiar, alQuitar, children }: {
  id: string
  nombre: string
  nivel: 'h2' | 'h3'
  items: T[]
  tituloDe: (item: T) => string
  alCambiar: (items: T[]) => void
  alQuitar: (items: T[]) => void
  children: (item: T, cambiar: (cambios: Partial<T>) => void, id: string) => ReactNode
}) {
  const [plegados, setPlegados] = useState<boolean[]>([]) // por posición; lo que falta está abierto

  const plegar = (i: number, valor: boolean) =>
    setPlegados((p) => items.map((_, j) => (j === i ? valor : !!p[j])))

  function mover(i: number, paso: 1 | -1) {
    const destino = i + paso
    const intercambiar = <U,>(lista: U[]) =>
      lista.map((x, j) => (j === i ? lista[destino] : j === destino ? lista[i] : x))
    flushSync(() => {
      alCambiar(intercambiar(items))
      setPlegados((p) => intercambiar(items.map((_, j) => !!p[j])))
    })
    // el foco sigue al bloque; en un extremo, el botón usado queda desactivado
    const [mismo, otro] = paso === 1 ? ['bajar', 'subir'] : ['subir', 'bajar']
    const enExtremo = destino === (paso === 1 ? items.length - 1 : 0)
    document.getElementById(`${id}-${destino}-${enExtremo ? otro : mismo}`)?.focus()
  }

  function quitar(i: number) {
    setPlegados([]) // "Deshacer" lo devuelve a su lugar: mejor todo abierto que plegar el equivocado
    alQuitar(items.filter((_, j) => j !== i))
  }

  return items.map((item, i) => {
    const propio = `${id}-${i}`
    const etiqueta = `${nombre} ${i + 1}`
    const plegado = !!plegados[i]
    return (
      <div key={i} className={`bloque ${Titulo}`} role="group" aria-label={etiqueta}>
        <div className="cabecera">
          <Titulo>
            <button type="button" className="plegar" aria-expanded={!plegado} aria-controls={`${propio}-campos`}
              onClick={() => plegar(i, !plegado)}>
              <span className="flecha" aria-hidden="true">▾</span>{tituloDe(item) || etiqueta}
            </button>
          </Titulo>
          <button type="button" id={`${propio}-subir`} className="icono" disabled={i === 0}
            title="Subir" aria-label={`Subir ${etiqueta}`} onClick={() => mover(i, -1)}>↑</button>
          <button type="button" id={`${propio}-bajar`} className="icono" disabled={i === items.length - 1}
            title="Bajar" aria-label={`Bajar ${etiqueta}`} onClick={() => mover(i, 1)}>↓</button>
          <button type="button" className="icono quitar" title={`Quitar ${nombre.toLowerCase()}`}
            aria-label={`Quitar ${etiqueta}`} onClick={() => quitar(i)}>✕</button>
        </div>
        {/* un campo obligatorio vacío dentro de un bloque plegado impediría guardar sin decir por qué */}
        <div id={`${propio}-campos`} className="campos" hidden={plegado}
          onInvalidCapture={() => { if (plegado) flushSync(() => plegar(i, false)) }}>
          {children(item, (cambios) => alCambiar(items.map((x, j) => (j === i ? { ...x, ...cambios } : x))), propio)}
        </div>
      </div>
    )
  })
}
