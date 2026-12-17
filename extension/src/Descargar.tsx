import { useState, type ReactNode } from 'react'
import { mensajeDe, type Archivo } from './api'

export function descargar({ nombre, datos }: Archivo) {
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(datos)
  enlace.download = nombre
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000) // deja terminar la descarga
}

export function Descargar({ pedir, children }: { pedir: () => Promise<Archivo>; children: ReactNode }) {
  const [error, setError] = useState('')
  const [pidiendo, setPidiendo] = useState(false)

  async function alPulsar() {
    setPidiendo(true)
    setError('')
    try {
      descargar(await pedir())
    } catch (e) {
      setError(mensajeDe(e))
    } finally {
      setPidiendo(false)
    }
  }

  return (
    <>
      <button type="button" className="enlace" disabled={pidiendo} onClick={alPulsar}>{children}</button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  )
}
