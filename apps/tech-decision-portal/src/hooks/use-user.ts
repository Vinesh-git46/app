import { useMsal } from '@azure/msal-react';

export const useUser = () => {
  const { accounts } = useMsal();
  const account = accounts[0];

  return {
    data: account
      ? {
          fullName: account.name ?? account.username,
          userPrincipalName: account.username,
        }
      : undefined,
  };
};
