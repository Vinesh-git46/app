import { PublicClientApplication } from '@azure/msal-browser';

export const entraClientId = APP_ENV.ENTRA_CLIENT_ID?.trim() ?? '';
export const entraTenantId = APP_ENV.ENTRA_TENANT_ID?.trim() ?? '';
export const graphScopes = ['Sites.Selected'] as const;

export const msalInstance = new PublicClientApplication({
  auth: {
    clientId: entraClientId || '00000000-0000-0000-0000-000000000000',
    authority: `https://login.microsoftonline.com/${entraTenantId || 'common'}`,
    redirectUri: new URL('/redirect.html', window.location.origin).href,
    postLogoutRedirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage',
  },
});