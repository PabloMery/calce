import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Editor } from './Editor'
import '../panel.css'

const parametros = new URLSearchParams(location.search)
const id = parametros.get('cv')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Editor id={id ? Number(id) : null} adaptar={parametros.has('adaptar')} />
  </StrictMode>,
)
