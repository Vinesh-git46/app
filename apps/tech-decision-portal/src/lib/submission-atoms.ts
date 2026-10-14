import { atom } from 'jotai';

export interface WizardStep {
  id: string;
  title: string;
  description: string;
  phase: 'plan' | 'pilot' | 'implement';
  isComplete: boolean;
  isActive: boolean;
}

const initialSteps: WizardStep[] = [
  // Plan Phase
  { id: 'problem', title: 'Problem Statement', description: 'Define the challenge', phase: 'plan', isComplete: false, isActive: true },
  { id: 'solutions', title: 'Solution Options', description: 'Explore alternatives', phase: 'plan', isComplete: false, isActive: false },
  { id: 'existing-check', title: 'Existing Resources', description: 'Check for duplicates', phase: 'plan', isComplete: false, isActive: false },
  { id: 'programs', title: 'Related Programs', description: 'Link to initiatives', phase: 'plan', isComplete: false, isActive: false },
  { id: 'costs-benefits', title: 'Costs & Benefits', description: 'Financial analysis', phase: 'plan', isComplete: false, isActive: false },
  { id: 'risks', title: 'Risk Assessment', description: 'Identify challenges', phase: 'plan', isComplete: false, isActive: false },
  { id: 'strategic-goals', title: 'Strategic Alignment', description: 'Connect to goals', phase: 'plan', isComplete: false, isActive: false },
  // Pilot Phase
  { id: 'pilot-setup', title: 'Pilot Setup', description: 'Configure evaluation', phase: 'pilot', isComplete: false, isActive: false },
  { id: 'pilot-location', title: 'Location Selection', description: 'Choose corridor/project', phase: 'pilot', isComplete: false, isActive: false },
  { id: 'pilot-metrics', title: 'Success Metrics', description: 'Define KPIs', phase: 'pilot', isComplete: false, isActive: false },
  { id: 'pilot-governance', title: 'Governance Plan', description: 'Oversight structure', phase: 'pilot', isComplete: false, isActive: false },
  // Implement Phase
  { id: 'operationalization', title: 'Operationalization', description: 'Deployment plan', phase: 'implement', isComplete: false, isActive: false },
  { id: 'change-management', title: 'Change Management', description: 'Training & adoption', phase: 'implement', isComplete: false, isActive: false },
  { id: 'schedule', title: 'Implementation Schedule', description: 'Timeline & milestones', phase: 'implement', isComplete: false, isActive: false },
  { id: 'review', title: 'Final Review', description: 'Submit for approval', phase: 'implement', isComplete: false, isActive: false },
];

export const wizardStepsAtom = atom<WizardStep[]>(initialSteps);
export const currentStepIndexAtom = atom(0);
export const activeSubmissionIdAtom = atom<string | null>(null);

// Document context for Copilot Q&A
// Stores the full processed document for multi-turn conversations
export interface DocumentSection {
  title: string;
  content: string;
  startIndex: number;
  lineNumber: number; // 1-based line number
  pageNumber?: number; // Page number if available
}

export interface DocumentAnalysis {
  wordCount: number;
  sections: DocumentSection[];
  keyTopics: string[];
  hasNumbers: boolean;
  hasDates: boolean;
  summary: string;
  pageCount?: number; // If document has pages
}

export interface CanonicalDocument {
  fileName: string;
  rawContent: string; // Full processed text content
  analysis?: DocumentAnalysis; // Pre-computed analysis (optional, can be computed lazily)
  processedAt: Date; // When the document was processed
  metadata?: {
    originalSize?: number;
    textLength?: number;
    pageCount?: number;
  };
}

// Legacy interface for backward compatibility
export interface UploadedDocument {
  fileName: string;
  content: string;
  uploadedAt: Date;
}

// Primary atom for document-grounded Q&A - stores full canonical document
export const canonicalDocumentAtom = atom<CanonicalDocument | null>(null);

// Legacy atom (deprecated, use canonicalDocumentAtom)
export const uploadedDocumentAtom = atom<UploadedDocument | null>(null);

export const currentPhaseAtom = atom((get) => {
  const steps = get(wizardStepsAtom);
  const currentIndex = get(currentStepIndexAtom);
  return steps[currentIndex]?.phase || 'plan';
});

export const phaseProgressAtom = atom((get) => {
  const steps = get(wizardStepsAtom);
  const planSteps = steps.filter(s => s.phase === 'plan');
  const pilotSteps = steps.filter(s => s.phase === 'pilot');
  const implementSteps = steps.filter(s => s.phase === 'implement');
  
  return {
    plan: Math.round((planSteps.filter(s => s.isComplete).length / planSteps.length) * 100),
    pilot: Math.round((pilotSteps.filter(s => s.isComplete).length / pilotSteps.length) * 100),
    implement: Math.round((implementSteps.filter(s => s.isComplete).length / implementSteps.length) * 100),
    overall: Math.round((steps.filter(s => s.isComplete).length / steps.length) * 100),
  };
});
