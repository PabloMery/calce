import {
  borrarPlan, cambiar, guardarPdf, guardarPlan, leer, leerPdf, leerPlan, type CvGuardado, type Datos, type Plan,
  type PostulacionGuardada,
} from './almacen'
import { pedirCredencial } from './google'

// la dirección se elige al compilar (VITE_API); sin ella, el backend local
const RAIZ = (import.meta.env.VITE_API || 'http://127.0.0.1:8080').replace(/\/$/, '')
const BASE = RAIZ + '/api'
export const POLITICA = 'https://github.com/PabloMery/calce/blob/main/PRIVACIDAD.md'
const ES_LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(RAIZ)

/** Solo cuentan los adaptados: los CV base, las postulaciones y el respaldo no tienen límite. */
export const ADAPTADOS_GRATIS = 2
export interface EstadoPlan { completo: boolean; correo: string | null; adaptados: number; limite: number }

export interface Oferta { texto: string; url: string; titulo: string }
export interface Perfil { nombre: string; habilidades: string[] }
export interface Comparacion {
  requisitos: string[]
  cumples: string[]
  teFalta: string[]
  /** El CV más cercano y lo que tienes, la oferta pide y ese CV no menciona. */
  sugerencia: { cvId: number; faltan: string[] } | null
}

export type BaseCv = 'QA' | 'FULLSTACK' | 'GENERAL'

const ETIQUETAS: Record<BaseCv, string> = { QA: 'QA', FULLSTACK: 'Full Stack', GENERAL: 'General' }
export const BASES = Object.keys(ETIQUETAS) as BaseCv[]
export const etiquetaBase = (base: BaseCv) => ETIQUETAS[base]

/** "QA n.º 3", "QA adaptado n.º 7" o, con nombre propio, "Desarrollador Web (QA n.º 7)" */
export const nombreCv = (cv: Pick<Cv, 'id' | 'base' | 'adaptado' | 'nombre'>) => cv.nombre
  ? `${cv.nombre} (${etiquetaBase(cv.base)} n.º ${cv.id})`
  : `${etiquetaBase(cv.base)}${cv.adaptado ? ' adaptado' : ''} n.º ${cv.id}`

export interface Cv { id: number; base: BaseCv; adaptado: boolean; nombre: string | null; cubre: string[]; desactualizado: boolean }

export interface Categoria { nombre: string; texto: string }
export interface Entrada { titulo: string; detalle: string; logros: string[] }
export interface Seccion { titulo: string; parrafos: string[]; categorias: Categoria[]; entradas: Entrada[] }
export interface ContenidoCv { nombre: string; titulo: string; contacto: string[]; secciones: Seccion[] }
export interface CvDetalle {
  id: number; base: BaseCv; adaptado: boolean; nombre: string | null; contenido: ContenidoCv; desactualizado: boolean
}

export type Estado = 'GUARDADA' | 'ENVIADA' | 'ENTREVISTA' | 'RECHAZADA' | 'ACEPTADA'

// Cada estado lleva ícono y texto, así el color no es la única señal
export const ESTADOS: Record<Estado, string> = {
  GUARDADA: '● Guardada',
  ENVIADA: '➤ Enviada',
  ENTREVISTA: '◆ Entrevista',
  RECHAZADA: '✕ Rechazada',
  ACEPTADA: '✓ Aceptada',
}
export const etiquetaEstado = (estado: Estado) => ESTADOS[estado]

export interface Postulacion {
  id: number
  titulo: string
  empresa: string | null
  url: string | null
  enviadaEn: string | null
  estado: Estado
  cvId: number | null
}

export interface Archivo { nombre: string; datos: Blob }
export interface VistaPrevia { html: string; menciona: string[]; fueraDelPerfil: string[] }

export class ErrorApi extends Error {
  /** `espera`: segundos que faltan para poder reintentar (solo con 429). */
  constructor(public readonly status: number, mensaje: string, public readonly espera?: number) {
    super(mensaje)
  }
}

/** Lo que el motor informa de su límite de peticiones por minuto; `reinicio` va en segundos. */
export interface Ritmo { limite: number; restantes: number; reinicio: number }

let ultimoRitmo: Ritmo | null = null
/** Último ritmo leído de las respuestas del motor, o null si aún no llegó (o el backend es anterior). */
export const ritmo = () => ultimoRitmo

