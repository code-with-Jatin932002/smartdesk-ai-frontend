/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend base URL including /api, e.g. http://localhost:5050/api */
  readonly VITE_API_URL: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
