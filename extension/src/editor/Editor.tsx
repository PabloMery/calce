import { useEffect, useState, type FormEvent } from 'react'
import {
  api, avisarCambio, BASES, etiquetaBase, mensajeDe, urlPdfCv, type BaseCv, type ContenidoCv, type Seccion,
} from '../api'
import { Bloques } from './Bloques'

const seccion = (titulo: string): Seccion => ({ titulo, parrafos: [], categorias: [], entradas: [] })

const NUEVO: ContenidoCv = {
  nombre: '', titulo: '', contacto: [],
  secciones: ['RESUMEN', 'COMPETENCIAS TÉCNICAS', 'EXPERIENCIA', 'PROYECTOS', 'EDUCACIÓN'].map(seccion),
}

/** Crea un CV (sin id) o edita uno guardado. */
export function Editor({ id: idInicial }: { id: number | null }) {
  const [id, setId] = useState(idInicial)
  const [base, setBase] = useState<BaseCv>('GENERAL')
  const [contenido, setContenido] = useState<ContenidoCv | null>(null)
  const [guardado, setGuardado] = useState<ContenidoCv | null>(null)
  const [quitado, setQuitado] = useState<ContenidoCv | null>(null) // a lo que vuelve "Deshacer"
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const hayCambios = contenido !== guardado

  useEffect(() => {
    let vigente = true
    const pedido = idInicial === null
      ? api.verPerfil().then((p) => ({ ...NUEVO, nombre: p.nombre }))
      : api.verCv(idInicial).then((cv) => { if (vigente) setBase(cv.base); return cv.contenido })
    pedido
      .then((c) => { if (vigente) { setContenido(c); setGuardado(c) } })
      .catch((e) => { if (vigente) setError(mensajeDe(e)) })
    return () => { vigente = false }
  }, [idInicial])

  useEffect(() => {
    if (!hayCambios) return
    const alSalir = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', alSalir)
    return () => window.removeEventListener('beforeunload', alSalir)
  }, [hayCambios])

  if (!contenido) {
    return <main className="editor">{error ? <p className="error" role="alert">{error}</p> : <p>Cargando…</p>}</main>
  }

  function cambiar(cambios: Partial<ContenidoCv>) {
    setContenido((c) => c && { ...c, ...cambios })
    setQuitado(null)
    setAviso('')
  }

  function quitar(cambios: Partial<ContenidoCv>) {
    cambiar(cambios)
    setQuitado(contenido)
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (!contenido) return
    setGuardando(true)
    setError('')
    setAviso('')
    try {
      const cv = id === null ? await api.crearCv(base, contenido) : await api.editarCv(id, contenido)
      setId(cv.id)
      setGuardado(contenido) // si seguiste escribiendo mientras guardaba, eso queda pendiente
      history.replaceState(null, '', `?cv=${cv.id}`) // recargar abre este CV, no otro nuevo
      setAviso(cv.desactualizado
        ? 'CV guardado, pero hay uno más nuevo de este tipo: las sugerencias usarán ese.' : 'CV guardado.')
      avisarCambio()
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <main className="editor">
      <h1>{id === null ? 'Nuevo CV' : `CV ${etiquetaBase(base)} n.º ${id}`}</h1>
      <form onSubmit={guardar}>
        {id === null && (
          <label>Tipo
            <select value={base} onChange={(e) => setBase(e.target.value as BaseCv)}>
              {BASES.map((b) => <option key={b} value={b}>{etiquetaBase(b)}</option>)}
            </select>
            <small>Si ya tienes uno de este tipo, el nuevo lo reemplaza en las sugerencias.</small>
          </label>
        )}
        <label>Nombre
          <input value={contenido.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} required />
        </label>
        <label>Título profesional
          <input value={contenido.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} />
        </label>
        <Lineas etiqueta="Contacto" ayuda="Un dato por línea: correo, teléfono, enlaces."
          valor={contenido.contacto} alCambiar={(contacto) => cambiar({ contacto })} />

        <Bloques id="seccion" nombre="Sección" items={contenido.secciones}
          alCambiar={(secciones) => cambiar({ secciones })} alQuitar={(secciones) => quitar({ secciones })}>
          {(s, cambiarSeccion, idSeccion) => (
            <CamposSeccion s={s} id={idSeccion} alCambiar={cambiarSeccion}
              alQuitar={(cambios) => quitar({
                secciones: contenido.secciones.map((x) => (x === s ? { ...x, ...cambios } : x)),
              })} />
          )}
        </Bloques>
        <button type="button" className="secundario"
          onClick={() => cambiar({ secciones: [...contenido.secciones, seccion('')] })}>Agregar sección</button>

        <div className="acciones">
          {error && <p className="error" role="alert">{error}</p>}
          <div className="fila">
            <button disabled={guardando || (id !== null && !hayCambios)}>Guardar CV</button>
            {quitado && (
              <button type="button" className="secundario" autoFocus
                onClick={() => { setContenido(quitado); setQuitado(null) }}>Deshacer quitar</button>
            )}
            {id !== null && (
              <a href={urlPdfCv(id)} target="_blank" rel="noreferrer">
                {hayCambios ? 'Ver PDF de lo último guardado' : 'Ver PDF'}
              </a>
            )}
            <span role="status">{aviso || (hayCambios ? 'Tienes cambios sin guardar.' : '')}</span>
          </div>
        </div>
      </form>
    </main>
  )
}

function CamposSeccion({ s, id, alCambiar, alQuitar }: {
  s: Seccion
  id: string
  alCambiar: (cambios: Partial<Seccion>) => void
  alQuitar: (cambios: Partial<Seccion>) => void
}) {
  const vacia = !s.parrafos.length && !s.categorias.length && !s.entradas.length
  return (
    <>
      <label>Título de la sección
        <input value={s.titulo} onChange={(e) => alCambiar({ titulo: e.target.value })} required />
      </label>
      {s.parrafos.length > 0 && (
        <Lineas etiqueta="Texto" ayuda="Un párrafo por línea."
          valor={s.parrafos} alCambiar={(parrafos) => alCambiar({ parrafos })} />
      )}
      <Bloques id={`${id}-categoria`} nombre="Categoría" items={s.categorias}
        alCambiar={(categorias) => alCambiar({ categorias })} alQuitar={(categorias) => alQuitar({ categorias })}>
        {(c, cambiar) => (
          <>
            <label>Nombre de la categoría
              <input value={c.nombre} placeholder="Por ejemplo, Bases de datos" required
                onChange={(e) => cambiar({ nombre: e.target.value })} />
            </label>
            <label>Contenido
              <input value={c.texto} required onChange={(e) => cambiar({ texto: e.target.value })} />
            </label>
          </>
        )}
      </Bloques>
      <Bloques id={`${id}-entrada`} nombre="Entrada" items={s.entradas}
        alCambiar={(entradas) => alCambiar({ entradas })} alQuitar={(entradas) => alQuitar({ entradas })}>
        {(e, cambiar) => (
          <>
            <label>Cargo, proyecto o título
              <input value={e.titulo} required onChange={(ev) => cambiar({ titulo: ev.target.value })} />
            </label>
            <label>Detalle
              <input value={e.detalle} placeholder="Empresa, fechas, tecnologías"
                onChange={(ev) => cambiar({ detalle: ev.target.value })} />
            </label>
            <Lineas etiqueta="Logros" ayuda="Uno por línea; cada línea es una viñeta."
              valor={e.logros} alCambiar={(logros) => cambiar({ logros })} />
          </>
        )}
      </Bloques>
      <div className="fila">
        {vacia && (
          <button type="button" className="secundario" onClick={() => alCambiar({ parrafos: [''] })}>
            Agregar texto
          </button>
        )}
        {(vacia || s.categorias.length > 0) && (
          <button type="button" className="secundario"
            onClick={() => alCambiar({ categorias: [...s.categorias, { nombre: '', texto: '' }] })}>
            Agregar categoría
          </button>
        )}
        {(vacia || s.entradas.length > 0) && (
          <button type="button" className="secundario"
            onClick={() => alCambiar({ entradas: [...s.entradas, { titulo: '', detalle: '', logros: [] }] })}>
            Agregar entrada
          </button>
        )}
      </div>
      {vacia && <small>Vacía: no aparecerá en el PDF.</small>}
    </>
  )
}

/** Una lista de textos como líneas: se ordena y se borra escribiendo. El backend quita las vacías. */
function Lineas({ etiqueta, ayuda, valor, alCambiar }: {
  etiqueta: string; ayuda: string; valor: string[]; alCambiar: (valor: string[]) => void
}) {
  return (
    <label>{etiqueta}
      <textarea rows={Math.max(2, valor.length + 1)} value={valor.join('\n')}
        onChange={(e) => alCambiar(e.target.value.split('\n'))} />
      <small>{ayuda}</small>
    </label>
  )
}
