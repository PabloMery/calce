import { useEffect, useState } from 'react'

const direccion = () => ({ origins: chrome.runtime.getManifest().host_permissions })

/** Firefox da el permiso de dirección al instalar, pero no al actualizar, y se puede quitar: sin él, nada conecta. */
export function Permiso({ alPermitir }: { alPermitir: () => void }) {
  const [falta, setFalta] = useState(false)

  useEffect(() => { chrome.permissions.contains(direccion()).then((tiene) => setFalta(!tiene)) }, [])

  if (!falta) return null
  return (
    <div className="alerta" role="alert">
      <p>Falta un permiso: sin él, Calce no puede conectarse a su servicio para comparar ofertas ni crear tus PDF.</p>
      {/* request va antes de cualquier await, o el navegador lo rechaza */}
      <button onClick={() => chrome.permissions.request(direccion()).then((dado) => {
        if (dado) { setFalta(false); alPermitir() }
      })}>Permitir conexión</button>
    </div>
  )
}
