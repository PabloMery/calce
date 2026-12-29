import { useEffect, useState, type FormEvent } from 'react'
import { api, ErrorApi, mensajeDe, nombreCv, type Comparacion, type Cv, type Oferta } from './api'
import { Calce } from './Calce'
import { Descargar } from './Descargar'

/** Para páginas que no dejan seleccionar, PDF o correos. Panel escucha el cambio en storage. */
export function PegarOferta() {
  const [texto, setTexto] = useState('')

  function comparar(evento: FormEvent) {
    evento.preventDefault()
    chrome.storage.session.set({ oferta: { texto: texto.trim(), url: '', titulo: '' } satisfies Oferta })
  }

  return (
    <form onSubmit={comparar}>
      <p>Selecciona el texto de una oferta, haz clic derecho y elige <b>Comparar con Calce</b>.</p>
      <label>O pega el texto aquí
        <textarea rows={8} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <button disabled={!texto.trim()}>Comparar</button>
    </form>
  )
}

const lista = new Intl.ListFormat('es', { type: 'conjunction' })

/** Cuánto de lo que cumples menciona el CV sugerido. */
export function explicar(cumples: number, faltan: string[]) {
  if (faltan.length === 0) return 'Menciona todo lo que pide la oferta y está en tu perfil.'
  return `Menciona ${cumples - faltan.length} de las ${cumples} habilidades que pide la oferta y tienes. `
    + `No menciona: ${lista.format(faltan)}.`
}

export function VistaOferta({ oferta, version, cvs, alComparar, alGuardar }: {
  oferta: Oferta
  version: number
  cvs: Cv[]
  alComparar: (cvSugerido: number | null) => void
  alGuardar: () => void
}) {
  const [resultado, setResultado] = useState<Comparacion | null>(null)
  const [fallo, setFallo] = useState('')
  const [titulo, setTitulo] = useState(oferta.titulo)
  const [empresa, setEmpresa] = useState('')
  const [url, setUrl] = useState(oferta.url)
  const [aviso, setAviso] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let vigente = true
    api.comparar(oferta)
      .then((r) => {
        if (!vigente) return
        setResultado(r); setFallo('')
        alComparar(r.sugerencia?.cvId ?? null)
      })
      .catch((e) => {
        if (!vigente) return
        setResultado(null); setFallo(mensajeDe(e))
        alComparar(null)
      })
    return () => { vigente = false }
  }, [oferta, version, alComparar])

  useEffect(() => () => alComparar(null), [alComparar])

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setGuardando(true)
    setAviso('')
    try {
      await api.guardarPostulacion({ ...oferta, titulo, empresa, url })
      setAviso('Postulación guardada.')
      alGuardar()
    } catch (e) {
      setAviso(e instanceof ErrorApi && e.status === 409 ? 'Ya guardaste esta oferta.' : mensajeDe(e))
    } finally {
      setGuardando(false)
    }
  }

  const sugerencia = resultado?.sugerencia
  const cv = cvs.find((c) => c.id === sugerencia?.cvId)

  return (
    <>
      {/* siempre presente: así un lector de pantalla también anuncia cuando termina */}
      <p role="status" className={resultado ? 'oculto' : 'vacio'}>
        {!resultado && !fallo && <span className="giro" aria-hidden="true" />}
        {resultado ? `Comparación lista: cumples ${resultado.cumples.length} de ${resultado.requisitos.length} requisitos.`
          : fallo ? `No se pudo comparar esta oferta. ${fallo}` : 'Comparando… La primera vez puede tardar unos 15 segundos.'}
      </p>
      {resultado && (
        <Calce resultado={resultado}
          menciona={sugerencia ? resultado.cumples.filter((h) => !sugerencia.faltan.includes(h)) : undefined} />
      )}
      {cv && sugerencia && resultado && (
        <div className="sugerido">
          <p>Tu CV más cercano es <b>{nombreCv(cv)}</b>. {explicar(resultado.cumples.length, sugerencia.faltan)}</p>
          <p className="fila">
            <a className="boton" href={`editor.html?cv=${cv.id}&adaptar=1`} target="_blank" rel="noreferrer">
              Adaptar a esta oferta
            </a>
            <Descargar pedir={() => api.pdfDeCv(cv.id)}>Ver PDF</Descargar>
          </p>
        </div>
      )}
      {resultado && !sugerencia && resultado.cumples.length > 0 && (
        <p className="sugerido">Ningún CV al día menciona lo que cumples. Crea o edita uno en la pestaña CV.</p>
      )}

      {resultado && resultado.requisitos.length > 0 && (
        <p className="detalle">Calce solo reconoce las tecnologías de su catálogo y las de tu perfil. Revisa también el texto de la oferta.</p>
      )}

      <form className="separado" onSubmit={guardar}>
        <label>Cargo
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={200} required />
        </label>
        <label>Empresa
          <input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={200} />
        </label>
        <label>Enlace de la oferta
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
        </label>
        <div className="fila">
          <button disabled={guardando}>Guardar postulación</button>
          <button type="button" className="secundario" onClick={() => chrome.storage.session.remove('oferta')}>
            Otra oferta
          </button>
        </div>
        <p role="status">{aviso}</p>
      </form>
    </>
  )
}
