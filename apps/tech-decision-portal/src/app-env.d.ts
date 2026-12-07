interface AppEnvironment {
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
  readonly API_BASE_URL: string;
  readonly ENTRA_CLIENT_ID: string;
  readonly ENTRA_TENANT_ID: string;
  readonly SHAREPOINT_HOSTNAME: string;
  readonly SHAREPOINT_SITE_PATH: string;
  readonly AZURE_SEARCH_ENDPOINT: string;
  readonly AZURE_SEARCH_API_KEY: string;
  readonly AZURE_SEARCH_INDEX: string;
  readonly POWER_AUTOMATE_DOC_GEN_URL: string;
  readonly POWER_AUTOMATE_FLOW_URL: string;
}

declare const APP_ENV: Readonly<AppEnvironment>;

declare module '*.css';