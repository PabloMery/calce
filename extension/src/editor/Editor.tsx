import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  alCambiarEnOtraPestana, api, avisarCambio, BASES, etiquetaBase, mensajeDe, nombreCv, type BaseCv, type ContenidoCv, type Oferta,
  type Seccion,
} from '../api'
import { Descargar } from '../Descargar'
import { Bloques } from './Bloques'
import { estaEnBlanco, estaVacia, NUEVO, PISTAS_CONTACTO, seccion, tipoDeEntrada } from './contenido'
import { Importar } from './Importar'
import { Requisitos } from './Requisitos'
import { VistaPrevia } from './VistaPrevia'

const LARGO_NOMBRE = 80 // el mismo límite del motor

/** Crea un CV (sin id), edita uno guardado o, con "adaptar", parte de una copia para la oferta abierta. */
export function Editor({ id: idInicial, adaptar = false }: { id: number | null; adaptar?: boolean }) {
  const [id, setId] = useState(adaptar ? null : idInicial)
  const [adaptado, setAdaptado] = useState(adaptar)
  const [oferta, setOferta] = useState<Oferta | null>(null)
  const [{ menciona, fueraDelPerfil }, setMenciona] = useState<{ menciona: string[]; fueraDelPerfil: string[] }>(
    { menciona: [], fueraDelPerfil: [] })
  const [base, setBase] = useState<BaseCv>('GENERAL')
  const [nombre, setNombre] = useState('')
  const [nombreGuardado, setNombreGuardado] = useState('')
  const [contenido, setContenido] = useState<ContenidoCv | null>(null)
  const [guardado, setGuardado] = useState<ContenidoCv | null>(null)
  const [quitado, setQuitado] = useState<ContenidoCv | null>(null) // a lo que vuelve "Deshacer"
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [importado, setImportado] = useState(false)
  const [error, setError] = useState('')
  const [sinCupo, setSinCupo] = useState<number | null>(null) // el límite alcanzado, antes de empezar a escribir
  const botonDeshacer = useRef<HTMLButtonElement>(null)
  const hayCambios = contenido !== guardado || nombre !== nombreGuardado

  // el botón que se usó para quitar ya no existe: el foco pasa a "Deshacer"
  useEffect(() => { if (quitado) botonDeshacer.current?.focus() }, [quitado])

  useEffect(() => {
    let vigente = true
    const pedido = idInicial === null
      ? api.verPerfil().then((p) => ({ ...NUEVO, nombre: p.nombre }))
      : api.verCv(idInicial).then((cv) => {
        if (vigente) {
          setBase(cv.base)
          setAdaptado(adaptar || cv.adaptado)
          if (!adaptar) { setNombre(cv.nombre ?? ''); setNombreGuardado(cv.nombre ?? '') }
        }
        return cv.contenido
      })
    pedido
      .then((c) => { if (vigente) { setContenido(c); setGuardado(c) } })
      .catch((e) => { if (vigente) setError(mensajeDe(e)) })
    return () => { vigente = false }
  }, [idInicial, adaptar])

  useEffect(() => {
    // se lee una sola vez: comparar otra oferta en el panel no debe cambiar la de esta pestaña
    if (!adaptar) return
    chrome.storage.session.get('oferta').then((d) => {
      const abierta = (d.oferta as Oferta) ?? null
      const sugerido = (abierta?.titulo ?? '').slice(0, LARGO_NOMBRE)
      setOferta(abierta); setNombre(sugerido); setNombreGuardado(sugerido)
    })
  }, [adaptar])

  useEffect(() => {
    if (!adaptar) return
    const revisar = () => {
      api.verPlan().then((p) => setSinCupo(!p.completo && p.adaptados >= p.limite ? p.limite : null)).catch(() => {})
    }
    revisar()
    return alCambiarEnOtraPestana(revisar) // canjear un código en el panel lo habilita aquí
  }, [adaptar])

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
    setImportado(false)
  }

  function quitar(cambios: Partial<ContenidoCv>) {
    cambiar(cambios)
    setQuitado(contenido)
  }

  // Reemplaza el contenido sin guardar: "Guardar CV" sigue siendo la única forma de que quede
  function importar(borrador: ContenidoCv) {
    setContenido(borrador)
    setQuitado(null)
    setAviso('')
    setImportado(true)
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    if (!contenido) return
    setGuardando(true)
    setError('')
    setAviso('')
    setImportado(false)
    try {
      const cv = id === null ? await api.crearCv(base, contenido, adaptado, nombre)
        : await api.editarCv(id, contenido, nombre)
      setId(cv.id)
      setNombreGuardado(nombre)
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
      <h1>{id !== null ? `CV ${nombreCv({ id, base, adaptado, nombre: nombreGuardado })}`
        : adaptar ? `Adaptar CV ${etiquetaBase(base)}` : 'Nuevo CV'}</h1>
      <div className="fila">
        <Importar hayContenido={!estaEnBlanco(contenido)} alImportar={importar} />
      </div>
      {importado && (
        <p className="aviso-vista" role="status">
          <span className="marca" aria-hidden="true">ℹ</span>
          <span>Borrador importado: revisa cada sección y guarda cuando esté listo.</span>
        </p>
      )}
      <div className="columnas">
        <form onSubmit={guardar}>
          {oferta && <Requisitos oferta={oferta} menciona={menciona} />}
          {sinCupo !== null && id === null && (
            <p className="error" role="alert">Ya tienes {sinCupo} CV adaptados, el máximo del plan gratuito. Para
              guardar este, canjea un código en el panel, pestaña Perfil. También puedes editar uno que ya tengas.</p>
          )}
          {adaptar && id === null && (
            <p className="detalle">Es una copia: tu CV original no cambia.</p>
          )}
          {id === null && !adaptar && (
            <label>Tipo
              <select value={base} onChange={(e) => setBase(e.target.value as BaseCv)}>
                {BASES.map((b) => <option key={b} value={b}>{etiquetaBase(b)}</option>)}
              </select>
              <small>Si ya tienes uno de este tipo, el nuevo lo reemplaza en las sugerencias.</small>
            </label>
          )}
          {adaptado && (
            <label>Nombre de este CV
              <input value={nombre} maxLength={LARGO_NOMBRE} placeholder="Por ejemplo, Desarrollador Web"
                onChange={(e) => { setNombre(e.target.value); setAviso('') }} />
              <small>Lo verás en tu lista de CV y será parte del nombre del PDF, que también ve la empresa.</small>
            </label>
          )}
          <label>Nombre
            <input value={contenido.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} required />
          </label>
          <label>Título profesional
            <input value={contenido.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} />
          </label>
          <Contacto datos={contenido.contacto} alCambiar={(contacto) => cambiar({ contacto })}
            alQuitar={(contacto) => quitar({ contacto })} />

          {contenido.secciones.some(estaVacia) && (
            <p className="detalle">Elige qué va en cada sección. Texto: párrafos. Categoría: una lista con nombre,
              como «Lenguajes: Java, SQL». Las secciones vacías no aparecen en el PDF.</p>
          )}
          <Bloques id="seccion" nombre="Sección" nivel="h2" tituloDe={(s) => s.titulo} items={contenido.secciones}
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
            {fueraDelPerfil.length > 0 && (
              <p className="detalle">⚠ Tu CV menciona algo que no está en tu perfil: {fueraDelPerfil.join(', ')}.
                Puedes guardarlo igual, pero no cuenta al sugerir un CV.</p>
            )}
            <div className="fila">
              <button disabled={guardando || (id === null ? sinCupo !== null : !hayCambios)}>Guardar CV</button>
              {quitado && (
                <button type="button" className="secundario" ref={botonDeshacer}
                  onClick={() => { setContenido(quitado); setQuitado(null) }}>Deshacer</button>
              )}
              {id !== null && (
                <Descargar pedir={() => api.pdfDeCv(id)}>
                  {hayCambios ? 'Ver PDF de lo último guardado' : 'Ver PDF'}
                </Descargar>
              )}
              <a className="ir-a-vista" href="#vista">Ir a la vista previa</a>
              <span role="status">{aviso || (hayCambios ? 'Tienes cambios sin guardar.' : '')}</span>
            </div>
          </div>
        </form>
        <VistaPrevia contenido={contenido} alMencionar={setMenciona} />
      </div>
    </main>
  )
}

