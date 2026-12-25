import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { leer } from './almacen'
import { api, ritmo, type ContenidoCv } from './api'
import { pedirCredencial } from './google'
import { estadoRespaldo, exportar, haceFalta, importar, leerRespaldo } from './copia'

vi.mock('./google', () => ({ pedirCredencial: vi.fn() }))

const CATALOGO = ['java', 'sql', 'git', 'docker']
let guardado: Record<string, unknown>
let plan: { correo: string; completo: boolean }
let pedidos: { ruta: string; cuerpo: Record<string, any> }[]

/** Responde como /api/motor, con un catálogo mínimo. */
async function motor(url: string, { body }: { body: string }) {
  const ruta = url.split('/api')[1].replace('/motor', '')
  const cuerpo = JSON.parse(body)
  pedidos.push({ ruta, cuerpo })
  if (ruta === '/habilidades') return Response.json(cuerpo.habilidades.map((h: string) => h.toLowerCase()))
  if (ruta.startsWith('/cuenta')) return Response.json(plan)
  if (ruta === '/pdf') {
    return new Response('%PDF ' + cuerpo.contenido.titulo,
      { headers: { 'Content-Disposition': 'attachment; filename="CV_Ana_QA.pdf"' } })
  }
  if (ruta === '/comparaciones') return Response.json({ sugerencia: null })
  if (!cuerpo.contenido.nombre) return Response.json({ detail: 'El CV necesita un nombre' }, { status: 400 })
  const palabras = JSON.stringify(cuerpo.contenido).toLowerCase().split(/[^a-zñáéíóú]+/)
  const menciona = [...new Set([...CATALOGO, ...cuerpo.habilidades])].filter((h) => palabras.includes(h))
  return Response.json({ html: '', menciona, fueraDelPerfil: [] })
}

beforeEach(() => {
  guardado = {}
  pedidos = []
  let cola: Promise<unknown> = Promise.resolve()
  vi.stubGlobal('chrome', { storage: { local: {
    get: async (clave: string) => structuredClone(clave in guardado ? { [clave]: guardado[clave] } : {}),
    set: async (datos: object) => { Object.assign(guardado, structuredClone(datos)) },
    remove: async (claves: string[]) => claves.forEach((c) => delete guardado[c]),
  } } })
  vi.stubGlobal('navigator', { locks: { // de a uno, como el navegador
    request: (_: string, accion: () => Promise<unknown>) => {
      const turno = cola.then(accion)
      cola = turno.catch(() => {})
      return turno
    },
  } })
  vi.stubGlobal('fetch', vi.fn(motor))
})
afterEach(() => vi.unstubAllGlobals())

const cv = (titulo: string): ContenidoCv => ({ nombre: 'Ana', titulo, contacto: [], secciones: [] })
const crear = (titulo: string, adaptado = false, base: 'QA' | 'GENERAL' = 'QA') => api.crearCv(base, cv(titulo), adaptado, '')
const perfil = (...habilidades: string[]) => api.guardarPerfil('Ana', habilidades)
const oferta = (url = '') => api.guardarPostulacion({ titulo: 'Dev', empresa: '', url, texto: 'Java' })
const desactualizados = async () => (await api.listarCvs()).filter((c) => c.desactualizado).map((c) => c.id)