function leerRitmo(r: Response) {
  const [limite, restantes, reinicio] = ['Limit', 'Remaining', 'Reset'].map((n) => {
    const v = r.headers.get('RateLimit-' + n)
    return v === null || v.trim() === '' ? NaN : Number(v)
  })
  if ([limite, restantes, reinicio].every(Number.isFinite)) ultimoRitmo = { limite, restantes, reinicio }
}

export const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : 'Algo salió mal.')

/** La dirección viene de una página ajena: solo se enlaza si es web (nunca "javascript:"). */
export const enlaceSeguro = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null)

export const BACKEND_ANTIGUO = ES_LOCAL
  ? 'El backend es de una versión anterior. Actualízalo con: docker compose up -d --build'
  : 'Esta versión de Calce quedó desactualizada. Actualiza la extensión.'
export const SIN_CONEXION = ES_LOCAL
  ? 'No pude conectar con Calce. Enciéndelo con: docker compose up -d'
  : 'No pude conectar con Calce. Revisa tu conexión a internet e inténtalo de nuevo.'

/** El motor calcula y responde sin guardar nada: cada petición lleva los datos que necesita. */
async function pedir(ruta: string, cuerpo: unknown): Promise<Response> {
  let respuesta: Response
  try {
    respuesta = await fetch(BASE + ruta, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      // guardar espera esta respuesta con el candado tomado: sin un tope, un servicio colgado bloquearía todo
      signal: AbortSignal.timeout(60_000),
    })
  } catch {
    throw new ErrorApi(0, SIN_CONEXION)
  }
  leerRitmo(respuesta)
  if (respuesta.status === 429) {
    const reintento = Number(respuesta.headers.get('Retry-After'))
    const espera = Number.isFinite(reintento) && reintento > 0 ? Math.ceil(reintento) : 60
    throw new ErrorApi(429, `Calce recibió muchas peticiones seguidas desde tu conexión. Se reinicia en ${espera} s; lo que escribiste no se pierde.`, espera)
  }
  if (respuesta.status === 404) throw new ErrorApi(0, BACKEND_ANTIGUO) // no conoce estas rutas
  if (!respuesta.ok) {
    const { detail } = await respuesta.json().catch(() => ({})) as { detail?: string }
    throw new ErrorApi(respuesta.status, detail ?? `El backend respondió con error ${respuesta.status}.`)
  }
  return respuesta
}

/** Los mismos topes del motor (Dtos.java), aquí con un mensaje que dice qué corregir. */
function exigirTopes(habilidades: string[], texto = '') {
  if (texto.length > 50_000) {
    throw new ErrorApi(400, 'El texto es demasiado largo. Selecciona solo la oferta, no toda la página.')
  }
  if (habilidades.length > 300) {
    throw new ErrorApi(400, `Tu perfil tiene ${habilidades.length} habilidades y el máximo es 300. Quita algunas en la pestaña Perfil.`)
  }
  const larga = habilidades.find((h) => h.length > 100)
  if (larga) throw new ErrorApi(400, `Acorta esta habilidad de tu perfil: «${larga.slice(0, 40)}…». El máximo es 100 caracteres.`)
}

const motor = {
  habilidades: async (habilidades: string[]): Promise<string[]> => {
    exigirTopes(habilidades)
    return (await pedir('/motor/habilidades', { habilidades })).json()
  },
  comparar: async (cuerpo: { texto: string; titulo: string; habilidades: string[]; cvs: object[] }): Promise<Comparacion> => {
    exigirTopes(cuerpo.habilidades, cuerpo.texto)
    return (await pedir('/motor/comparaciones', cuerpo)).json()
  },
  vistaPrevia: async (contenido: ContenidoCv, habilidades: string[]): Promise<VistaPrevia> => {
    exigirTopes(habilidades)
    return (await pedir('/motor/vista-previa', { contenido, habilidades })).json()
  },
  pdf: async ({ base, nombre, contenido }: CvGuardado): Promise<Archivo> => {
    const respuesta = await pedir('/motor/pdf', { base, nombre, contenido })
    const archivo = /filename="([^"]+)"/.exec(respuesta.headers.get('Content-Disposition') ?? '')?.[1]
    return { nombre: archivo ?? 'CV.pdf', datos: await respuesta.blob() }
  },
}

const adaptados = (datos: Datos) => datos.cvs.filter((cv) => cv.adaptado).length

