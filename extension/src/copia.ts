import { leer, leerPdf, marcarRespaldo, reemplazar, respaldadoEn, type Datos, type PdfGuardado } from './almacen'
import { BASES, ErrorApi, ESTADOS, type Archivo } from './api'

const FORMATO = 'calce-respaldo-1'
const SEMANA = 7 * 24 * 60 * 60 * 1000

export interface Respaldo { formato: string; datos: Datos; pdfs: Record<string, PdfGuardado> }

export async function exportar(): Promise<Archivo> {
  const datos = await leer()
  const pdfs: Respaldo['pdfs'] = {}
  for (const { id } of datos.postulaciones) {
    const pdf = await leerPdf(id)
    if (pdf) pdfs[id] = pdf
  }
  const texto = JSON.stringify({ formato: FORMATO, datos, pdfs } satisfies Respaldo)
  await marcarRespaldo()
  return {
    nombre: `calce-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
    datos: new Blob([texto], { type: 'application/json' }),
  }
}

/** El archivo pudo editarse o ser otro: se revisa entero antes de reemplazar nada. */
export function leerRespaldo(texto: string): Respaldo {
  let r: unknown
  try { r = JSON.parse(texto) } catch { /* se informa abajo */ }
  if (!esRespaldo(r)) throw new ErrorApi(400, 'Ese archivo no es un respaldo de Calce o está dañado.')
  const ids = [...r.datos.cvs, ...r.datos.postulaciones].map((x) => x.id)
  return { ...r, datos: { ...r.datos, siguienteId: Math.max(0, ...ids) + 1 } }
}

export const importar = ({ datos, pdfs }: Respaldo) => reemplazar(datos, pdfs)

/** Hace falta si hay cambios sin respaldar y el último tiene más de una semana, o si nunca hubo uno. */
export function haceFalta(datos: Datos, ultimo: string | null, ahora = Date.now()) {
  if (datos.cvs.length === 0) return false
  if (!ultimo) return true
  return (datos.cambiadoEn ?? '') > ultimo && ahora - Date.parse(ultimo) > SEMANA
}

export async function estadoRespaldo() {
  const [datos, ultimo] = await Promise.all([leer(), respaldadoEn()])
  return { ultimo, haceFalta: haceFalta(datos, ultimo) }
}

type Objeto = Record<string, unknown>
const objeto = (x: unknown): x is Objeto => typeof x === 'object' && x !== null && !Array.isArray(x)
const texto = (x: unknown) => typeof x === 'string'
const textoONull = (x: unknown) => x === null || texto(x)
const id = (x: unknown) => Number.isSafeInteger(x) && (x as number) > 0
const lista = (x: unknown, vale: (y: unknown) => boolean) => Array.isArray(x) && x.every(vale)
const sinRepetir = (xs: Objeto[]) => new Set(xs.map((x) => x.id)).size === xs.length

const esContenido = (c: unknown) => objeto(c) && texto(c.nombre) && texto(c.titulo) && lista(c.contacto, texto)
  && lista(c.secciones, (s) => objeto(s) && texto(s.titulo) && lista(s.parrafos, texto)
    && lista(s.categorias, (k) => objeto(k) && texto(k.nombre) && texto(k.texto))
    && lista(s.entradas, (e) => objeto(e) && texto(e.titulo) && texto(e.detalle) && lista(e.logros, texto)))

const esCv = (c: unknown) => objeto(c) && id(c.id) && BASES.includes(c.base as never)
  && typeof c.adaptado === 'boolean' && textoONull(c.nombre) && lista(c.cubre, texto) && esContenido(c.contenido)

function esRespaldo(r: unknown): r is Respaldo {
  if (!objeto(r) || r.formato !== FORMATO || !objeto(r.datos) || !objeto(r.pdfs)) return false
  const { perfil, cvs, postulaciones } = r.datos
  if (perfil !== null && !(objeto(perfil) && texto(perfil.nombre) && lista(perfil.habilidades, texto))) return false
  if (!lista(cvs, esCv)) return false
  const idsCv = new Set((cvs as Objeto[]).map((c) => c.id))
  const pdfs = r.pdfs
  return lista(postulaciones, (p) => objeto(p) && id(p.id) && texto(p.titulo) && texto(p.texto)
      && textoONull(p.empresa) && textoONull(p.url) && textoONull(p.enviadaEn)
      && Object.hasOwn(ESTADOS, p.estado as string)
      // lo enviado debe conservar su CV y el PDF exacto
      && (p.estado === 'GUARDADA' ? p.cvId === null : idsCv.has(p.cvId) && objeto(pdfs[p.id as number])))
    && sinRepetir(cvs as Objeto[]) && sinRepetir(postulaciones as Objeto[])
    && Object.values(pdfs).every((p) => objeto(p) && texto(p.nombre) && texto(p.base64))
}
