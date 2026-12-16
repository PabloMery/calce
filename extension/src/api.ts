const BASE = 'http://127.0.0.1:8080/api'

export interface Oferta { texto: string; url: string; titulo: string }
export interface Perfil { nombre: string; habilidades: string[]; version: number }
export interface Comparacion {
  requisitos: string[]
  cumples: string[]
  teFalta: string[]
  cvReutilizable: number | null
}

export type BaseCv = 'QA' | 'FULLSTACK' | 'GENERAL'

const ETIQUETAS: Record<BaseCv, string> = { QA: 'QA', FULLSTACK: 'Full Stack', GENERAL: 'General' }
export const etiquetaBase = (base: BaseCv) => ETIQUETAS[base]

export interface Cv { id: number; base: BaseCv; cubre: string[]; desactualizado: boolean }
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

const MENSAJES: Record<number, string> = {
  0: 'No pude conectar con el backend. ¿Está corriendo mvn spring-boot:run?',
  400: 'Faltan datos o alguno es demasiado largo.',
}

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
    throw new ErrorApi(0, MENSAJES[0])
  }
  if (!respuesta.ok) {
    const { detail } = await respuesta.json().catch(() => ({})) as { detail?: string }
    throw new ErrorApi(respuesta.status,
      MENSAJES[respuesta.status] ?? detail ?? `El backend respondió con error ${respuesta.status}.`)
  }
  return respuesta.json() as Promise<T>
}

export const api = {
  verPerfil: () => pedir<Perfil>('/perfil'),
  guardarPerfil: (nombre: string, habilidades: string[]) =>
    pedir<Perfil>('/perfil', 'PUT', { nombre, habilidades }),
  comparar: (texto: string) => pedir<Comparacion>('/comparaciones', 'POST', { texto }),
  guardarPostulacion: (datos: Oferta & { empresa: string }) =>
    pedir<{ id: number }>('/postulaciones', 'POST', datos),
  listarCvs: () => pedir<Cv[]>('/cvs'),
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

/** "Java,  SQL\nGit," → ["Java", "SQL", "Git"] */
export function separarHabilidades(texto: string): string[] {
  return texto.split(/[,\n]/).map((h) => h.trim()).filter(Boolean)
}

/** Suma lo escrito a la lista, sin repetir aunque cambien las mayúsculas. */
export function agregarHabilidades(actuales: string[], texto: string): string[] {
  return separarHabilidades(texto).reduce((lista, nueva) =>
    lista.some((h) => h.toLowerCase() === nueva.toLowerCase()) ? lista : [...lista, nueva], actuales)
}
