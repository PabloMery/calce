import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Editor } from './Editor'
import '../panel.css'

const id = new URLSearchParams(location.search).get('cv')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Editor id={id ? Number(id) : null} />
  </StrictMode>,
)