describe('CV', () => {
  it('sin perfil pide guardarlo primero', async () => {
    await expect(api.listarCvs()).rejects.toMatchObject({ status: 404 })
    await expect(api.comparar({ texto: 'Java', titulo: '' })).rejects.toMatchObject({ status: 404 })
  })

  it('cubre solo lo que menciona y está en el perfil', async () => {
    await perfil('Java', 'SQL')
    await crear('Java y Docker')
    expect((await api.listarCvs())[0].cubre).toEqual(['java'])

    await perfil('Java', 'SQL', 'Docker') // al agregarla, cuenta sin volver a guardar el CV
    expect((await api.listarCvs())[0].cubre).toEqual(['java', 'docker'])
  })

  it('guardar el perfil no envía el correo ni el teléfono, y el CV los conserva', async () => {
    const contacto = ['Valparaíso', '+56 9 0000 0000', 'ana@ejemplo.cl | github.com/ana']
    await perfil('Java')
    const { id } = await api.crearCv('QA', { ...cv('Java, node.js@18. Escríbeme a ana@ejemplo.cl'), contacto }, false, '')
    pedidos = []
    await perfil('Java', 'SQL')

    const enviado = JSON.stringify(pedidos.find((p) => p.ruta === '/vista-previa')?.cuerpo)
    expect(enviado).not.toMatch(/ana@|0000/)
    expect(enviado).toContain('github.com/ana') // lo demás de la línea sí cuenta
    expect(enviado).toContain('node.js@18')
    expect((await api.verCv(id)).contenido.contacto).toEqual(contacto)
  })

  it('al quitar teléfonos y correos no se pierden habilidades junto a fechas o números', async () => {
    const enviadoCon = async (titulo: string, contacto: string[] = []) => {
      pedidos = []
      await api.crearCv('QA', { ...cv(titulo), contacto }, false, '')
      return pedidos.find((p) => p.ruta === '/vista-previa')!.cuerpo.contenido
    }
    await perfil('Java')
    for (const igual of ['2022 - 2024 .NET y SQL', 'Backend 2022-2024 (.NET, C#)', 'ISO 27001 27701', 'EC2 2022 2024', 'C++ 2022 - 2024']) {
      expect((await enviadoCon(igual)).titulo).toBe(igual)
    }
    for (const dato of ['+56 9 1234–5678', '+56 9 1234/5678', '56·9·1234·5678', '9 1234 5678', '223456789', 'ana@ñandú.cl']) {
      expect((await enviadoCon(`Java ${dato} SQL`)).titulo.replace(/\s+/g, ' ')).toBe('Java SQL')
    }
    const { contacto } = await enviadoCon('Java', ['2 2345 6789 / 1234', 'ana@ejemplo.cl|github.com/ana'])
    expect(contacto.join()).not.toMatch(/\d|@/)
    expect(contacto.join()).toContain('github.com/ana')
  })

  it('los topes del motor se explican antes de enviar', async () => {
    await expect(perfil('x'.repeat(101))).rejects.toThrow('Acorta esta habilidad')
    await expect(perfil(...Array.from({ length: 301 }, (_, i) => `h${i}`))).rejects.toThrow('el máximo es 300')
    await perfil('Java')
    await expect(api.comparar({ texto: 'a'.repeat(50_001), titulo: '' })).rejects.toThrow('Selecciona solo la oferta')
  })

  it('un CV que el motor rechaza no impide guardar el perfil ni pierde lo que cubre', async () => {
    await perfil('Java')
    await crear('Java')
    const datos = guardado.calce as { cvs: { contenido: ContenidoCv }[] }
    datos.cvs[0].contenido.nombre = '' // el motor responde 400
    await perfil('Java', 'SQL')
    expect((await api.verPerfil()).habilidades).toEqual(['java', 'sql'])
    expect((await api.listarCvs())[0].cubre).toEqual(['java'])
  })

  it('cada petición lleva un tope de tiempo: si el servicio se cuelga, se puede volver a guardar', async () => {
    await perfil('Java')
    expect(vi.mocked(fetch).mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal)
  })

  it('un CV base reemplaza al anterior de su tipo; uno adaptado, no', async () => {
    await perfil('Java', 'SQL')
    const primero = await crear('Java')
    await crear('SQL', true)
    await crear('Java', false, 'GENERAL')
    expect(await desactualizados()).toEqual([])
    await crear('Java y SQL')
    expect(await desactualizados()).toEqual([primero.id])
  })

  it('guardar el mismo contenido no lo duplica, aunque tenga líneas en blanco', async () => {
    await perfil('Java')
    const { id } = await crear('Java')
    expect((await api.crearCv('QA', { ...cv('Java'), contacto: [' '] }, false, '')).id).toBe(id)
    expect(await api.listarCvs()).toHaveLength(1)
  })

  it('quitar una habilidad desactualiza el CV que la declara, hasta que se edita', async () => {
    await perfil('Java', 'SQL')
    const { id } = await crear('Java y SQL')
    await perfil('Java')
    expect(await desactualizados()).toEqual([id])

    expect((await api.editarCv(id, cv('Java'), '')).desactualizado).toBe(false)
    expect((await api.verCv(id)).contenido.titulo).toBe('Java')
  })

  it('compara solo con los vigentes y sin enviar su contenido', async () => {
    await perfil('Java')
    await crear('Java')
    const { id } = await crear('Java, más nuevo')
    await api.comparar({ texto: 'Java', titulo: 'QA' })
    expect(pedidos.at(-1)).toEqual({ ruta: '/comparaciones', cuerpo: {
      texto: 'Java', titulo: 'QA', habilidades: ['java'], cvs: [{ id, base: 'QA', cubre: ['java'] }],
    } })
  })

  it('si el motor falla o rechaza el CV, no guarda nada', async () => {
    await perfil('Java')
    await expect(api.crearCv('QA', { ...cv('Java'), nombre: '' }, false, '')).rejects.toThrow('necesita un nombre')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin conexión')))
    await expect(crear('Java')).rejects.toMatchObject({ status: 0 })
    expect(await api.listarCvs()).toEqual([])
  })

  it('un backend sin estas rutas no se confunde con que falte el perfil', async () => {
    await perfil('Java')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })))
    await expect(api.comparar({ texto: 'Java', titulo: '' })).rejects.toMatchObject({ status: 0 })
  })

  it('dos pestañas que guardan a la vez no se pisan', async () => {
    await perfil('Java')
    await Promise.all([crear('Java', true), crear('Java', true), oferta()])
    const { cvs, postulaciones } = await leer()
    expect(new Set([...cvs, ...postulaciones].map((x) => x.id)).size).toBe(3)
  })
})

