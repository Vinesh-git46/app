/**
 * Generate Technology Roadmap Blueprint Word Document
 * 
 * Creates a properly formatted Word document using HTML that Word can open correctly.
 * Uses binary encoding for proper file handling.
 */

import type { DocumentGenerationInput } from './power-automate-document-generator';

/**
 * Escape HTML special characters for safe document insertion
 */
function escapeHtml(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Format currency value
 */
function formatCurrency(value: number | undefined): string {
  if (!value) return 'Not specified';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Get score label from numeric score
 */
function getScoreLabel(score: number | undefined): string {
  if (!score) return 'Not rated';
  const labels = ['Very Low', 'Low', 'Medium', 'High', 'Very High'];
  return `${labels[score - 1] || 'Unknown'} (${score}/5)`;
}

function calculateLifecycleCost(value: number | undefined): string {
  if (!value) return 'Not specified';
  return formatCurrency(value * 1.25);
}

function getBenefitCostRatio(budgetNeeded: number | undefined, totalBenefits: number | undefined): string {
  if (!budgetNeeded || !totalBenefits) return 'Not specified';
  return `${(totalBenefits / budgetNeeded).toFixed(2)}x`;
}

function getPortfolioPhase(input: DocumentGenerationInput): string {
  if (input.deploymentPlan || input.trainingNeeds || input.changeManagement) return 'Implementation';
  if (input.pilotProject || input.pilotCorridor || input.pilotDuration) return 'Pilot';
  return 'Plan';
}

function getAverageEvaluationScore(input: DocumentGenerationInput): string {
  const scores = [input.feasibilityScore, input.viabilityScore, input.desirabilityScore].filter((score: number | undefined): score is number => typeof score === 'number' && score > 0);
  if (scores.length === 0) return 'Not rated';
  return `${(scores.reduce((sum: number, score: number) => sum + score, 0) / scores.length).toFixed(1)}/5`;
}

function getGovernanceReadiness(input: DocumentGenerationInput): string {
  const completedItems = [input.governanceStructure, input.iterationPlan, input.stakeholders, input.deploymentPlan].filter((value: string | undefined) => Boolean(value && value.trim().length > 0)).length;
  return `${completedItems}/4 readiness items complete`;
}

/**
 * Generate the complete Word document content as HTML
 */
export function generateBlueprintDocumentContent(input: DocumentGenerationInput): string {
  const submissionDate = input.submissionDate || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const roi = input.budgetNeeded && input.budgetNeeded > 0 && input.totalBenefits 
    ? (((input.totalBenefits - input.budgetNeeded) / input.budgetNeeded) * 100).toFixed(1) 
    : null;
  const netBenefit = input.totalBenefits && input.budgetNeeded ? input.totalBenefits - input.budgetNeeded : undefined;

  const htmlContent = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<!--[if gte mso 9]>
<xml>

<w:WordDocument>
<w:View>Print</w:View>
<w:Zoom>100</w:Zoom>
<w:DoNotOptimizeForBrowser/>
</w:WordDocument>
</xml>
<![endif]-->
<style>
body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; margin: 1in; }
h1 { color: #1E3A5F; font-size: 24pt; text-align: center; margin-bottom: 0.3em; }
h2 { color: #1E3A5F; font-size: 16pt; text-align: center; margin-bottom: 0.5em; }
h3 { color: #2D5F8B; font-size: 14pt; border-bottom: 2px solid #1E3A5F; padding-bottom: 4pt; margin-top: 18pt; }
.subtitle { text-align: center; color: #666; font-size: 10pt; margin-bottom: 8pt; }
.divider { text-align: center; color: #888; margin: 16pt 0; }
.field { margin-bottom: 10pt; }
.field-label { font-weight: bold; color: #333; }
.field-value { color: #444; }
.text-block { margin-bottom: 12pt; }
.text-block-label { font-weight: bold; color: #333; margin-bottom: 4pt; }
.text-block-content { color: #444; white-space: pre-wrap; }
.score-table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
.score-table th, .score-table td { border: 1px solid #888; padding: 8pt; text-align: left; }
.score-table th { background-color: #E8F0F7; font-weight: bold; }
.financial-table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
.financial-table th, .financial-table td { border: 1px solid #888; padding: 8pt; text-align: left; }
.financial-table th { background-color: #E8F0F7; font-weight: bold; }
.roi-value { color: #228B22; font-weight: bold; }
.list-item { margin-bottom: 4pt; }
.footer { text-align: center; color: #666; font-size: 9pt; margin-top: 36pt; border-top: 1px solid #ccc; padding-top: 12pt; }
.kpi-table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
.kpi-table th, .kpi-table td { border: 1px solid #888; padding: 8pt; text-align: left; }
.kpi-table th { background-color: #E8F0F7; font-weight: bold; }
.kpi-value { color: #1E3A5F; font-weight: bold; }
.cyber-section { margin-top: 12pt; }
.cyber-label { color: #CC0000; font-weight: bold; }
</style>
</head>
<body>

<h1>Technology Roadmap Blueprint</h1>
<h2>${escapeHtml(input.title)}</h2>
<p class="subtitle">Submitted: ${escapeHtml(submissionDate)}${input.submissionId ? ` | ID: ${escapeHtml(input.submissionId.slice(0, 8))}` : ''}</p>
<p class="divider">━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</p>

<h3>1. Overview</h3>
<div class="field"><span class="field-label">Title:</span> <span class="field-value">${escapeHtml(input.title)}</span></div>
${input.description ? `<div class="text-block"><div class="text-block-label">Description:</div><div class="text-block-content">${escapeHtml(input.description)}</div></div>` : ''}

<h3>2. Problem Statement</h3>
${input.problemStatement ? `<div class="text-block"><div class="text-block-label">Problem:</div><div class="text-block-content">${escapeHtml(input.problemStatement)}</div></div>` : ''}
${input.solutionOptions ? `<div class="text-block"><div class="text-block-label">Solution Options Considered:</div><div class="text-block-content">${escapeHtml(input.solutionOptions)}</div></div>` : ''}

<h3>3. Strategic Goals</h3>
${input.strategicGoals && input.strategicGoals.length > 0 ? `<div class="text-block"><div class="text-block-label">Strategic Goals:</div>${input.strategicGoals.map((g: string) => `<div class="list-item">• ${escapeHtml(g)}</div>`).join('')}</div>` : ''}
${input.transportationPrograms && input.transportationPrograms.length > 0 ? `<div class="text-block"><div class="text-block-label">Transportation Programs:</div>${input.transportationPrograms.map((p: string) => `<div class="list-item">• ${escapeHtml(p)}</div>`).join('')}</div>` : ''}

<h3>4. Pilot Plan</h3>
${input.pilotProject ? `<div class="field"><span class="field-label">Pilot Project:</span> <span class="field-value">${escapeHtml(input.pilotProject)}</span></div>` : ''}
${input.pilotCorridor ? `<div class="field"><span class="field-label">Pilot Corridor:</span> <span class="field-value">${escapeHtml(input.pilotCorridor)}</span></div>` : ''}
${input.pilotDuration ? `<div class="field"><span class="field-label">Duration:</span> <span class="field-value">${input.pilotDuration} months</span></div>` : ''}

<p><strong>Evaluation Scores:</strong></p>
<table class="score-table">
<tr><th>Criteria</th><th>Score</th></tr>
<tr><td>Feasibility</td><td>${getScoreLabel(input.feasibilityScore)}</td></tr>
<tr><td>Viability</td><td>${getScoreLabel(input.viabilityScore)}</td></tr>
<tr><td>Desirability</td><td>${getScoreLabel(input.desirabilityScore)}</td></tr>
</table>

<h3>5. Financial KPI Summary</h3>
<table class="kpi-table">
<tr><th>KPI</th><th>Value</th><th>Context</th></tr>
<tr><td>Budget Needed</td><td class="kpi-value">${formatCurrency(input.budgetNeeded)}</td><td>Requested funding for this submission</td></tr>
<tr><td>Projected Benefits</td><td class="kpi-value">${formatCurrency(input.totalBenefits)}</td><td>Estimated value tied to this submission</td></tr>
<tr><td>Net Benefit</td><td class="kpi-value">${netBenefit === undefined ? 'Not specified' : formatCurrency(netBenefit)}</td><td>Projected benefits minus requested budget</td></tr>
<tr><td>ROI</td><td class="kpi-value">${roi ? `${roi}%` : 'Not specified'}</td><td>Return based on this submission’s budget and benefits</td></tr>
<tr><td>Benefit-Cost Ratio</td><td class="kpi-value">${getBenefitCostRatio(input.budgetNeeded, input.totalBenefits)}</td><td>Projected benefits per budget dollar</td></tr>
<tr><td>Estimated Lifecycle Cost</td><td class="kpi-value">${calculateLifecycleCost(input.budgetNeeded)}</td><td>Budget plus ownership planning factor</td></tr>
</table>

<h3>6. Portfolio & Governance KPIs</h3>
<table class="kpi-table">
<tr><th>KPI</th><th>Value</th><th>Context</th></tr>
<tr><td>Portfolio Phase</td><td class="kpi-value">${escapeHtml(getPortfolioPhase(input))}</td><td>Phase inferred from the submitted plan details</td></tr>
<tr><td>Average Evaluation Score</td><td class="kpi-value">${escapeHtml(getAverageEvaluationScore(input))}</td><td>Average feasibility, viability, and desirability score</td></tr>
<tr><td>Governance Readiness</td><td class="kpi-value">${escapeHtml(getGovernanceReadiness(input))}</td><td>Governance, iteration, stakeholder, and deployment completeness</td></tr>
<tr><td>Risk Items</td><td class="kpi-value">${input.risks?.length || 0}</td><td>Risks captured for this submission</td></tr>
<tr><td>Cybersecurity Coverage</td><td class="kpi-value">${input.cybersecurityReadinessSummary ? 'Documented' : 'Not documented'}</td><td>Cybersecurity information included in this report</td></tr>
</table>
${input.costTypes && input.costTypes.length > 0 ? `<p><em>Cost Types: ${escapeHtml(input.costTypes.join(', '))}</em></p>` : ''}

${input.commercialModel ? `<div class="field"><span class="field-label">Commercial Model:</span> <span class="field-value">${escapeHtml(input.commercialModel)}</span></div>` : ''}
${input.deploymentPlan ? `<div class="text-block"><div class="text-block-label">Deployment Plan:</div><div class="text-block-content">${escapeHtml(input.deploymentPlan)}</div></div>` : ''}
${input.trainingNeeds ? `<div class="text-block"><div class="text-block-label">Training Needs:</div><div class="text-block-content">${escapeHtml(input.trainingNeeds)}</div></div>` : ''}
${input.changeManagement ? `<div class="text-block"><div class="text-block-label">Change Management:</div><div class="text-block-content">${escapeHtml(input.changeManagement)}</div></div>` : ''}
${input.stakeholders ? `<div class="text-block"><div class="text-block-label">Stakeholders:</div><div class="text-block-content">${escapeHtml(input.stakeholders)}</div></div>` : ''}

<h3>7. Risks & Governance</h3>
${input.risks && input.risks.length > 0 ? `<div class="text-block"><div class="text-block-label">Identified Risks:</div>${input.risks.map((r: string) => `<div class="list-item">• ${escapeHtml(r)}</div>`).join('')}</div>` : ''}
${input.governanceStructure ? `<div class="text-block"><div class="text-block-label">Governance Structure:</div><div class="text-block-content">${escapeHtml(input.governanceStructure)}</div></div>` : ''}
${input.iterationPlan ? `<div class="text-block"><div class="text-block-label">Iteration Plan:</div><div class="text-block-content">${escapeHtml(input.iterationPlan)}</div></div>` : ''}

${input.cybersecurityReadinessSummary ? `
<div class="cyber-section">
<p class="cyber-label">Cybersecurity</p>
<div class="text-block"><div class="text-block-label">Readiness Summary:</div><div class="text-block-content">${escapeHtml(input.cybersecurityReadinessSummary)}</div></div>
</div>
` : ''}

<p class="divider">━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</p>

<div class="footer">
<p>Submitted by: ${escapeHtml(input.userName)} | ${escapeHtml(input.userEmail)}</p>
<p>This document is a confirmation of your technology submission.</p>
</div>
</body>
</html>`;

  return htmlContent;
}

/**
 * Generate a dynamic filename for the blueprint document
 */
export function generateBlueprintFileName(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `Blueprint_${timestamp}.doc`;
}

/**
 * Generate and auto-download the Blueprint Word document
 * 
 * @param input - Document generation input data
 * @returns Object with success status and filename
 */
export function generateAndDownloadBlueprint(input: DocumentGenerationInput): { success: boolean; fileName: string; error?: string } {
  try {
    console.log('📄 Generating Blueprint document...');
    
    // Generate HTML document content
    const htmlContent = generateBlueprintDocumentContent(input);
    
    // Convert string to binary data for proper Word document handling
    const byteNumbers = new Array(htmlContent.length);
    for (let i = 0; i < htmlContent.length; i++) {
      byteNumbers[i] = htmlContent.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    
    // Create blob with Word-compatible HTML MIME type
    // Using .doc extension with HTML content that Word can open
    const blob = new Blob([byteArray], { 
      type: 'application/msword' 
    });
    
    // Generate filename with timestamp
    const fileName = generateBlueprintFileName();
    
    // Create download URL
    const url = window.URL.createObjectURL(blob);
    
    // Create and trigger download link
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up URL
    window.URL.revokeObjectURL(url);
    
    console.log('✅ Blueprint document downloaded:', fileName);
    
    return {
      success: true,
      fileName,
    };
  } catch (error) {
    console.error('❌ Blueprint document generation failed:', error);
    return {
      success: false,
      fileName: '',
      error: error instanceof Error ? error.message : 'Failed to generate document',
    };
  }
}
