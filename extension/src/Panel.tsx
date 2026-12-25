import { useCallback, useEffect, useState, type KeyboardEvent } from 'react'
import { alCambiarEnOtraPestana, api, avisarCambio, ErrorApi, mensajeDe, type Cv, type Oferta, type Postulacion } from './api'
import { MiPlan } from './MiPlan'
import { MiPerfil } from './MiPerfil'
import { MisCv } from './MisCv'
import { MisPostulaciones } from './MisPostulaciones'
import { Permiso } from './Permiso'
import { Respaldo } from './Respaldo'
import { estadoRespaldo } from './copia'
import { PegarOferta, VistaOferta } from './VistaOferta'

const PESTANAS = [
  { id: 'oferta', nombre: 'Oferta' },
  { id: 'cv', nombre: 'CV' },
  { id: 'postulaciones', nombre: 'Postulaciones' },
  { id: 'perfil', nombre: 'Perfil' },
] as const
type Pestana = (typeof PESTANAS)[number]['id']

export function Panel() {
  const [pestana, setPestana] = useState<Pestana>('oferta')
  const [oferta, setOferta] = useState<Oferta | null>(null)
  const [sugerido, setSugerido] = useState<number | null>(null)
  const [cvs, setCvs] = useState<Cv[]>([])
  const [postulaciones, setPostulaciones] = useState<Postulacion[]>([])
  const [respaldo, setRespaldo] = useState<{ ultimo: string | null; haceFalta: boolean }>({ ultimo: null, haceFalta: false })
  const [error, setError] = useState('')
  // al cambiar, se vuelve a pedir todo lo guardado
  const [version, setVersion] = useState(0)
  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    chrome.storage.session.get('oferta').then((d) => setOferta((d.oferta as Oferta) ?? null))
    const alCambiar = (cambios: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'session' || !cambios.oferta) return
      setOferta((cambios.oferta.newValue as Oferta) ?? null)
      setPestana('oferta')
    }
    chrome.storage.onChanged.addListener(alCambiar)
    return () => chrome.storage.onChanged.removeListener(alCambiar)
  }, [])

  useEffect(() => alCambiarEnOtraPestana(recargar), [recargar])

  useEffect(() => {
    let vigente = true
    estadoRespaldo().then((r) => { if (vigente) setRespaldo(r) }).catch(() => { /* abajo se muestra el motivo */ })
    Promise.all([api.listarCvs(), api.listarPostulaciones()])
      .then(([c, p]) => {
        if (!vigente) return
        setCvs(c); setPostulaciones(p); setError('')
      })
      .catch((e) => {
        if (!vigente) return
        setError(e instanceof ErrorApi && e.status === 404
          ? 'Guarda tu perfil para empezar a comparar ofertas, o importa un respaldo en la pestaña Perfil.' : mensajeDe(e))
      })
    return () => { vigente = false }
  }, [version])

  function moverConFlechas(e: KeyboardEvent) {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!paso) return
    const actual = PESTANAS.findIndex((p) => p.id === pestana)
    const { id } = PESTANAS[(actual + paso + PESTANAS.length) % PESTANAS.length]
    setPestana(id)
    document.getElementById(`pestana-${id}`)?.focus()
  }

  const contenido: Record<Pestana, React.ReactNode> = {
    oferta: oferta
      // la key reinicia el formulario y los resultados al elegir otra oferta
      ? <VistaOferta key={oferta.url + oferta.texto} oferta={oferta} version={version} cvs={cvs}
          alComparar={setSugerido} alGuardar={recargar} />
      : <PegarOferta />,
    cv: <MisCv cvs={cvs} postulaciones={postulaciones} sugerido={sugerido} alBorrar={recargar} />,
    postulaciones: <MisPostulaciones postulaciones={postulaciones} cvs={cvs} sugerido={sugerido}
      alCambiar={recargar} />,
    perfil: <>
      <MiPerfil version={version} alGuardar={recargar} />
      <MiPlan version={version} alCambiar={() => { recargar(); avisarCambio() }} />
      <Respaldo ultimo={respaldo.ultimo} cvs={cvs.length} postulaciones={postulaciones.length} alCambiar={recargar} />
    </>,
  }

  return (
    <>
      <h1 className="oculto">Calce</h1>
      <div className="pestanas" role="tablist" aria-label="Secciones" onKeyDown={moverConFlechas}>
        {PESTANAS.map(({ id, nombre }) => (
          <button key={id} id={`pestana-${id}`} role="tab" aria-selected={pestana === id}
            aria-controls={`panel-${id}`} tabIndex={pestana === id ? 0 : -1} onClick={() => setPestana(id)}>
            {nombre}
          </button>
        ))}
      </div>
      <main>
        <Permiso alPermitir={recargar} />
        {error && (
          <div className="alerta" role="alert">
            <p>{error}</p>
            <button className="secundario" onClick={recargar}>Reintentar</button>
          </div>
        )}
        {respaldo.haceFalta && pestana !== 'perfil' && (
          <p className="detalle recordatorio">⚠ Tus datos solo están en este navegador.{' '}
            <button className="enlace" onClick={() => setPestana('perfil')}>Guardar un respaldo</button>
          </p>
        )}
        {/* se ocultan en vez de desmontarse para no perder lo que estés escribiendo */}
        {PESTANAS.map(({ id }) => (
          <section key={id} id={`panel-${id}`} role="tabpanel" aria-labelledby={`pestana-${id}`}
            hidden={pestana !== id}>
            {contenido[id]}
          </section>
        ))}
      </main>
    </>
  )
}
