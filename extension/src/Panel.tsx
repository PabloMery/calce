import { useEffect, useState, type FormEvent } from 'react'
import { api, ErrorApi, separarHabilidades, type Comparacion, type Oferta } from './api'
import { MisDatos } from './MisDatos'

const mensaje = (e: unknown) => (e instanceof Error ? e.message : 'Algo salió mal.')

export function Panel() {
  const [oferta, setOferta] = useState<Oferta | null>(null)
  const [versionPerfil, setVersionPerfil] = useState(0)
  const [versionDatos, setVersionDatos] = useState(0)
  const [sugerido, setSugerido] = useState<number | null>(null)
  const recargar = () => setVersionDatos((v) => v + 1)

  useEffect(() => {
    chrome.storage.session.get('oferta').then((d) => setOferta((d.oferta as Oferta) ?? null))
    const alCambiar = (cambios: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session' && cambios.oferta) setOferta(cambios.oferta.newValue as Oferta)
    }
    chrome.storage.onChanged.addListener(alCambiar)
    return () => chrome.storage.onChanged.removeListener(alCambiar)
  }, [])

  return (
    <main>
      <h1>Calce</h1>
      {oferta ? (
        // la key reinicia el formulario y los resultados al elegir otra oferta
        <VistaOferta key={oferta.url + oferta.texto} oferta={oferta} versionPerfil={versionPerfil}
          alComparar={setSugerido} alGuardar={recargar} />
      ) : (
        <p>Selecciona el texto de una oferta, haz clic derecho y elige <b>Comparar con Calce</b>.</p>
      )}
      <MisDatos version={versionDatos} sugerido={sugerido} alCambiar={recargar} />
      <MiPerfil alGuardar={() => { setVersionPerfil((v) => v + 1); recargar() }} />
    </main>
  )
}

function VistaOferta({ oferta, versionPerfil, alComparar, alGuardar }: {
  oferta: Oferta
  versionPerfil: number
  alComparar: (cvSugerido: number | null) => void
  alGuardar: () => void
}) {
  const [resultado, setResultado] = useState<Comparacion | null>(null)
  const [error, setError] = useState('')
  const [titulo, setTitulo] = useState(oferta.titulo)
  const [empresa, setEmpresa] = useState('')
  const [aviso, setAviso] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let vigente = true
    setError('')
    alComparar(null)
    api.comparar(oferta.texto)
      .then((r) => {
        if (!vigente) return
        setResultado(r)
        alComparar(r.cvReutilizable)
      })
      .catch((e) => {
        if (!vigente) return
        setResultado(null)
        setError(e instanceof ErrorApi && e.status === 404 ? 'Primero guarda tu perfil, abajo.' : mensaje(e))
      })
    return () => { vigente = false }
  }, [oferta.texto, versionPerfil])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setGuardando(true)
    setAviso('')
    try {
      await api.guardarPostulacion({ ...oferta, titulo, empresa })
      setAviso('Postulación guardada.')
      alGuardar()
    } catch (e) {
      setAviso(e instanceof ErrorApi && e.status === 409 ? 'Ya guardaste esta oferta.' : mensaje(e))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section>
      {error && <p className="error">{error}</p>}
      {!error && !resultado && <p>Comparando…</p>}
      {resultado && resultado.requisitos.length === 0 && (
        <p>No reconocí tecnologías en el texto seleccionado.</p>
      )}
      {resultado && resultado.requisitos.length > 0 && (
        <>
          <Lista titulo="Cumples" items={resultado.cumples} clase="si" />
          <Lista titulo="Te falta" items={resultado.teFalta} clase="no" />
          {resultado.cvReutilizable !== null && (
            <p>Ya tienes un CV que sirve: <b>n.º {resultado.cvReutilizable}</b>.</p>
          )}
        </>
      )}

      <form onSubmit={guardar}>
        <label>Cargo
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} required />
        </label>
        <label>Empresa
          <input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={200} />
        </label>
        <button disabled={guardando}>Guardar postulación</button>
        <p role="status">{aviso}</p>
      </form>
    </section>
  )
}

function Lista({ titulo, items, clase }: { titulo: string; items: string[]; clase: string }) {
  return (
    <div>
      <h2>{titulo} ({items.length})</h2>
      <ul className={clase}>
        {items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    </div>
  )
}

function MiPerfil({ alGuardar }: { alGuardar: () => void }) {
  const [nombre, setNombre] = useState('')
  const [habilidades, setHabilidades] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    api.verPerfil()
      .then((p) => { setNombre(p.nombre); setHabilidades([...p.habilidades].sort().join(', ')) })
      .catch(() => { /* sin perfil o sin backend: el formulario queda vacío */ })
  }, [])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    try {
      const p = await api.guardarPerfil(nombre, separarHabilidades(habilidades))
      setHabilidades([...p.habilidades].sort().join(', '))
      setAviso('Perfil guardado.')
      alGuardar()
    } catch (e) {
      setAviso(mensaje(e))
    }
  }

  return (
    <details>
      <summary>Mi perfil</summary>
      <form onSubmit={guardar}>
        <label>Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} required />
        </label>
        <label>Habilidades (separadas por coma)
          <textarea rows={4} value={habilidades} onChange={(e) => setHabilidades(e.target.value)} />
        </label>
        <button>Guardar perfil</button>
        <p role="status">{aviso}</p>
      </form>
    </details>
  )
}
