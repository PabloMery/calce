import type { ContenidoCv, Seccion } from '../api'

export const seccion = (titulo: string): Seccion => ({ titulo, parrafos: [], categorias: [], entradas: [] })

export const estaVacia = (s: Seccion) => !s.parrafos.length && !s.categorias.length && !s.entradas.length

const tieneTexto = (valor: unknown): boolean =>
  typeof valor === 'string' ? valor.trim() !== '' : Object.values(valor as object).some(tieneTexto)

/** ¿Hay algo escrito, además del nombre y los títulos de las secciones? */
export const estaEnBlanco = (c: ContenidoCv) =>
  !tieneTexto([c.titulo, c.contacto, c.secciones.map(({ titulo: _, ...resto }) => resto)])

/** Las pistas de cada campo de contacto de un CV nuevo, en el orden en que salen en el PDF. */
export const PISTAS_CONTACTO = ['Comuna o ciudad', 'Teléfono', 'Correo', 'LinkedIn', 'GitHub o portafolio']

export const NUEVO: ContenidoCv = {
  nombre: '', titulo: '', contacto: PISTAS_CONTACTO.map(() => ''),
  secciones: ['RESUMEN', 'COMPETENCIAS TÉCNICAS', 'EXPERIENCIA', 'PROYECTOS', 'EDUCACIÓN'].map(seccion),
}

const TIPOS = [
  { patron: /proyecto/i, nombre: 'Proyecto', titulo: 'Nombre del proyecto', detalle: 'Tecnologías, año, enlace' },
  { patron: /educa|estudi|formaci|curso|certific/i, nombre: 'Estudio', titulo: 'Carrera o curso', detalle: 'Institución, años' },
  { patron: /experiencia|pr[aá]ctica|laboral|trabajo/i, nombre: 'Experiencia', titulo: 'Cargo y empresa', detalle: 'Fechas, lugar' },
]
const OTRO = {
  nombre: 'Experiencia, proyecto o estudio', titulo: 'Cargo, proyecto o carrera', detalle: 'Empresa, fechas, tecnologías',
}

/** Cómo llamar a lo que va en una sección, según su título. */
export const tipoDeEntrada = (titulo: string) => TIPOS.find((t) => t.patron.test(titulo)) ?? OTRO

/** Persona ficticia: muestra qué es cada cosa antes de empezar a escribir. */
export const EJEMPLO: ContenidoCv = {
  nombre: 'ANA PÉREZ SOTO', titulo: 'Desarrolladora Full Stack Junior',
  contacto: ['Valparaíso', '+56 9 0000 0000', 'ana@ejemplo.cl', 'linkedin.com/in/ejemplo'],
  secciones: [
    { ...seccion('RESUMEN'), parrafos: ['Desarrolladora con base en Java y React. Esto es un texto: uno o más párrafos.'] },
    {
      ...seccion('COMPETENCIAS TÉCNICAS'),
      categorias: [
        { nombre: 'Lenguajes', texto: 'Java, TypeScript, SQL' },
        { nombre: 'Herramientas', texto: 'Git, Docker, PostgreSQL' },
      ],
    },
    {
      ...seccion('EXPERIENCIA'),
      entradas: [{
        titulo: 'Practicante de desarrollo – Empresa Ejemplo', detalle: 'Enero – Marzo 2026',
        logros: ['Construí una API REST para registrar pedidos.', 'Escribí pruebas para los casos más usados.'],
      }],
    },
    {
      ...seccion('PROYECTOS'),
      entradas: [{ titulo: 'Agenda de turnos', detalle: 'React, Spring Boot  |  2026', logros: ['Publiqué la primera versión en dos meses.'] }],
    },
    { ...seccion('EDUCACIÓN'), entradas: [{ titulo: 'Analista Programador', detalle: 'Instituto Ejemplo  |  2024 – 2026', logros: [] }] },
  ],
}
