import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MsalProvider } from '@azure/msal-react';
import './index.css';
import App from '@/app';
import { initializeSharePointAuth, msalInstance } from '@/lib/auth-service';
import { runSharePointConnectionDiagnostic } from '@/lib/sharepoint-diagnostic';

const root = createRoot(document.getElementById('root')!);

if (APP_ENV.DEV) {
  Object.assign(window, { runSharePointConnectionDiagnostic });
}

const authResponseParams = new URLSearchParams(
  [window.location.search.slice(1), window.location.hash.slice(1)].filter(Boolean).join('&'),
);
const isAuthResponsePage = ['code', 'error', 'access_token', 'id_token'].some((key) => authResponseParams.has(key));

if (!isAuthResponsePage) {
  void initializeSharePointAuth()
    .catch((error: unknown) => {
      console.error('SharePoint authentication initialization failed.', error);
    })
    .then(() => {
      root.render(
        <StrictMode>
          <MsalProvider instance={msalInstance}>
            <App />
          </MsalProvider>
        </StrictMode>,
      );
    });
}
