import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, mensajeDe, POLITICA, type EstadoPlan } from './api'
import { hayAccesoConGoogle } from './google'

export function MiPlan({ version, alCambiar, conGoogle = hayAccesoConGoogle }: {
  version: number; alCambiar: () => void; conGoogle?: boolean
}) {
  const [plan, setPlan] = useState<EstadoPlan | null>(null)
  const [codigo, setCodigo] = useState('')
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const botonBorrar = useRef<HTMLButtonElement>(null)
  const devolverFoco = useRef(false)

  useEffect(() => {
    let vigente = true
    api.verPlan().then((p) => { if (vigente) setPlan(p) }).catch(() => { /* Panel muestra el motivo */ })
    return () => { vigente = false }
  }, [version])

  // al cancelar, el botón vuelve a existir recién después de dibujar: ahí se le devuelve el foco
  useEffect(() => {
    if (!confirmando && devolverFoco.current) botonBorrar.current?.focus()
    devolverFoco.current = false
  }, [confirmando])

  async function ejecutar(accion: () => Promise<{ completo: boolean; correo: string }>) {
    setOcupado(true)
    setAviso('')
    setError('')
    try {
      const { completo, correo } = await accion()
      setAviso(completo ? 'Plan completo activado.' : `${correo} todavía no tiene el plan completo.`)
      if (completo) alCambiar()
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setOcupado(false)
    }
  }

  async function borrar() {
    setOcupado(true)
    setAviso('')
    setError('')
    try {
      await api.borrarCuenta()
      setConfirmando(false)
      setAviso('Tu cuenta se borró de Calce.')
      alCambiar()
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setOcupado(false)
    }
  }

  const politica = (
    <p className="detalle"><a href={POLITICA} target="_blank" rel="noreferrer">Política de privacidad</a></p>
  )

  if (!plan) return null
  return (
    <section className="separado respaldo" aria-labelledby="plan-titulo">
      <h2 id="plan-titulo">{plan.completo ? 'Plan completo' : 'Plan gratuito'}</h2>
      {plan.completo
        ? <p className="detalle">CV adaptados sin límite. Cuenta: {plan.correo}.</p>
        : <p className="detalle">Tienes {plan.adaptados} de {plan.limite} CV adaptados. Todo lo demás es sin límite.
          Durante la beta los códigos son gratis: pídele uno a quien te invitó.</p>}
      {plan.completo && (
        <>
          {confirmando ? (
            <div className="aviso-vista" role="alert">
              <span className="marca" aria-hidden="true">⚠</span>
              <div>
                <p>Esto borra de Calce tu correo y tu código. Vuelves al plan gratuito y el código no se puede
                  volver a usar. Tus CV y postulaciones siguen en este navegador.</p>
                <div className="fila">
                  <button className="peligro" disabled={ocupado} onClick={borrar}>Sí, borrar mi cuenta</button>
                  <button className="secundario" disabled={ocupado} autoFocus
                    onClick={() => { devolverFoco.current = true; setConfirmando(false) }}>Cancelar</button>
                </div>
              </div>
            </div>
          ) : (
            <button ref={botonBorrar} className="secundario" disabled={ocupado}
              onClick={() => { setError(''); setAviso(''); setConfirmando(true) }}>Borrar mi cuenta</button>
          )}
          {politica}
        </>
      )}
      {!plan.completo && !conGoogle && (
        <p className="detalle">Esta versión todavía no puede canjear códigos.</p>
      )}
      {!plan.completo && conGoogle && (
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); ejecutar(() => api.canjear(codigo)) }}>
          <label>Código
            <input value={codigo} onChange={(e) => setCodigo(e.target.value)} maxLength={60} required
              placeholder="CALCE-XXXXX-XXXXX-XXXXX-XXXXX" autoComplete="off" spellCheck={false} />
          </label>
          <p className="detalle">El código queda ligado a tu cuenta de Google. Calce guarda solo tu correo y el
            identificador de esa cuenta; tus CV siguen en este navegador.</p>
          {politica}
          <div className="fila">
            <button disabled={ocupado}>Canjear con Google</button>
            <button type="button" className="secundario" disabled={ocupado}
              onClick={() => ejecutar(api.recuperarPlan)}>Ya canjeé uno</button>
          </div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <p role="status">{aviso}</p>
    </section>
  )
}