/** shortcut: se controla aquí, donde están los CV; quien modifique la extensión puede saltárselo. Basta para la beta. */
async function exigirPlan(datos: Datos) {
  if (adaptados(datos) >= ADAPTADOS_GRATIS && !(await leerPlan())?.completo) {
    throw new ErrorApi(402, `Ya tienes ${ADAPTADOS_GRATIS} CV adaptados, el máximo del plan gratuito. `
      + 'Para crear más, canjea un código en el panel, pestaña Perfil.')
  }
}

async function activar(ruta: string, cuerpo: object): Promise<Plan> {
  const plan: Plan = await (await pedir(ruta, { ...cuerpo, credencial: await pedirCredencial() })).json()
  if (plan.completo) await guardarPlan(plan)
  return plan
}

/** Primero la nube: si falla, el plan sigue completo en este navegador. */
async function borrarCuenta() {
  await pedir('/cuenta/borrar', { credencial: await pedirCredencial() })
  await borrarPlan()
}

function perfilDe(datos: Datos): Perfil {
  if (!datos.perfil) throw new ErrorApi(404, 'Primero guarda tu perfil')
  return datos.perfil
}

function buscar<T extends { id: number }>(lista: T[], id: number, falta: string): T {
  const encontrado = lista.find((x) => x.id === id)
  if (!encontrado) throw new ErrorApi(404, falta)
  return encontrado
}
const buscarCv = (datos: Datos, id: number) => buscar(datos.cvs, id, 'No existe ese CV')
const buscarPostulacion = (datos: Datos, id: number) =>
  buscar(datos.postulaciones, id, 'No existe esa postulación')

const ultimoBase = (datos: Datos, base: BaseCv) => datos.cvs.filter((cv) => !cv.adaptado && cv.base === base).at(-1)

/** Vigente: todo lo que declara sigue en el perfil y, si es base, es el último de su tipo. */
function estaVigente(datos: Datos, cv: CvGuardado) {
  const { habilidades } = perfilDe(datos)
  return (cv.adaptado || cv === ultimoBase(datos, cv.base)) && cv.cubre.every((h) => habilidades.includes(h))
}

const conVigencia = (datos: Datos, cv: CvGuardado): Cv & CvDetalle => ({ ...cv, desactualizado: !estaVigente(datos, cv) })

const CORREO = /[^\s|,;:<>()]+@[^\s|,;:<>()@]+\.\p{L}{2,}/gu
// con "+", un celular chileno o 9 a 11 dígitos juntos. No "8 dígitos" a secas: "2022 - 2024" o "ISO 27001 27701" lo parecen
const TELEFONO = /(?<![\p{L}\p{N}])(?:\+\d(?:[\s().\-–‑/·]*\d){7,14}|(?:56[\s.·-]*)?9[\s.·-]*\d{4}[\s.·\-–‑/]*\d{4}|\d{9,11})(?![\p{L}\p{N}])/gu

/** Para buscar habilidades no hacen falta el correo ni el teléfono: de Contacto quedan solo palabras y enlaces, sin números. */
const sinDatosPersonales = (c: ContenidoCv): ContenidoCv => ({
  ...JSON.parse(JSON.stringify(c), (_, v) => (typeof v === 'string' ? v.replace(CORREO, ' ').replace(TELEFONO, ' ') : v)),
  nombre: c.nombre, // el motor lo exige
  contacto: c.contacto.map((dato) => dato.replace(/[^\s|,;]*@[^\s|,;]*/g, ' ').replace(/\d/g, '')),
})

/** Lo que el CV menciona y está en el perfil. Lo demás se avisa en la vista previa, pero no cuenta. */
async function cubre(contenido: ContenidoCv, habilidades: string[]) {
  const { menciona } = await motor.vistaPrevia(sinDatosPersonales(contenido), habilidades)
  return menciona.filter((h) => habilidades.includes(h))
}

const oNull = (texto: string) => texto.trim() || null
const conTexto = (lineas: string[]) => lineas.filter((l) => l.trim())

/** Sin líneas en blanco y siempre en el mismo orden, para reconocer un CV idéntico. */
const limpio = (c: ContenidoCv): ContenidoCv => ({
  nombre: c.nombre,
  titulo: c.titulo,
  contacto: conTexto(c.contacto),
  secciones: c.secciones.map((s) => ({
    titulo: s.titulo,
    parrafos: conTexto(s.parrafos),
    categorias: s.categorias.map(({ nombre, texto }) => ({ nombre, texto })),
    entradas: s.entradas.map((e) => ({ titulo: e.titulo, detalle: e.detalle, logros: conTexto(e.logros) })),
  })),
})