function CamposSeccion({ s, id, alCambiar, alQuitar }: {
  s: Seccion
  id: string
  alCambiar: (cambios: Partial<Seccion>) => void
  alQuitar: (cambios: Partial<Seccion>) => void
}) {
  const vacia = estaVacia(s)
  const tipo = tipoDeEntrada(s.titulo)
  return (
    <>
      <label>Título de la sección
        <input value={s.titulo} onChange={(e) => alCambiar({ titulo: e.target.value })} required />
      </label>
      {s.parrafos.length > 0 && (
        <Lineas etiqueta="Texto" ayuda="Un párrafo por línea."
          valor={s.parrafos} alCambiar={(parrafos) => alCambiar({ parrafos })} />
      )}
      <Bloques id={`${id}-categoria`} nombre="Categoría" nivel="h3" tituloDe={(c) => c.nombre} items={s.categorias}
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
      <Bloques id={`${id}-entrada`} nombre={tipo.nombre} nivel="h3" tituloDe={(e) => e.titulo} items={s.entradas}
        alCambiar={(entradas) => alCambiar({ entradas })} alQuitar={(entradas) => alQuitar({ entradas })}>
        {(e, cambiar) => (
          <>
            <label>{tipo.titulo}
              <input value={e.titulo} required onChange={(ev) => cambiar({ titulo: ev.target.value })} />
            </label>
            <label>Detalle
              <input value={e.detalle} placeholder={tipo.detalle}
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
            Agregar {tipo.nombre.toLowerCase()}
          </button>
        )}
        {!vacia && (
          <button type="button" className="secundario"
            onClick={() => alQuitar({ parrafos: [], categorias: [], entradas: [] })}>← Elegir otro tipo</button>
        )}
      </div>
    </>
  )
}

function Contacto({ datos, alCambiar, alQuitar }: {
  datos: string[]; alCambiar: (datos: string[]) => void; alQuitar: (datos: string[]) => void
}) {
  return (
    <fieldset className="contacto">
      <legend>Contacto</legend>
      {datos.map((dato, i) => (
        <div key={i} className="agregar">
          <input aria-label={`Dato de contacto ${i + 1}`} value={dato}
            placeholder={PISTAS_CONTACTO[i] ?? 'Otro dato o enlace'}
            onChange={(e) => alCambiar(datos.map((d, j) => (j === i ? e.target.value : d)))} />
          <button type="button" className="icono quitar" title="Quitar" aria-label={`Quitar dato de contacto ${i + 1}`}
            onClick={() => alQuitar(datos.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <div className="fila">
        <button type="button" className="secundario" onClick={() => alCambiar([...datos, ''])}>
          Agregar dato de contacto
        </button>
      </div>
    </fieldset>
  )
}

/** Una lista de textos como líneas: se ordena y se borra escribiendo. Al guardar se quitan las vacías. */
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
