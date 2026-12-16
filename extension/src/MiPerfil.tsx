import { useEffect, useRef, useState, type FormEvent } from 'react'
import { agregarHabilidades, api, mensajeDe } from './api'

const VACIO = { nombre: '', habilidades: [] as string[] }

export function MiPerfil({ version, alGuardar }: { version: number; alGuardar: () => void }) {
  const [guardado, setGuardado] = useState(VACIO) // a lo que vuelve "Deshacer cambios"
  const [nombre, setNombre] = useState(VACIO.nombre)
  const [habilidades, setHabilidades] = useState(VACIO.habilidades)
  const [nueva, setNueva] = useState('')
  const [aviso, setAviso] = useState('')
  const editado = useRef(false) // una recarga no debe pisar lo que estés escribiendo
  const campoNueva = useRef<HTMLInputElement>(null)
  const hayCambios = nombre !== guardado.nombre || habilidades !== guardado.habilidades || nueva !== ''

  useEffect(() => {
    api.verPerfil()
      .then((p) => {
        if (!editado.current) mostrar({ nombre: p.nombre, habilidades: [...p.habilidades].sort() })
      })
      .catch(() => { /* sin perfil o sin backend: Panel muestra el motivo */ })
  }, [version])

  function mostrar(perfil: typeof VACIO) {
    editado.current = false
    setGuardado(perfil)
    setNombre(perfil.nombre)
    setHabilidades(perfil.habilidades)
    setNueva('')
  }

  function marcarCambio() {
    editado.current = true
    setAviso('Tienes cambios sin guardar.')
  }

  function cambiarLista(lista: string[]) {
    setHabilidades(lista)
    marcarCambio()
    campoNueva.current?.focus()
  }

  function agregar() {
    if (!nueva.trim()) return
    cambiarLista(agregarHabilidades(habilidades, nueva))
    setNueva('')
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    try {
      // incluye lo que quedó escrito sin pulsar ✓
      const p = await api.guardarPerfil(nombre, agregarHabilidades(habilidades, nueva))
      mostrar({ nombre: p.nombre, habilidades: [...p.habilidades].sort() })
      setAviso('Perfil guardado.')
      alGuardar()
    } catch (e) {
      setAviso(mensajeDe(e))
    }
  }

  return (
    <form onSubmit={guardar} onChange={marcarCambio}>
      <label>Nombre
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} required />
      </label>
      <label htmlFor="nueva-habilidad">Agregar habilidad</label>
      <div className="agregar">
        <input id="nueva-habilidad" ref={campoNueva} value={nueva} placeholder="Por ejemplo, Java"
          onChange={(e) => setNueva(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar() } }} />
        <button type="button" aria-label="Agregar" title="Agregar" onClick={agregar}>✓</button>
      </div>
      <ul className="habilidades" aria-label="Tus habilidades">
        {habilidades.map((h) => (
          <li key={h}>
            <button type="button" aria-label={`Quitar ${h}`} title={`Quitar ${h}`}
              onClick={() => cambiarLista(habilidades.filter((otra) => otra !== h))}>{h}</button>
          </li>
        ))}
      </ul>
      <p className="detalle">Pon solo lo que puedas defender en una entrevista. Si quitas una habilidad,
        los CV que la mencionan quedan desactualizados.</p>
      <div className="fila">
        <button>Guardar perfil</button>
        {hayCambios && (
          <button type="button" className="secundario"
            onClick={() => { mostrar(guardado); setAviso('Cambios deshechos.') }}>Deshacer cambios</button>
        )}
      </div>
      <p role="status">{aviso}</p>
    </form>
  )
}
