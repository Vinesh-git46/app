/**
 * Form Field Questions Mapping
 * 
 * Maps each form field to a specific question that Azure AI Search
 * will use to extract relevant information from uploaded documents.
 * 
 * The questions and hints are designed to match how users might describe these
 * topics in their project documentation, including various common phrasings.
 */

export type FormFieldKey = 
  | 'title'
  | 'description'
  | 'problemStatement'
  | 'solutionOptions'
  | 'commercialModel'
  | 'governanceStructure'
  | 'iterationPlan'
  | 'deploymentPlan'
  | 'trainingNeeds'
  | 'changeManagement'
  | 'stakeholders'
  | 'budgetNeeded'
  | 'totalBenefits'
  | 'pilotDuration';

export interface FieldQuestion {
  question: string;
  hints: string[];
  type: 'text' | 'number';
  formSection: string;
  required: boolean;
}

/**
 * Questions mapped to each form field
 * These questions guide the AI extraction process
 * 
 * IMPORTANT: Hints are searched in order, so put the most specific/common ones first.
 * The extraction will look for these as:
 * 1. Key-value pairs (e.g., "Initiative Title: Smart Traffic")
 * 2. Section headers (e.g., "Problem Statement" as a heading)
 * 3. Inline patterns (e.g., "The problem statement is...")
 */
export const FORM_FIELD_QUESTIONS: Record<FormFieldKey, FieldQuestion> = {
  // Overview Section
  title: {
    question: 'What is the title or name of this technology initiative or project?',
    hints: [
      // Most common key-value patterns
      'initiative title',
      'project title',
      'project name',
      'initiative name',
      'submission title',
      'solution name',
      'proposal title',
      // Alternative phrasings
      'title',
      'name of the project',
      'name of the initiative',
      'technology name',
      'system name',
      'program name',
    ],
    type: 'text',
    formSection: 'Overview',
    required: true,
  },

  description: {
    question: 'What is the description or overview of this technology initiative?',
    hints: [
      // Most common section headers
      'project description',
      'initiative description',
      'executive summary',
      'project overview',
      'initiative overview',
      // Alternative phrasings
      'description',
      'overview',
      'summary',
      'about this project',
      'about this initiative',
      'introduction',
      'background',
      'project summary',
      'brief description',
      'high-level overview',
      'abstract',
    ],
    type: 'text',
    formSection: 'Overview',
    required: true,
  },

  problemStatement: {
    question: 'What is the problem statement or challenge this initiative aims to solve?',
    hints: [
      // Most common patterns for this field
      'problem statement',
      'problem to solve',
      'the problem',
      'challenge',
      'current challenges',
      'business problem',
      // Alternative phrasings
      'issue',
      'problem',
      'pain point',
      'pain points',
      'current state',
      'problem definition',
      'what problem',
      'why this initiative',
      'gaps',
      'needs',
      'opportunity',
      'reason for initiative',
      'justification',
      'current issues',
      'existing problems',
    ],
    type: 'text',
    formSection: 'Overview',
    required: true,
  },

  // Solution Options Section
  solutionOptions: {
    question: 'What solution options or alternatives were considered for this initiative?',
    hints: [
      // Most common patterns
      'solution options',
      'alternative solutions',
      'alternatives considered',
      'options considered',
      'proposed solution',
      // Alternative phrasings
      'solution',
      'alternatives',
      'options',
      'approach',
      'methodology',
      'solution approach',
      'recommended solution',
      'comparison of options',
      'solution analysis',
      'evaluation of options',
      'technology options',
      'other approaches',
      'build vs buy',
      'vendor comparison',
    ],
    type: 'text',
    formSection: 'Solution Options',
    required: false,
  },

  // Cost & Benefits Section
  budgetNeeded: {
    question: 'What is the total budget or lifecycle cost required for this initiative?',
    hints: [
      // Most specific patterns first
      'total budget',
      'budget needed',
      'budget required',
      'total cost',
      'total lifecycle cost',
      'project cost',
      'estimated cost',
      'cost estimate',
      // Alternative phrasings
      'budget',
      'cost',
      'investment',
      'funding required',
      'funding needed',
      'capital required',
      'capital investment',
      'lifecycle cost',
      'implementation cost',
      'total investment',
      'financial requirement',
      'funding',
      'expenditure',
    ],
    type: 'number',
    formSection: 'Cost & Benefits',
    required: false,
  },

  totalBenefits: {
    question: 'What are the projected benefits, ROI, or value of this initiative?',
    hints: [
      // Most specific patterns first
      'total benefits',
      'projected benefits',
      'expected benefits',
      'total savings',
      'cost savings',
      'return on investment',
      // Alternative phrasings
      'benefits',
      'benefit',
      'roi',
      'savings',
      'value',
      'business value',
      'value proposition',
      'expected value',
      'projected value',
      'financial benefits',
      'annual savings',
      'efficiency gains',
      'productivity gains',
      'revenue impact',
    ],
    type: 'number',
    formSection: 'Cost & Benefits',
    required: false,
  },

  // Commercial Model Section
  commercialModel: {
    question: 'What is the commercial model, revenue model, or funding structure for this initiative?',
    hints: [
      // Most specific patterns first
      'commercial model',
      'business model',
      'revenue model',
      'funding model',
      'funding structure',
      'commercial structure',
      // Alternative phrasings
      'revenue',
      'monetization',
      'partnership',
      'public-private partnership',
      'ppp',
      'cost recovery',
      'licensing',
      'subscription model',
      'pricing model',
      'funding source',
      'financial model',
      'commercial approach',
      'partnership model',
    ],
    type: 'text',
    formSection: 'Commercial Model',
    required: false,
  },

  // Pilot Setup Section
  pilotDuration: {
    question: 'What is the planned duration of the pilot project in months?',
    hints: [
      // Most specific patterns first
      'pilot duration',
      'pilot period',
      'pilot timeline',
      'pilot length',
      'test period',
      'testing period',
      // Alternative phrasings
      'duration',
      'trial period',
      'test phase',
      'proof of concept duration',
      'poc duration',
      'pilot phase',
      'evaluation period',
      'trial length',
      'pilot months',
      'timeline',
      'schedule',
    ],
    type: 'number',
    formSection: 'Pilot Setup',
    required: false,
  },

  // Governance Section
  governanceStructure: {
    question: 'What is the governance structure for oversight and decision-making?',
    hints: [
      // Most specific patterns first
      'governance structure',
      'governance model',
      'governance framework',
      'project governance',
      'oversight structure',
      // Alternative phrasings
      'governance',
      'oversight',
      'decision making',
      'decision-making',
      'committee',
      'leadership',
      'steering committee',
      'decision authority',
      'approval process',
      'management structure',
      'reporting structure',
      'accountability',
      'roles and responsibilities',
    ],
    type: 'text',
    formSection: 'Governance',
    required: false,
  },

  iterationPlan: {
    question: 'What is the iteration or continuous improvement plan?',
    hints: [
      // Most specific patterns first
      'iteration plan',
      'continuous improvement',
      'improvement plan',
      'iterative approach',
      'phased approach',
      // Alternative phrasings
      'iteration',
      'improvement',
      'continuous',
      'agile',
      'sprints',
      'phases',
      'feedback loop',
      'milestones',
      'release plan',
      'development phases',
      'sprint plan',
      'incremental delivery',
      'roadmap',
    ],
    type: 'text',
    formSection: 'Governance',
    required: false,
  },

  // Operationalization Section
  deploymentPlan: {
    question: 'What is the deployment or implementation plan for this initiative?',
    hints: [
      // Most specific patterns first
      'deployment plan',
      'implementation plan',
      'rollout plan',
      'deployment strategy',
      'implementation strategy',
      // Alternative phrasings
      'deployment',
      'implementation',
      'rollout',
      'launch',
      'go-live',
      'deployment timeline',
      'implementation timeline',
      'launch plan',
      'go-live plan',
      'production deployment',
      'release strategy',
      'cutover plan',
    ],
    type: 'text',
    formSection: 'Operationalization',
    required: false,
  },

  trainingNeeds: {
    question: 'What are the training needs and requirements for staff and stakeholders?',
    hints: [
      // Most specific patterns first
      'training needs',
      'training requirements',
      'training plan',
      'staff training',
      'user training',
      // Alternative phrasings
      'training',
      'education',
      'onboarding',
      'learning',
      'skills',
      'skill development',
      'capacity building',
      'knowledge transfer',
      'certification',
      'training program',
      'learning plan',
      'enablement',
    ],
    type: 'text',
    formSection: 'Operationalization',
    required: false,
  },

  // Change Management Section
  changeManagement: {
    question: 'What is the change management or adoption strategy?',
    hints: [
      // Most specific patterns first
      'change management',
      'change management strategy',
      'change management plan',
      'adoption strategy',
      'adoption plan',
      // Alternative phrasings
      'adoption',
      'transition',
      'organizational change',
      'change strategy',
      'change plan',
      'organizational transformation',
      'culture change',
      'process change',
      'transition plan',
      'user adoption',
      'readiness',
      'resistance management',
    ],
    type: 'text',
    formSection: 'Change Management',
    required: false,
  },

  stakeholders: {
    question: 'What is the stakeholder engagement or communication plan?',
    hints: [
      // Most specific patterns first
      'stakeholder engagement',
      'stakeholder communication',
      'communication plan',
      'stakeholder management',
      'stakeholder plan',
      // Alternative phrasings
      'stakeholder',
      'stakeholders',
      'communication',
      'engagement',
      'users',
      'audience',
      'key stakeholders',
      'target audience',
      'affected parties',
      'user groups',
      'beneficiaries',
      'interested parties',
      'engagement strategy',
    ],
    type: 'text',
    formSection: 'Change Management',
    required: false,
  },
};

