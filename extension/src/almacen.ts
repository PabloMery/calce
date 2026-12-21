import type { ContenidoCv, Cv, Perfil, Postulacion } from './api'

/** Los datos viven en la extensión: solo se borran al desinstalarla, no al limpiar el navegador. */
export type CvGuardado = Omit<Cv, 'desactualizado'> & { contenido: ContenidoCv }
export type PostulacionGuardada = Postulacion & { texto: string }
export interface Datos {
  perfil: Perfil | null
  cvs: CvGuardado[]
  postulaciones: PostulacionGuardada[]
  siguienteId: number
  cambiadoEn: string | null
}
export interface Plan { correo: string; completo: boolean }
export interface PdfGuardado { nombre: string; base64: string }

const DATOS = 'calce'
const RESPALDADO = 'respaldadoEn'
const PLAN = 'plan'
const clavePdf = (postulacion: number) => `pdf-${postulacion}` // aparte, para no leerlos al listar

export async function leer(): Promise<Datos> {
  const guardado = await chrome.storage.local.get(DATOS)
  return { perfil: null, cvs: [], postulaciones: [], siguienteId: 1, cambiadoEn: null, ...(guardado[DATOS] as object) }
}

/** Lee, cambia y guarda de una vez: el panel y el editor pueden guardar al mismo tiempo. Si falla, nada cambia. */
export function cambiar<T>(accion: (datos: Datos) => T | Promise<T>): Promise<T> {
  return navigator.locks.request(DATOS, async () => {
    const datos = await leer()
    const resultado = await accion(datos)
    datos.cambiadoEn = new Date().toISOString()
    await chrome.storage.local.set({ [DATOS]: datos })
    return resultado
  }) as Promise<T>
}

export const guardarPdf = (postulacion: number, pdf: PdfGuardado) =>
  chrome.storage.local.set({ [clavePdf(postulacion)]: pdf })

export async function leerPdf(postulacion: number) {
  const clave = clavePdf(postulacion)
  return (await chrome.storage.local.get(clave))[clave] as PdfGuardado | undefined
}

export async function respaldadoEn() {
  return ((await chrome.storage.local.get(RESPALDADO))[RESPALDADO] as string | undefined) ?? null
}
export const marcarRespaldo = () => chrome.storage.local.set({ [RESPALDADO]: new Date().toISOString() })

/** Fuera del respaldo: el plan es de la cuenta y se recupera con Google. */
export async function leerPlan() {
  return (await chrome.storage.local.get(PLAN))[PLAN] as Plan | undefined
}
export const guardarPlan = (plan: Plan) => chrome.storage.local.set({ [PLAN]: plan })
export const borrarPlan = () => chrome.storage.local.remove([PLAN])

/** Un solo set: o queda todo lo nuevo, o sigue todo lo anterior. */
export function reemplazar(datos: Datos, pdfs: Record<string, PdfGuardado>): Promise<void> {
  return navigator.locks.request(DATOS, async () => {
    const anteriores = (await leer()).postulaciones.map((p) => p.id)
    const ahora = new Date().toISOString()
    await chrome.storage.local.set({
      [DATOS]: { ...datos, cambiadoEn: ahora },
      [RESPALDADO]: ahora, // el archivo importado ya es un respaldo
      ...Object.fromEntries(Object.entries(pdfs).map(([id, pdf]) => [clavePdf(Number(id)), pdf])),
    })
    await chrome.storage.local.remove(anteriores.filter((id) => !pdfs[id]).map(clavePdf))
  }) as Promise<void>
}
