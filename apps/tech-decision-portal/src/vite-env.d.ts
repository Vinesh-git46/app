/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SHAREPOINT_SUBMISSION_SAVE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