/**
 * Get the display label for a field
 */
export function getFieldLabel(fieldKey: FormFieldKey): string {
  const labels: Record<FormFieldKey, string> = {
    title: 'Initiative Title',
    description: 'Description',
    problemStatement: 'Problem Statement',
    solutionOptions: 'Solution Options',
    commercialModel: 'Commercial Model',
    governanceStructure: 'Governance Structure',
    iterationPlan: 'Iteration Plan',
    deploymentPlan: 'Deployment Plan',
    trainingNeeds: 'Training Needs',
    changeManagement: 'Change Management Strategy',
    stakeholders: 'Stakeholder Plan',
    budgetNeeded: 'Budget Required',
    totalBenefits: 'Projected Benefits',
    pilotDuration: 'Pilot Duration',
  };
  return labels[fieldKey];
}

/**
 * Get fields grouped by form section
 */
export function getFieldsBySection(): Record<string, FormFieldKey[]> {
  const sections: Record<string, FormFieldKey[]> = {};
  
  for (const [key, question] of Object.entries(FORM_FIELD_QUESTIONS)) {
    const section = question.formSection;
    if (!sections[section]) {
      sections[section] = [];
    }
    sections[section].push(key as FormFieldKey);
  }
  
  return sections;
}

/**
 * Get only required fields
 */
export function getRequiredFields(): FormFieldKey[] {
  return (Object.entries(FORM_FIELD_QUESTIONS) as [FormFieldKey, FieldQuestion][])
    .filter(([_, q]) => q.required)
    .map(([key]) => key);
}