function exigir(texto: string, campo: string) {
  if (!texto.trim()) throw new ErrorApi(400, `Falta ${campo}.`)
}

function exigirEnlaceNuevo(datos: Datos, url: string | null, propia: number | null, mensaje: string) {
  if (url && datos.postulaciones.some((p) => p.url === url && p.id !== propia)) throw new ErrorApi(409, mensaje)
}

async function aBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
}

export const api = {
  verPerfil: async () => perfilDe(await leer()),
  guardarPerfil: (nombre: string, escritas: string[]) => cambiar(async (datos) => {
    exigir(nombre, 'tu nombre')
    const habilidades = await motor.habilidades(escritas)
    // Una habilidad nueva puede estar ya en un CV. Solo se suma: si se quitara lo que falta
    // en el perfil, el CV que todavía lo menciona parecería vigente
    await Promise.all(datos.cvs.map(async (cv) => {
      const nuevas = await cubre(cv.contenido, habilidades).catch((e) => {
        if (e instanceof ErrorApi && e.status === 400) return [] // un CV que el motor rechaza no impide guardar el perfil
        throw e
      })
      cv.cubre = [...new Set([...cv.cubre, ...nuevas])]
    }))
    datos.perfil = { nombre, habilidades }
    return datos.perfil
  }),
  comparar: async ({ texto, titulo }: Pick<Oferta, 'texto' | 'titulo'>) => {
    const datos = await leer()
    const { habilidades } = perfilDe(datos)
    const cvs = datos.cvs.filter((cv) => estaVigente(datos, cv)).map(({ id, base, cubre }) => ({ id, base, cubre }))
    return motor.comparar({ texto, titulo, habilidades, cvs })
  },
  guardarPostulacion: (o: Oferta & { empresa: string }) => cambiar((datos) => {
    exigir(o.titulo, 'el cargo')
    const url = oNull(o.url)
    exigirEnlaceNuevo(datos, url, null, 'Ya guardaste esta oferta')
    const nueva: PostulacionGuardada = {
      id: datos.siguienteId++, titulo: o.titulo, empresa: oNull(o.empresa), url, texto: o.texto,
      estado: 'GUARDADA', enviadaEn: null, cvId: null,
    }
    datos.postulaciones.push(nueva)
    return { id: nueva.id }
  }),
  listarCvs: async (): Promise<Cv[]> => {
    const datos = await leer()
    perfilDe(datos)
    return datos.cvs.map((cv) => conVigencia(datos, cv))
  },
  verCv: async (id: number): Promise<CvDetalle> => {
    const datos = await leer()
    return conVigencia(datos, buscarCv(datos, id))
  },
  crearCv: (base: BaseCv, escrito: ContenidoCv, adaptado: boolean, nombre: string) => cambiar<CvDetalle>(async (datos) => {
    if (adaptado) await exigirPlan(datos)
    const contenido = limpio(escrito)
    const cubiertas = await cubre(contenido, perfilDe(datos).habilidades)
    const ultimo = adaptado ? undefined : ultimoBase(datos, base)
    // Volver a guardar el mismo CV no crea una copia, pero sí pone al día lo que cubre
    if (ultimo && JSON.stringify(limpio(ultimo.contenido)) === JSON.stringify(contenido)) {
      ultimo.cubre = cubiertas
      return conVigencia(datos, ultimo)
    }
    const cv: CvGuardado = { id: datos.siguienteId++, base, adaptado, nombre: oNull(nombre), contenido, cubre: cubiertas }
    datos.cvs.push(cv)
    return conVigencia(datos, cv)
  }),
  /** Cambia el mismo CV: lo que ya se envió quedó guardado como PDF en su postulación. */
  editarCv: (id: number, escrito: ContenidoCv, nombre: string) => cambiar<CvDetalle>(async (datos) => {
    const cv = buscarCv(datos, id)
    cv.contenido = limpio(escrito)
    cv.cubre = await cubre(cv.contenido, perfilDe(datos).habilidades)
    cv.nombre = oNull(nombre)
    return conVigencia(datos, cv)
  }),
  /** Ordena el texto pegado de un CV en un borrador; no guarda nada. */
  importar: async (texto: string): Promise<ContenidoCv> => (await pedir('/motor/importar', { texto })).json(),
  vistaPrevia: async (contenido: ContenidoCv) =>
    motor.vistaPrevia(contenido, (await leer()).perfil?.habilidades ?? []),
  /** Los que se enviaron a una empresa se conservan: son parte del historial. */
  borrarCvDesactualizados: () => cambiar((datos) => {
    const enUso = new Set(datos.postulaciones.map((p) => p.cvId))
    const quedan = datos.cvs.filter((cv) => enUso.has(cv.id) || estaVigente(datos, cv))
    const borrados = datos.cvs.length - quedan.length
    datos.cvs = quedan
    return { borrados }
  }),
  listarPostulaciones: async (): Promise<Postulacion[]> => (await leer()).postulaciones,
  editarPostulacion: (id: number, c: { titulo: string; empresa: string; url: string }) => cambiar((datos) => {
    const p = buscarPostulacion(datos, id)
    exigir(c.titulo, 'el cargo')
    const url = oNull(c.url)
    exigirEnlaceNuevo(datos, url, id, 'Otra postulación ya tiene ese enlace')
    Object.assign(p, { titulo: c.titulo, empresa: oNull(c.empresa), url })
  }),
  /** Guarda el PDF exacto que recibió la empresa: editar el CV después no lo cambia. */
  enviar: (id: number, cvId: number) => cambiar(async (datos) => {
    const p = buscarPostulacion(datos, id)
    if (p.estado !== 'GUARDADA') throw new ErrorApi(409, 'La postulación ya fue enviada')
    const pdf = await motor.pdf(buscarCv(datos, cvId))
    await guardarPdf(id, { nombre: pdf.nombre, base64: await aBase64(pdf.datos) })
    Object.assign(p, { estado: 'ENVIADA', cvId, enviadaEn: new Date().toISOString() })
  }),
  cambiarEstado: (id: number, estado: Estado) => cambiar((datos) => {
    const p = buscarPostulacion(datos, id)
    if (p.estado === 'GUARDADA') throw new ErrorApi(409, 'Primero registra el envío')
    if (estado === 'GUARDADA') throw new ErrorApi(409, 'Una postulación enviada no vuelve a guardada')
    p.estado = estado
  }),
  verPlan: async (): Promise<EstadoPlan> => {
    const [datos, plan] = await Promise.all([leer(), leerPlan()])
    return {
      completo: plan?.completo ?? false, correo: plan?.correo ?? null,
      adaptados: adaptados(datos), limite: ADAPTADOS_GRATIS,
    }
  },
  canjear: (codigo: string) => activar('/cuenta/canje', { codigo }),
  recuperarPlan: () => activar('/cuenta', {}),
  borrarCuenta,
  pdfDeCv: async (id: number) => motor.pdf(buscarCv(await leer(), id)),
  pdfEnviado: async (id: number): Promise<Archivo> => {
    const pdf = await leerPdf(id)
    if (!pdf) throw new ErrorApi(404, 'Todavía no se ha enviado')
    const bytes = Uint8Array.from(atob(pdf.base64), (c) => c.charCodeAt(0))
    return { nombre: pdf.nombre, datos: new Blob([bytes], { type: 'application/pdf' }) }
  },
}

/** El editor vive en otra pestaña: avisa al panel para que vuelva a pedir los datos. */
const CANAL = 'calce'
export function avisarCambio() {
  const canal = new BroadcastChannel(CANAL)
  canal.postMessage('cambio')
  canal.close()
}
export function alCambiarEnOtraPestana(accion: () => void) {
  const canal = new BroadcastChannel(CANAL)
  canal.onmessage = accion
  return () => canal.close()
}

/** "Java,  SQL\nGit," → ["Java", "SQL", "Git"] */
export function separarHabilidades(texto: string): string[] {
  return texto.split(/[,\n]/).map((h) => h.trim()).filter(Boolean)
}

/** Suma lo escrito a la lista, sin repetir aunque cambien las mayúsculas. */
export function agregarHabilidades(actuales: string[], texto: string): string[] {
  return separarHabilidades(texto).reduce((lista, nueva) =>
    lista.some((h) => h.toLowerCase() === nueva.toLowerCase()) ? lista : [...lista, nueva], actuales)
}
