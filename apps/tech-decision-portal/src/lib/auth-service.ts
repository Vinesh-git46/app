import { InteractionRequiredAuthError, type AccountInfo } from '@azure/msal-browser';
import { entraClientId, entraTenantId, graphScopes, msalInstance } from './msal-config';

export { msalInstance };

let initializationPromise: Promise<void> | undefined;
let signInPromise: Promise<AccountInfo> | undefined;

export function initializeSharePointAuth(): Promise<void> {
  initializationPromise ??= (async () => {
    await msalInstance.initialize();
    const response = await msalInstance.handleRedirectPromise();
    const account = response?.account ?? msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0];
    if (account) msalInstance.setActiveAccount(account);
  })().catch((error: unknown) => {
    initializationPromise = undefined;
    throw new Error(getSharePointErrorMessage(error));
  });
  return initializationPromise;
}

export function getCurrentAccount(): AccountInfo | null {
  return msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0] ?? null;
}

const assertAuthConfigured = (): void => {
  const missing = [
    ['APP_ENTRA_CLIENT_ID', entraClientId],
    ['APP_ENTRA_TENANT_ID', entraTenantId],
  ].filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`SharePoint sign-in is not configured. Set ${missing.join(' and ')}.`);
};

export function signInToSharePoint(): Promise<AccountInfo> {
  if (signInPromise) return signInPromise;

  signInPromise = (async () => {
    await initializeSharePointAuth();
    assertAuthConfigured();
    const existingAccount = getCurrentAccount();
    if (existingAccount) return existingAccount;

    try {
      const response = await msalInstance.loginPopup({ scopes: [...graphScopes] });
      if (!response.account) throw new Error('Microsoft sign-in did not return an account.');
      msalInstance.setActiveAccount(response.account);
      return response.account;
    } catch (error: unknown) {
      throw new Error(getSharePointErrorMessage(error));
    }
  })().finally(() => {
    signInPromise = undefined;
  });

  return signInPromise;
}

export async function signOutFromSharePoint(): Promise<void> {
  await initializeSharePointAuth();
  await msalInstance.logoutPopup({ account: getCurrentAccount() ?? undefined });
}

export async function getGraphAccessToken(): Promise<string> {
  await initializeSharePointAuth();
  assertAuthConfigured();
  const account = getCurrentAccount() ?? await signInToSharePoint();

  try {
    const response = await msalInstance.acquireTokenSilent({ account, scopes: [...graphScopes] });
    return response.accessToken;
  } catch (error: unknown) {
    if (!(error instanceof InteractionRequiredAuthError)) {
      throw new Error(getSharePointErrorMessage(error));
    }
    try {
      const response = await msalInstance.acquireTokenPopup({ account, scopes: [...graphScopes] });
      return response.accessToken;
    } catch (popupError: unknown) {
      throw new Error(getSharePointErrorMessage(popupError));
    }
  }
}

export function getSharePointErrorMessage(error: unknown): string {
  const details = (error ?? {}) as { code?: string; errorCode?: string; message?: string };
  const code = `${details.errorCode ?? ''} ${details.code ?? ''}`.toLowerCase();
  const message = details.message ?? (error instanceof Error ? error.message : String(error));
  const normalizedMessage = message.toLowerCase();

  if (code.includes('consent_required') || normalizedMessage.includes('consent_required')) {
    return 'Microsoft Graph consent is required. Ask your administrator to grant delegated consent for Sites.Selected.';
  }
  if (code.includes('interaction_required') || normalizedMessage.includes('interaction_required')) {
    return 'Microsoft sign-in requires another interaction. Complete the sign-in popup and try again.';
  }
  if (code.includes('interaction_in_progress') || normalizedMessage.includes('interaction_in_progress')) {
    return 'A Microsoft sign-in interaction is already in progress. Complete or close the open popup before trying again.';
  }
  return message || 'SharePoint authentication failed.';
}