describe('plan', () => {
  it('limita solo los CV adaptados nuevos, y un código lo levanta', async () => {
    await perfil('Java')
    const primero = await crear('Java', true)
    await crear('Java', true)
    await expect(crear('Java', true)).rejects.toMatchObject({ status: 402 })
    await crear('Java') // un CV base no cuenta
    await api.editarCv(primero.id, cv('Java, editado'), 'Dev')
    expect(await api.verPlan()).toEqual({ completo: false, correo: null, adaptados: 2, limite: 2 })

    vi.mocked(pedirCredencial).mockResolvedValue('credencial')
    plan = { correo: 'ana@ejemplo.cl', completo: false }
    expect(await api.recuperarPlan()).toEqual(plan)
    await expect(crear('Java', true)).rejects.toMatchObject({ status: 402 })
    plan.completo = true
    await api.canjear('CALCE-1')
    expect(pedidos.at(-1)).toEqual({ ruta: '/cuenta/canje', cuerpo: { codigo: 'CALCE-1', credencial: 'credencial' } })
    await crear('Java', true)
    expect((await (await exportar()).datos.text())).not.toContain('ana@ejemplo.cl')
  })

  it('borrar la cuenta pide a la nube con la credencial y vuelve al plan gratuito', async () => {
    vi.mocked(pedirCredencial).mockResolvedValue('credencial')
    plan = { correo: 'ana@ejemplo.cl', completo: true }
    await api.canjear('CALCE-1')
    expect((await api.verPlan()).completo).toBe(true)

    await api.borrarCuenta()
    expect(pedidos.at(-1)).toEqual({ ruta: '/cuenta/borrar', cuerpo: { credencial: 'credencial' } })
    expect(await api.verPlan()).toMatchObject({ completo: false, correo: null })
  })

  it('si la nube no responde, el plan sigue completo', async () => {
    vi.mocked(pedirCredencial).mockResolvedValue('credencial')
    plan = { correo: 'ana@ejemplo.cl', completo: true }
    await api.canjear('CALCE-1')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin conexión')))
    await expect(api.borrarCuenta()).rejects.toMatchObject({ status: 0 })
    expect(await api.verPlan()).toMatchObject({ completo: true, correo: 'ana@ejemplo.cl' })
  })
})

describe('postulaciones', () => {
  it('no repite enlaces, pero permite conservar el propio', async () => {
    const { id } = await oferta('https://ejemplo.cl/1')
    await oferta('https://ejemplo.cl/2')
    await expect(oferta('https://ejemplo.cl/1')).rejects.toMatchObject({ status: 409 })
    await api.editarPostulacion(id, { titulo: 'Dev Jr', empresa: ' ', url: 'https://ejemplo.cl/1' })
    expect((await api.listarPostulaciones())[0]).toMatchObject({ titulo: 'Dev Jr', empresa: null })
    await expect(api.editarPostulacion(id, { titulo: 'Dev', empresa: '', url: 'https://ejemplo.cl/2' }))
      .rejects.toMatchObject({ status: 409 })
    await expect(api.editarPostulacion(id, { titulo: ' ', empresa: '', url: '' })).rejects.toMatchObject({ status: 400 })
  })

  it('conserva el PDF que se envió aunque el CV cambie, y no se envía dos veces', async () => {
    await perfil('Java')
    const { id: cvId } = await crear('Java')
    const { id } = await oferta()
    await expect(api.cambiarEstado(id, 'ENTREVISTA')).rejects.toThrow('Primero registra el envío')
    await api.enviar(id, cvId)
    await api.editarCv(cvId, cv('Otro'), '')

    const pdf = await api.pdfEnviado(id)
    expect([pdf.nombre, await pdf.datos.text()]).toEqual(['CV_Ana_QA.pdf', '%PDF Java'])
    await expect(api.enviar(id, cvId)).rejects.toThrow('ya fue enviada')
    await api.cambiarEstado(id, 'ENTREVISTA')
    expect((await api.listarPostulaciones())[0]).toMatchObject({ estado: 'ENTREVISTA', cvId })
  })

  it('borra los CV desactualizados, salvo los enviados', async () => {
    await perfil('Java', 'SQL')
    const enviado = await crear('Java')
    await crear('SQL')
    const vigente = await crear('Java y SQL')
    await api.enviar((await oferta()).id, enviado.id)
    expect(await api.borrarCvDesactualizados()).toEqual({ borrados: 1 })
    expect((await api.listarCvs()).map((c) => c.id)).toEqual([enviado.id, vigente.id])
  })
})

