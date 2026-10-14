import { createContext, useContext } from 'react';

// Context to share step state between layout and submit page
export interface SubmitStepContextType {
  currentStep: number;
  setCurrentStep: (step: number) => void;
}

export const SubmitStepContext = createContext<SubmitStepContextType | null>(null);

export const useSubmitStep = () => {
  const context = useContext(SubmitStepContext);
  return context;
};
