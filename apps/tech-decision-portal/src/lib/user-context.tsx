import { createContext, useContext, useState, type ReactNode } from 'react';
import type { UserRoleKey } from '@/generated/models/user-model';

interface UserContextValue {
  currentRole: UserRoleKey;
  setCurrentRole: (role: UserRoleKey) => void;
  userId: string;
  userName: string;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentRole, setCurrentRole] = useState<UserRoleKey>('RoleKey0'); // Default: Submitter

  // Mock user - in real app would come from auth
  const value: UserContextValue = {
    currentRole,
    setCurrentRole,
    userId: 'user-001',
    userName: 'Alex Chen',
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUserContext() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUserContext must be used within UserProvider');
  }
  return context;
}

export const roleLabels: Record<UserRoleKey, string> = {
  RoleKey0: 'Submitter',
  RoleKey1: 'Governance Committee',
  RoleKey2: 'Executive Committee',
};

export const roleDescriptions: Record<UserRoleKey, string> = {
  RoleKey0: 'Submit and track technology initiatives',
  RoleKey1: 'Review, prioritize, and govern submissions',
  RoleKey2: 'View budgets, benefits, and strategic overview',
};