describe('respaldo', () => {
  async function llenar() {
    await perfil('Java')
    await api.enviar((await oferta()).id, (await crear('Java')).id)
    return (await exportar()).datos.text()
  }

  it('se importa en un navegador vacío con los mismos registros y PDF', async () => {
    const texto = await llenar()
    const { cambiadoEn: _, ...antes } = await leer()
    const pdf = guardado['pdf-1']
    guardado = {}
    await importar(leerRespaldo(texto))

    expect(await leer()).toMatchObject(antes)
    expect(guardado['pdf-1']).toEqual(pdf)
    expect((await estadoRespaldo()).haceFalta).toBe(false)
  })

  it('importar reemplaza todo, también los PDF que sobran', async () => {
    const vacio = await (await exportar()).datos.text()
    await llenar()
    await importar(leerRespaldo(vacio))
    expect(await api.listarPostulaciones()).toEqual([])
    expect(guardado['pdf-1']).toBeUndefined()
  })

  it('rechaza archivos ajenos, dañados o incompletos', async () => {
    const bueno = JSON.parse(await llenar())
    const con = (cambio: (r: any) => void) => { const r = structuredClone(bueno); cambio(r); return JSON.stringify(r) }
    expect(() => leerRespaldo(con(() => {}))).not.toThrow()
    for (const malo of [
      '', '{}', 'null', '[]',
      con((r) => { r.formato = 'otro' }),
      con((r) => { r.datos.cvs[0].contenido.secciones = 'texto' }),
      con((r) => { r.datos.cvs[0].base = 'OTRO' }),
      con((r) => { r.datos.cvs = [] }), // la postulación quedaría sin su CV
      con((r) => { r.pdfs = {} }), // y sin el PDF que se envió
      con((r) => { r.datos.postulaciones[0].estado = 'toString' }),
      con((r) => { r.datos.postulaciones.push(r.datos.postulaciones[0]) }),
    ]) expect(() => leerRespaldo(malo)).toThrow('no es un respaldo')
  })

  it('avisa si nunca hubo uno o si hay cambios y pasó una semana', async () => {
    await llenar()
    const datos = { ...await leer(), cambiadoEn: '2026-12-05T00:00:00.000Z' }
    const el = (dia: number) => Date.parse(`2026-12-${dia}T00:00:00.000Z`)
    expect(haceFalta(datos, null)).toBe(true)
    expect(haceFalta({ ...datos, cvs: [] }, null)).toBe(false)
    expect(haceFalta(datos, '2026-12-04T00:00:00.000Z', el(10))).toBe(false)
    expect(haceFalta(datos, '2026-12-04T00:00:00.000Z', el(12))).toBe(true)
    expect(haceFalta(datos, '2026-12-06T00:00:00.000Z', el(30))).toBe(false)
  })
})

describe('límite de peticiones del motor', () => {
  const encabezados = { 'RateLimit-Limit': '300', 'RateLimit-Remaining': '42', 'RateLimit-Reset': '17' }

  it('lee el ritmo de los encabezados y lo conserva si el backend no los envía', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ html: '', menciona: [], fueraDelPerfil: [] }, { headers: encabezados })))
    await api.vistaPrevia(cv('QA'))
    expect(ritmo()).toEqual({ limite: 300, restantes: 42, reinicio: 17 })

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ html: '', menciona: [], fueraDelPerfil: [] })))
    await api.vistaPrevia(cv('QA'))
    expect(ritmo()).toEqual({ limite: 300, restantes: 42, reinicio: 17 })
  })

  it('con 429 lanza un error amable con los segundos de espera', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ detail: 'texto del backend' },
      { status: 429, headers: { ...encabezados, 'RateLimit-Remaining': '0', 'Retry-After': '12' } })))
    const error = await api.vistaPrevia(cv('QA')).catch((e) => e)
    expect(error).toMatchObject({ status: 429, espera: 12 })
    expect(error.message).toBe('Calce recibió muchas peticiones seguidas desde tu conexión. Se reinicia en 12 s; lo que escribiste no se pierde.')
    expect(ritmo()?.restantes).toBe(0)
  })

  it('sin Retry-After espera 60 s', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 429 })))
    await expect(api.vistaPrevia(cv('QA'))).rejects.toMatchObject({ status: 429, espera: 60 })
  })
})
