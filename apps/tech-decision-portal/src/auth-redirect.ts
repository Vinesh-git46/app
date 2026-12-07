import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge';

void broadcastResponseToMainFrame().catch((error: unknown) => {
  console.error('MSAL redirect bridge could not relay the authentication response.', error);
});
