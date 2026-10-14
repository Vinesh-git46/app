/**
 * Power Automate Document Generation Service
 * 
 * Integrates with Power Automate flows for:
 * - Word document generation from templates
 * - PDF conversion (optional)
 * - Email delivery with attachments
 * 
 * SETUP INSTRUCTIONS:
 * 
 * PART 1 — CREATE WORD TEMPLATE:
 * 1. Create a Word document template (.docx)
 * 2. Add placeholders using content controls:
 *    - Title → <<title>>
 *    - Description → <<description>>
 *    - Problem Statement → <<problemStatement>>
 *    - Strategic Goals → <<goals>>
 *    - Risks → <<risks>>
 *    - Cost → <<cost>>
 *    - Implementation Plan → <<implementationPlan>>
 *    - Submitted By → <<userName>>
 *    - Date → <<submissionDate>>
 * 3. Upload template to SharePoint or OneDrive
 * 
 * PART 2 — CREATE POWER AUTOMATE FLOW:
 * Trigger: Power Apps (V2) or HTTP Request
 * 
 * Steps:
 * 1. Receive submission data from Power Apps
 * 2. Populate Word Template:
 *    Action: "Populate a Microsoft Word template"
 *    Map: <<title>> → title, <<description>> → description, etc.
 * 3. Create file:
 *    - Save generated document in SharePoint
 *    - File name: "TechnologySubmission_{title}.docx"
 * 4. Send Email:
 *    Action: Outlook Send Email (V2)
 *    To: user email
 *    Subject: "Your Technology Submission Document"
 *    Body: "Attached is your submission summary document."
 *    Attachment: Generated Word file
 * 
 * PART 3 — CONNECT FROM POWER APPS:
 * Set VITE_POWER_AUTOMATE_DOC_GEN_URL environment variable
 * to point to your flow's HTTP trigger URL
 */

// =============================================================================
// TYPES
// =============================================================================

export interface DocumentGenerationInput {
  // Core submission fields
  title: string;
  description: string;
  problemStatement: string;
  solutionOptions?: string;
  
  // Strategic alignment
  strategicGoals?: string[];
  transportationPrograms?: string[];
  
  // Cost & benefits
  budgetNeeded?: number;
  totalBenefits?: number;
  costTypes?: string[];
  commercialModel?: string;
  
  // Risks
  risks?: string[];
  
  // Pilot info
  pilotProject?: string;
  pilotCorridor?: string;
  pilotDuration?: number;
  feasibilityScore?: number;
  viabilityScore?: number;
  desirabilityScore?: number;
  
  // Governance & cybersecurity
  governanceStructure?: string;
  iterationPlan?: string;
  cybersecurityReadinessSummary?: string;
  messageTrustAuthentication?: string;
  cyberIncidentAuthority?: string;
  systemFallbackBehavior?: string;
  
  // Implementation
  deploymentPlan?: string;
  trainingNeeds?: string;
  changeManagement?: string;
  stakeholders?: string;
  
  // User info (for email delivery)
  userName: string;
  userEmail: string;
  
  // Metadata
  submissionId?: string;
  submissionDate?: string;
}

export interface DocumentGenerationOptions {
  /** Convert to PDF before sending (requires Power Automate PDF conversion) */
  convertToPdf?: boolean;
  /** Include company logo in document */
  includeLogo?: boolean;
  /** Store document link in Dataverse */
  saveToDataverse?: boolean;
  /** Custom email subject */
  emailSubject?: string;
  /** Custom email body */
  emailBody?: string;
  /** Additional recipients (CC) */
  ccRecipients?: string[];
  /** Request timeout in ms */
  timeout?: number;
}

export interface DocumentGenerationResult {
  success: boolean;
  documentUrl?: string;
  documentName?: string;
  emailSent?: boolean;
  emailSentTo?: string;
  error?: string;
  processingTimeMs: number;
}

const DEFAULT_OPTIONS: Required<DocumentGenerationOptions> = {
  convertToPdf: false,
  includeLogo: true,
  saveToDataverse: false,
  emailSubject: 'Your Technology Submission Document',
  emailBody: 'Thank you for your technology submission. Attached is your submission summary document for your records.',
  ccRecipients: [],
  timeout: 120000, // 2 minutes for document generation
};

// =============================================================================
// DOCUMENT GENERATION FLOW
// =============================================================================

/**
 * Generate a Word document from submission data and email it to the user
 * 
 * This calls a Power Automate flow that:
 * 1. Receives submission data
 * 2. Populates a Word template with the data
 * 3. Saves the document to SharePoint
 * 4. Emails the document to the user
 * 
 * @param input - Submission data to include in the document
 * @param options - Generation and delivery options
 * @returns Result with document URL and email status
 */
