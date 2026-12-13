const BASE = 'http://127.0.0.1:8080/api'

export interface Oferta { texto: string; url: string; titulo: string }
export interface Perfil { nombre: string; habilidades: string[]; version: number }
export interface Comparacion {
  requisitos: string[]
  cumples: string[]
  teFalta: string[]
  cvReutilizable: number | null
}

export class ErrorApi extends Error {
  constructor(public readonly status: number, mensaje: string) {
    super(mensaje)
  }
}

const MENSAJES: Record<number, string> = {
  0: 'No pude conectar con el backend. ¿Está corriendo mvn spring-boot:run?',
  400: 'Faltan datos o alguno es demasiado largo.',
}

async function pedir<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new ErrorApi(0, MENSAJES[0])
  }
  if (!respuesta.ok) {
    throw new ErrorApi(respuesta.status,
      MENSAJES[respuesta.status] ?? `El backend respondió con error ${respuesta.status}.`)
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
}

/** "Java,  SQL\nGit," → ["Java", "SQL", "Git"] */
export function separarHabilidades(texto: string): string[] {
  return texto.split(/[,\n]/).map((h) => h.trim()).filter(Boolean)
}
