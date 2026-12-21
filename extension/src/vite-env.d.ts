/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Dirección del backend al compilar (https://... o local); sin ella, http://127.0.0.1:8080. */
  readonly VITE_API?: string
}
