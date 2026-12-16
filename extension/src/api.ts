const BASE = 'http://127.0.0.1:8080/api'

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
const ESTADOS: Record<Estado, string> = {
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

export const urlPdfCv = (id: number) => `${BASE}/cvs/${id}/pdf`
export const urlPdfEnviado = (id: number) => `${BASE}/postulaciones/${id}/pdf`

export class ErrorApi extends Error {
  constructor(public readonly status: number, mensaje: string) {
    super(mensaje)
  }
}

export const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : 'Algo salió mal.')

/** La dirección viene de una página ajena: solo se enlaza si es web (nunca "javascript:"). */
export const enlaceSeguro = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null)

const BACKEND_ANTIGUO = 'El backend es de una versión anterior. Actualízalo con: docker compose up -d --build'
const SIN_CONEXION = 'No pude conectar con Calce. Enciéndelo con: docker compose up -d'

async function pedir<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      // con FormData el navegador pone el Content-Type por su cuenta
      headers: cuerpo && !(cuerpo instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo instanceof FormData ? cuerpo : cuerpo ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new ErrorApi(0, SIN_CONEXION)
  }
  if (!respuesta.ok) {
    const { detail } = await respuesta.json().catch(() => ({})) as { detail?: string }
    throw new ErrorApi(respuesta.status, detail ?? `El backend respondió con error ${respuesta.status}.`)
  }
  return respuesta.json() as Promise<T>
}

export const api = {
  verPerfil: () => pedir<Perfil>('/perfil'),
  guardarPerfil: (nombre: string, habilidades: string[]) =>
    pedir<Perfil>('/perfil', 'PUT', { nombre, habilidades }),
  comparar: async ({ texto, titulo }: Pick<Oferta, 'texto' | 'titulo'>) => {
    const r = await pedir<Comparacion>('/comparaciones', 'POST', { texto, titulo })
    // null es "ningún CV sirve"; si el campo no viene, el backend es anterior a la extensión
    if (r.sugerencia === undefined) throw new ErrorApi(0, BACKEND_ANTIGUO)
    return r
  },
  guardarPostulacion: (datos: Oferta & { empresa: string }) =>
    pedir<{ id: number }>('/postulaciones', 'POST', datos),
  listarCvs: () => pedir<Cv[]>('/cvs'),
  verCv: (id: number) => pedir<CvDetalle>(`/cvs/${id}`),
  crearCv: (base: BaseCv, contenido: ContenidoCv, adaptado: boolean, nombre: string) =>
    pedir<CvDetalle>('/cvs', 'POST', { base, contenido, adaptado, nombre }),
  editarCv: (id: number, contenido: ContenidoCv, nombre: string) =>
    pedir<CvDetalle>(`/cvs/${id}`, 'PUT', { contenido, nombre }),
  vistaPrevia: (contenido: ContenidoCv) => 
    pedir<{ html: string; menciona: string[]; fueraDelPerfil: string[] }>('/cvs/vista-previa', 'POST', { contenido }),
  borrarCvDesactualizados: () => pedir<{ borrados: number }>('/cvs/desactualizados', 'DELETE'),
  listarPostulaciones: () => pedir<Postulacion[]>('/postulaciones'),
  editarPostulacion: (id: number, cambios: { titulo: string; empresa: string; url: string }) =>
    pedir<Postulacion>(`/postulaciones/${id}`, 'PUT', cambios),
  enviar: (id: number, cvId: number) => {
    const datos = new FormData()
    datos.set('cvId', String(cvId))
    return pedir<Postulacion>(`/postulaciones/${id}/envio`, 'POST', datos)
  },
  cambiarEstado: (id: number, estado: Estado) =>
    pedir<Postulacion>(`/postulaciones/${id}/estado`, 'PATCH', { estado }),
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
