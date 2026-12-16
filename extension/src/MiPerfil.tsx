import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, mensajeDe, separarHabilidades } from './api'

export function MiPerfil({ version, alGuardar }: { version: number; alGuardar: () => void }) {
  const [nombre, setNombre] = useState('')
  const [habilidades, setHabilidades] = useState('')
  const [aviso, setAviso] = useState('')
  const editado = useRef(false) // una recarga no debe pisar lo que estés escribiendo

  useEffect(() => {
    api.verPerfil()
      .then((p) => {
        if (editado.current) return
        setNombre(p.nombre); setHabilidades([...p.habilidades].sort().join(', '))
      })
      .catch(() => { /* sin perfil o sin backend: Panel muestra el motivo */ })
  }, [version])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    try {
      const p = await api.guardarPerfil(nombre, separarHabilidades(habilidades))
      editado.current = false
      setHabilidades([...p.habilidades].sort().join(', '))
      setAviso('Perfil guardado.')
      alGuardar()
    } catch (e) {
      setAviso(mensajeDe(e))
    }
  }

  return (
    <form onSubmit={guardar} onChange={() => { editado.current = true; setAviso('') }}>
      <label>Nombre
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} required />
      </label>
      <label>Habilidades, separadas por coma
        <textarea rows={7} value={habilidades} onChange={(e) => setHabilidades(e.target.value)} />
      </label>
      <p className="detalle">Pon solo lo que puedas defender en una entrevista. Si cambias tus habilidades,
        los CV guardados quedan desactualizados.</p>
      <button>Guardar perfil</button>
      <p role="status">{aviso}</p>
    </form>
  )
}