export async function generateAndEmailDocument(
  input: DocumentGenerationInput,
  options: DocumentGenerationOptions = {}
): Promise<DocumentGenerationResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const startTime = performance.now();

  // Get flow URL from environment
  const flowUrl = import.meta.env.VITE_POWER_AUTOMATE_DOC_GEN_URL || null;
  
  if (!flowUrl) {
    console.warn('Power Automate document generation URL not configured.');
    console.info('To enable document generation, set VITE_POWER_AUTOMATE_DOC_GEN_URL environment variable.');
    
    return {
      success: false,
      error: 'Document generation service not configured. Please contact your administrator.',
      processingTimeMs: performance.now() - startTime,
    };
  }

  try {
    // Prepare the payload for Power Automate
    const payload = buildFlowPayload(input, opts);
    
    // Call the Power Automate flow
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), opts.timeout);
    
    try {
      const response = await fetch(flowUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Flow returned ${response.status}: ${errorText}`);
      }
      
      const result = await response.json() as {
        documentUrl?: string;
        documentName?: string;
        emailSent?: boolean;
        error?: string;
      };
      
      if (result.error) {
        throw new Error(result.error);
      }
      
      return {
        success: true,
        documentUrl: result.documentUrl,
        documentName: result.documentName || `TechnologySubmission_${sanitizeFileName(input.title)}.docx`,
        emailSent: result.emailSent ?? true,
        emailSentTo: input.userEmail,
        processingTimeMs: performance.now() - startTime,
      };
      
    } catch (fetchError) {
      clearTimeout(timeoutId);
      
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        throw new Error('Document generation timed out. Please try again.');
      }
      throw fetchError;
    }
    
  } catch (error) {
    console.error('Document generation error:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate document',
      processingTimeMs: performance.now() - startTime,
    };
  }
}

/**
 * Build the payload for the Power Automate flow
 */
function buildFlowPayload(
  input: DocumentGenerationInput,
  options: Required<DocumentGenerationOptions>
): Record<string, unknown> {
  const submissionDate = input.submissionDate || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return {
    // Template field mappings (these match the <<placeholder>> names in Word template)
    templateData: {
      title: input.title,
      description: input.description,
      problemStatement: input.problemStatement,
      solutionOptions: input.solutionOptions || 'Not specified',
      goals: input.strategicGoals?.join(', ') || 'Not specified',
      programs: input.transportationPrograms?.join(', ') || 'Not specified',
      budgetNeeded: input.budgetNeeded ? `$${input.budgetNeeded.toLocaleString()}` : 'Not specified',
      totalBenefits: input.totalBenefits ? `$${input.totalBenefits.toLocaleString()}` : 'Not specified',
      costTypes: input.costTypes?.join(', ') || 'Not specified',
      commercialModel: input.commercialModel || 'Not specified',
      risks: input.risks?.join(', ') || 'No risks identified',
      pilotProject: input.pilotProject || 'Not specified',
      pilotCorridor: input.pilotCorridor || 'Not specified',
      pilotDuration: input.pilotDuration ? `${input.pilotDuration} months` : 'Not specified',
      feasibilityScore: input.feasibilityScore ? `${input.feasibilityScore}/5` : 'Not rated',
      viabilityScore: input.viabilityScore ? `${input.viabilityScore}/5` : 'Not rated',
      desirabilityScore: input.desirabilityScore ? `${input.desirabilityScore}/5` : 'Not rated',
      governanceStructure: input.governanceStructure || 'Not specified',
      iterationPlan: input.iterationPlan || 'Not specified',
      cybersecurityReadinessSummary: input.cybersecurityReadinessSummary || 'Not specified',
      messageTrustAuthentication: input.messageTrustAuthentication || 'Not specified',
      cyberIncidentAuthority: input.cyberIncidentAuthority || 'Not specified',
      systemFallbackBehavior: input.systemFallbackBehavior || 'Not specified',
      deploymentPlan: input.deploymentPlan || 'Not specified',
      trainingNeeds: input.trainingNeeds || 'Not specified',
      changeManagement: input.changeManagement || 'Not specified',
      stakeholders: input.stakeholders || 'Not specified',
      userName: input.userName,
      submissionDate: submissionDate,
      submissionId: input.submissionId || 'Pending',
    },
    
    // Email configuration
    emailConfig: {
      to: input.userEmail,
      cc: options.ccRecipients,
      subject: options.emailSubject,
      body: options.emailBody,
    },
    
    // Document options
    documentOptions: {
      convertToPdf: options.convertToPdf,
      includeLogo: options.includeLogo,
      fileName: `TechnologySubmission_${sanitizeFileName(input.title)}`,
    },
    
    // Dataverse options
    dataverseOptions: {
      saveLink: options.saveToDataverse,
      submissionId: input.submissionId,
    },
  };
}

/**
 * Sanitize filename for use in document names
 */
function sanitizeFileName(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 50);
}

/**
 * Check if document generation service is available
 */
export async function isDocumentGenerationAvailable(): Promise<boolean> {
  const flowUrl = import.meta.env.VITE_POWER_AUTOMATE_DOC_GEN_URL || null;
  
  if (!flowUrl) {
    return false;
  }
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    try {
      const response = await fetch(flowUrl, {
        method: 'OPTIONS',
        signal: controller.signal,
      });
      // 405 means endpoint exists but doesn't support OPTIONS
      return response.ok || response.status === 405;
    } finally {
      clearTimeout(timeoutId);
    }
  } catch {
    return false;
  }
}

// =============================================================================
// CONVENIENCE FUNCTIONS
// =============================================================================

/**
 * Generate document only (without email) - stores in SharePoint
 */
export async function generateDocumentOnly(
  input: Omit<DocumentGenerationInput, 'userEmail'> & { userEmail?: string },
  options?: Omit<DocumentGenerationOptions, 'emailSubject' | 'emailBody' | 'ccRecipients'>
): Promise<DocumentGenerationResult> {
  // If no email, we just generate and store
  const fullInput: DocumentGenerationInput = {
    ...input,
    userEmail: input.userEmail || 'no-reply@example.com',
  };
  
  // The flow should check if email is needed based on the email address
  return generateAndEmailDocument(fullInput, {
    ...options,
    // Signal to flow to skip email if no-reply address
    emailBody: input.userEmail ? DEFAULT_OPTIONS.emailBody : '__SKIP_EMAIL__',
  });
}
