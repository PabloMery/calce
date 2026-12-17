import { ErrorApi } from './api'

/** No es secreto: identifica a Calce ante Google. Vacío hasta crear el proyecto (README). */
const CLIENTE = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
export const hayAccesoConGoogle = CLIENTE !== ''

/** Abre la ventana de Google y devuelve la credencial que comprueba el backend. Solo pide el correo. */
export async function pedirCredencial(): Promise<string> {
  const nonce = crypto.randomUUID()
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: CLIENTE, response_type: 'id_token', scope: 'openid email', nonce,
    redirect_uri: chrome.identity.getRedirectURL(), prompt: 'select_account',
  })
  let vuelta: string | undefined
  try {
    vuelta = await chrome.identity.launchWebAuthFlow({ url, interactive: true })
  } catch { /* cerró la ventana */ }
  const credencial = new URLSearchParams(new URL(vuelta ?? 'https://sin.respuesta').hash.slice(1)).get('id_token')
  // el nonce prueba que la respuesta es de este pedido y no una anterior
  if (!credencial || nonceDe(credencial) !== nonce) throw new ErrorApi(0, 'No se completó el acceso con Google.')
  return credencial
}

function nonceDe(jwt: string): unknown {
  try {
    return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).nonce
  } catch {
    return undefined
  }
}
