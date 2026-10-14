import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  CheckCircle,
  Download,
  ArrowLeft,
  FileText,
  Target,
  DollarSign,
  AlertTriangle,
  Beaker,
  Shield,
  Rocket,
  Users,
  Calendar,
} from 'lucide-react';
import { format } from 'date-fns';
import { useUser } from '@/hooks/use-user';

interface ConfirmationData {
  submissionId: string;
  submissionDate: string;
  title: string;
  description: string;
  problemStatement: string;
  solutionOptions: string;
  strategicGoal?: string;
  transportationPrograms: string[];
  budgetNeeded: number;
  totalBenefits: number;
  costTypes: string[];
  commercialModel?: string;
  pppRevenue?: string;
  risks: string[];
  pilotProject?: string;
  pilotCorridor?: string;
  pilotDuration: number;
  feasibilityScore: number;
  viabilityScore: number;
  desirabilityScore: number;
  governanceStructure?: string;
  iterationPlan?: string;
  cybersecurityReadinessSummary?: string;
  messageTrustAuthentication?: string;
  cyberIncidentAuthority?: string;
  systemFallbackBehavior?: string;
  deploymentPlan?: string;
  trainingNeeds?: string;
  changeManagement?: string;
  stakeholders?: string;
}

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
};

const escapeHtml = (text: string | undefined | null): string => {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const getScoreLabel = (score: number): string => {
  const labels = ['Very Low', 'Low', 'Medium', 'High', 'Very High'];
  return labels[score - 1] || 'Unknown';
};

const calculateRoi = (budgetNeeded: number, totalBenefits: number): number | null => {
  if (budgetNeeded <= 0 || totalBenefits <= 0) return null;
  return ((totalBenefits - budgetNeeded) / budgetNeeded) * 100;
};

const calculateLifecycleCost = (budgetNeeded: number): number => budgetNeeded * 1.25;

const getBenefitCostRatio = (budgetNeeded: number, totalBenefits: number): string => {
  if (budgetNeeded <= 0 || totalBenefits <= 0) return 'Not available';
  return `${(totalBenefits / budgetNeeded).toFixed(2)}x`;
};

const getGovernanceReadiness = (data: ConfirmationData): string => {
  const completedItems = [data.governanceStructure, data.iterationPlan, data.stakeholders, data.deploymentPlan].filter((value: string | undefined) => Boolean(value && value.trim().length > 0)).length;
  return `${completedItems}/4 readiness items complete`;
};

const getPortfolioPhase = (data: ConfirmationData): string => {
  if (data.deploymentPlan || data.trainingNeeds || data.changeManagement) return 'Implementation';
  if (data.pilotProject || data.pilotCorridor || data.pilotDuration > 0) return 'Pilot';
  return 'Plan';
};

const getAverageEvaluationScore = (data: ConfirmationData): string => {
  const scores = [data.feasibilityScore, data.viabilityScore, data.desirabilityScore].filter((score: number) => score > 0);
  if (scores.length === 0) return 'Not rated';
  return `${(scores.reduce((sum: number, score: number) => sum + score, 0) / scores.length).toFixed(1)}/5`;
};

const getCommercialModelLabel = (value?: string): string => {
  const labels: Record<string, string> = {
    'CommercialmodelKey1': 'Public Funding',
    'CommercialmodelKey2': 'Private Investment',
    'CommercialmodelKey3': 'Public-Private Partnership',
    'CommercialmodelKey4': 'Grant Funded',
    'CommercialmodelKey5': 'Hybrid Model',
  };
  return labels[value || ''] || value || 'Not specified';
};

const getTrustAuthLabel = (value?: string): string => {
  const labels: Record<string, string> = {
    'MessagetrustauthenticationKey1': 'Certificate-based',
    'MessagetrustauthenticationKey2': 'Token-based',
    'MessagetrustauthenticationKey3': 'Not Applicable',
  };
  return labels[value || ''] || value || 'Not specified';
};

const getCyberIncidentLabel = (value?: string): string => {
  const labels: Record<string, string> = {
    'CyberincidentauthorityresponseKey1': 'CISA',
    'CyberincidentauthorityresponseKey2': 'State DOT',
    'CyberincidentauthorityresponseKey3': 'Internal Security Team',
  };
  return labels[value || ''] || value || 'Not specified';
};

const getFallbackLabel = (value?: string): string => {
  const labels: Record<string, string> = {
    'SystemfallbackbehaviorKey1': 'Graceful Degradation',
    'SystemfallbackbehaviorKey2': 'Fail-Safe Mode',
    'SystemfallbackbehaviorKey3': 'Manual Override',
  };
  return labels[value || ''] || value || 'Not specified';
};

const Section = ({
  icon: Icon,
  title,
  children,
  className = '',
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={`space-y-3 ${className}`}>
    <div className="flex items-center gap-2 text-primary">
      <Icon className="h-5 w-5" />
      <h3 className="text-lg font-semibold">{title}</h3>
    </div>
    <div className="pl-7">{children}</div>
  </div>
);

const Field = ({ label, value }: { label: string; value?: string | number | null }) => {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm whitespace-pre-wrap">{value}</dd>
    </div>
  );
};

const ScoreDisplay = ({ label, score }: { label: string; score: number }) => (
  <div className="flex items-center justify-between py-1">
    <span className="text-sm text-muted-foreground">{label}</span>
    <div className="flex items-center gap-2">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i: number) => (
          <div
            key={i}
            className={`h-2 w-4 rounded-sm ${
              i <= score ? 'bg-primary' : 'bg-muted'
            }`}
          />
        ))}
      </div>
      <span className="text-sm font-medium w-20 text-right">{getScoreLabel(score)}</span>
    </div>
  </div>
);

export default function SubmissionConfirmationPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ConfirmationData | null>(null);
  const { data: user } = useUser();

  useEffect(() => {
    const stored = sessionStorage.getItem('submissionConfirmation');
    if (stored) {
      try {
        setData(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse confirmation data:', e);
        navigate('/my-submissions');
      }
    } else {
      navigate('/my-submissions');
    }

  }, [navigate]);

  const handleDownload = () => {
    if (!data) return;

    const roi = calculateRoi(data.budgetNeeded, data.totalBenefits);
    const lifecycleCost = calculateLifecycleCost(data.budgetNeeded);
    const netBenefit = data.totalBenefits - data.budgetNeeded;
    const governanceReadiness = getGovernanceReadiness(data);
    const portfolioPhase = getPortfolioPhase(data);
    const averageEvaluationScore = getAverageEvaluationScore(data);

    // Generate HTML content that Word can open properly
    const htmlContent = `
<!DOCTYPE html>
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
h1 { color: #1E3A5F; font-size: 24pt; text-align: center; margin-bottom: 0.5em; }
h2 { color: #2D5F8B; font-size: 14pt; border-bottom: 2px solid #1E3A5F; padding-bottom: 4pt; margin-top: 18pt; }
.subtitle { text-align: center; color: #666; font-size: 10pt; margin-bottom: 24pt; }
.field { margin-bottom: 12pt; }
.field-label { font-weight: bold; color: #333; }
.field-value { color: #444; }
.score-table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
.score-table th, .score-table td { border: 1px solid #888; padding: 8pt; text-align: left; }
.score-table th { background-color: #E8F0F7; font-weight: bold; }
.financial-box { background-color: #F5F5F5; padding: 12pt; margin: 8pt 0; }
.badge { display: inline-block; background: #E0E0E0; padding: 3pt 8pt; margin: 2pt; border-radius: 3pt; font-size: 9pt; }
.risk-badge { background: #FFE0E0; color: #CC0000; }
.kpi-table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
.kpi-table th, .kpi-table td { border: 1px solid #888; padding: 8pt; text-align: left; }
.kpi-table th { background-color: #E8F0F7; font-weight: bold; }
.kpi-value { color: #1E3A5F; font-weight: bold; }
.footer { text-align: center; color: #666; font-size: 9pt; margin-top: 36pt; border-top: 1px solid #ccc; padding-top: 12pt; }

</style>
<body>
<h1>Technology Submission Confirmation</h1>
<p class="subtitle">Submission ID: ${data.submissionId} | Date: ${format(new Date(data.submissionDate), 'MMMM d, yyyy')}</p>

<h2>Overview</h2>
<div class="field"><span class="field-label">Title:</span> <span class="field-value">${escapeHtml(data.title)}</span></div>
<div class="field"><span class="field-label">Description:</span> <span class="field-value">${escapeHtml(data.description) || 'Not provided'}</span></div>

<h2>Plan Phase</h2>
<div class="field"><span class="field-label">Problem Statement:</span> <span class="field-value">${escapeHtml(data.problemStatement) || 'Not provided'}</span></div>
<div class="field"><span class="field-label">Solution Options:</span> <span class="field-value">${escapeHtml(data.solutionOptions) || 'Not provided'}</span></div>
${data.strategicGoal ? `<div class="field"><span class="field-label">Strategic Goal:</span> <span class="field-value">${escapeHtml(data.strategicGoal)}</span></div>` : ''}
${data.transportationPrograms.length > 0 ? `<div class="field"><span class="field-label">Transportation Programs:</span> <span class="field-value">${data.transportationPrograms.map((p: string) => `<span class="badge">${escapeHtml(p)}</span>`).join(' ')}</span></div>` : ''}

<h2>Financial KPI Summary</h2>
<table class="kpi-table">
<tr><th>KPI</th><th>Value</th><th>Context</th></tr>
<tr><td>Budget Needed</td><td class="kpi-value">${formatCurrency(data.budgetNeeded)}</td><td>Requested funding for this submission</td></tr>
<tr><td>Projected Benefits</td><td class="kpi-value">${formatCurrency(data.totalBenefits)}</td><td>Estimated value tied to this submission</td></tr>
<tr><td>Net Benefit</td><td class="kpi-value">${formatCurrency(netBenefit)}</td><td>Projected benefits minus requested budget</td></tr>
<tr><td>ROI</td><td class="kpi-value">${roi === null ? 'Not available' : `${roi.toFixed(1)}%`}</td><td>Return based on this submission’s budget and benefits</td></tr>
<tr><td>Benefit-Cost Ratio</td><td class="kpi-value">${getBenefitCostRatio(data.budgetNeeded, data.totalBenefits)}</td><td>Projected benefits per budget dollar</td></tr>
<tr><td>Estimated Lifecycle Cost</td><td class="kpi-value">${formatCurrency(lifecycleCost)}</td><td>Budget plus ownership planning factor</td></tr>
</table>
<div class="field"><span class="field-label">Commercial Model:</span> <span class="field-value">${escapeHtml(getCommercialModelLabel(data.commercialModel))}</span></div>
${data.costTypes.length > 0 ? `<div class="field"><span class="field-label">Cost Types:</span> <span class="field-value">${data.costTypes.map((c: string) => `<span class="badge">${escapeHtml(c)}</span>`).join(' ')}</span></div>` : ''}
${data.risks.length > 0 ? `<div class="field"><span class="field-label">Identified Risks:</span> <span class="field-value">${data.risks.map((r: string) => `<span class="badge risk-badge">${escapeHtml(r)}</span>`).join(' ')}</span></div>` : ''}

<h2>Portfolio & Governance KPIs</h2>
<table class="kpi-table">
<tr><th>KPI</th><th>Value</th><th>Context</th></tr>
<tr><td>Portfolio Phase</td><td class="kpi-value">${escapeHtml(portfolioPhase)}</td><td>Phase inferred from the submitted plan details</td></tr>
<tr><td>Average Evaluation Score</td><td class="kpi-value">${escapeHtml(averageEvaluationScore)}</td><td>Average feasibility, viability, and desirability score</td></tr>
<tr><td>Governance Readiness</td><td class="kpi-value">${escapeHtml(governanceReadiness)}</td><td>Governance, iteration, stakeholder, and deployment completeness</td></tr>
<tr><td>Risk Items</td><td class="kpi-value">${data.risks.length}</td><td>Risks captured for this submission</td></tr>
<tr><td>Cybersecurity Coverage</td><td class="kpi-value">${data.cybersecurityReadinessSummary || data.messageTrustAuthentication ? 'Documented' : 'Not documented'}</td><td>Cybersecurity information included in this report</td></tr>
</table>

<h2>Pilot Phase</h2>
${data.pilotProject ? `<div class="field"><span class="field-label">Pilot Project:</span> <span class="field-value">${escapeHtml(data.pilotProject)}</span></div>` : ''}
${data.pilotCorridor ? `<div class="field"><span class="field-label">Pilot Corridor:</span> <span class="field-value">${escapeHtml(data.pilotCorridor)}</span></div>` : ''}
<div class="field"><span class="field-label">Pilot Duration:</span> <span class="field-value">${data.pilotDuration} months</span></div>

<table class="score-table">
<tr><th>Evaluation Criteria</th><th>Score</th></tr>
<tr><td>Feasibility</td><td>${getScoreLabel(data.feasibilityScore)} (${data.feasibilityScore}/5)</td></tr>
<tr><td>Viability</td><td>${getScoreLabel(data.viabilityScore)} (${data.viabilityScore}/5)</td></tr>
<tr><td>Desirability</td><td>${getScoreLabel(data.desirabilityScore)} (${data.desirabilityScore}/5)</td></tr>
</table>

${data.governanceStructure ? `<div class="field"><span class="field-label">Governance Structure:</span> <span class="field-value">${escapeHtml(data.governanceStructure)}</span></div>` : ''}
${data.iterationPlan ? `<div class="field"><span class="field-label">Iteration Plan:</span> <span class="field-value">${escapeHtml(data.iterationPlan)}</span></div>` : ''}

${(data.cybersecurityReadinessSummary || data.messageTrustAuthentication) ? `
<h2>Cybersecurity</h2>
${data.cybersecurityReadinessSummary ? `<div class="field"><span class="field-label">Readiness Summary:</span> <span class="field-value">${escapeHtml(data.cybersecurityReadinessSummary)}</span></div>` : ''}
<div class="field"><span class="field-label">Message Trust and Authentication:</span> <span class="field-value">${escapeHtml(getTrustAuthLabel(data.messageTrustAuthentication))}</span></div>
<div class="field"><span class="field-label">Cyber Incident Authority:</span> <span class="field-value">${escapeHtml(getCyberIncidentLabel(data.cyberIncidentAuthority))}</span></div>
<div class="field"><span class="field-label">System Fallback Behavior:</span> <span class="field-value">${escapeHtml(getFallbackLabel(data.systemFallbackBehavior))}</span></div>
` : ''}

<h2>Implementation Phase</h2>
${data.deploymentPlan ? `<div class="field"><span class="field-label">Deployment Plan:</span> <span class="field-value">${escapeHtml(data.deploymentPlan)}</span></div>` : ''}
${data.trainingNeeds ? `<div class="field"><span class="field-label">Training Needs:</span> <span class="field-value">${escapeHtml(data.trainingNeeds)}</span></div>` : ''}
${data.changeManagement ? `<div class="field"><span class="field-label">Change Management:</span> <span class="field-value">${escapeHtml(data.changeManagement)}</span></div>` : ''}
${data.stakeholders ? `<div class="field"><span class="field-label">Stakeholders:</span> <span class="field-value">${escapeHtml(data.stakeholders)}</span></div>` : ''}

<div class="footer">
<p>This document is a confirmation of your submission. Keep a copy for your records.</p>
<p>For questions, contact the Technology Innovation team.</p>
</div>
</body>
</html>`;

    // Convert HTML string to binary data for proper Word document
    const byteNumbers = new Array(htmlContent.length);
    for (let i = 0; i < htmlContent.length; i++) {
      byteNumbers[i] = htmlContent.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);

    // Create blob with proper Word MIME type
    const blob = new Blob([byteArray], { 
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `submission-${data.submissionId.slice(0, 8)}-${format(new Date(), 'yyyy-MM-dd')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('Document downloaded successfully!');
  };

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <div className="animate-pulse text-muted-foreground">Loading confirmation...</div>
        </div>
      </div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const },
    },
  } as const;

  return (
    <div className="bg-background">
      {/* Success Header - Hidden in Print */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" as const }}
        className="bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-900 py-8 print:hidden"
      >
        <div className="container max-w-4xl mx-auto px-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-emerald-900 dark:text-emerald-100">
                Submission Successful!
              </h1>
              <p className="text-emerald-700 dark:text-emerald-300">
                Your technology submission has been recorded.
                {user?.userPrincipalName && ` A confirmation email has been sent to ${user.userPrincipalName}.`}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Action Buttons - Hidden in Print */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b print:hidden">
        <div className="container max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate('/my-submissions')}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to My Submissions
            </Button>
            <div className="flex items-center gap-2">
              <Button onClick={handleDownload} className="gap-2">
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Document Content */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="container max-w-4xl mx-auto px-4 py-8 print:py-0 print:px-0"
      >
        {/* Print Header - Only visible in print */}
        <div className="hidden print:block mb-8">
          <div className="text-center border-b-2 border-primary pb-4 mb-4">
            <h1 className="text-2xl font-bold">Technology Submission Confirmation</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Submitted on {format(new Date(data.submissionDate), 'MMMM d, yyyy \' at \' h:mm a')}
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <motion.div variants={itemVariants}>
          <Card className="mb-6 print:shadow-none print:border-2">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-xl">{data.title}</CardTitle>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Submitted {format(new Date(data.submissionDate), 'MMMM d, yyyy \' at \' h:mm a')}
                    </span>
                  </div>
                </div>
                <Badge variant="secondary" className="font-mono text-xs">
                  ID: {data.submissionId.slice(0, 8)}...
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{data.description}</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content Grid */}
        <div className="space-y-6">
          {/* Plan Phase */}
          <motion.div variants={itemVariants}>
            <Card className="print:shadow-none print:border print:break-inside-avoid">
              <CardContent className="pt-6 space-y-6">
                <Section icon={FileText} title="Plan Phase">
                  <dl className="space-y-4">
                    <Field label="Problem Statement" value={data.problemStatement} />
                    <Field label="Solution Options" value={data.solutionOptions} />
                  </dl>
                </Section>

                <Separator />

                <Section icon={Target} title="Strategic Alignment">
                  <dl className="space-y-4">
                    <Field label="Strategic Goal" value={data.strategicGoal} />
                    {data.transportationPrograms.length > 0 && (
                      <div className="space-y-1">
                        <dt className="text-sm text-muted-foreground">Transportation Programs</dt>
                        <dd className="flex flex-wrap gap-1">
                          {data.transportationPrograms.map((program: string, i: number) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {program}
                            </Badge>
                          ))}
                        </dd>
                      </div>
                    )}
                  </dl>
                </Section>
              </CardContent>
            </Card>
          </motion.div>

          {/* Financial Information */}
          <motion.div variants={itemVariants}>
            <Card className="print:shadow-none print:border print:break-inside-avoid">
              <CardContent className="pt-6 space-y-6">
                <Section icon={DollarSign} title="Financial Information">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="text-sm text-muted-foreground">Budget Needed</div>
                      <div className="text-xl font-semibold">{formatCurrency(data.budgetNeeded)}</div>
                    </div>
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="text-sm text-muted-foreground">Total Benefits</div>
                      <div className="text-xl font-semibold">{formatCurrency(data.totalBenefits)}</div>
                    </div>
                  </div>
                  <dl className="space-y-4 mt-4">
                    <Field label="Commercial Model" value={getCommercialModelLabel(data.commercialModel)} />
                    {data.costTypes.length > 0 && (
                      <div className="space-y-1">
                        <dt className="text-sm text-muted-foreground">Cost Types</dt>
                        <dd className="flex flex-wrap gap-1">
                          {data.costTypes.map((type: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              {type}
                            </Badge>
                          ))}
                        </dd>
                      </div>
                    )}
                  </dl>
                </Section>

                {data.risks.length > 0 && (
                  <>
                    <Separator />
                    <Section icon={AlertTriangle} title="Identified Risks">
                      <div className="flex flex-wrap gap-1">
                        {data.risks.map((risk: string, i: number) => (
                          <Badge key={i} variant="destructive" className="text-xs font-normal">
                            {risk}
                          </Badge>
                        ))}
                      </div>
                    </Section>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Pilot Phase */}
          <motion.div variants={itemVariants}>
            <Card className="print:shadow-none print:border print:break-inside-avoid">
              <CardContent className="pt-6 space-y-6">
                <Section icon={Beaker} title="Pilot Phase">
                  <dl className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Pilot Project" value={data.pilotProject} />
                      <Field label="Pilot Corridor" value={data.pilotCorridor} />
                    </div>
                    <Field label="Pilot Duration" value={`${data.pilotDuration} months`} />
                  </dl>

                  <div className="mt-4 p-4 rounded-lg bg-muted/50 space-y-2">
                    <h4 className="text-sm font-medium">Evaluation Scores</h4>
                    <ScoreDisplay label="Feasibility" score={data.feasibilityScore} />
                    <ScoreDisplay label="Viability" score={data.viabilityScore} />
                    <ScoreDisplay label="Desirability" score={data.desirabilityScore} />
                  </div>

                  <dl className="space-y-4 mt-4">
                    <Field label="Governance Structure" value={data.governanceStructure} />
                    <Field label="Iteration Plan" value={data.iterationPlan} />
                  </dl>
                </Section>
              </CardContent>
            </Card>
          </motion.div>

          {/* Cybersecurity */}
          {(data.cybersecurityReadinessSummary || data.messageTrustAuthentication) && (
            <motion.div variants={itemVariants}>
              <Card className="print:shadow-none print:border print:break-inside-avoid">
                <CardContent className="pt-6">
                  <Section icon={Shield} title="Cybersecurity">
                    <dl className="space-y-4">
                      <Field label="Readiness Summary" value={data.cybersecurityReadinessSummary} />
                      <Field label="Message Trust & Authentication" value={getTrustAuthLabel(data.messageTrustAuthentication)} />
                      <Field label="Cyber Incident Authority" value={getCyberIncidentLabel(data.cyberIncidentAuthority)} />
                      <Field label="System Fallback Behavior" value={getFallbackLabel(data.systemFallbackBehavior)} />
                    </dl>
                  </Section>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Implementation Phase */}
          <motion.div variants={itemVariants}>
            <Card className="print:shadow-none print:border print:break-inside-avoid">
              <CardContent className="pt-6 space-y-6">
                <Section icon={Rocket} title="Implementation Phase">
                  <dl className="space-y-4">
                    <Field label="Deployment Plan" value={data.deploymentPlan} />
                    <Field label="Training Needs" value={data.trainingNeeds} />
                    <Field label="Change Management" value={data.changeManagement} />
                  </dl>
                </Section>

                {data.stakeholders && (
                  <>
                    <Separator />
                    <Section icon={Users} title="Stakeholders">
                      <p className="text-sm whitespace-pre-wrap">{data.stakeholders}</p>
                    </Section>
                  </>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Footer Note */}
        <motion.div variants={itemVariants} className="mt-8 text-center text-sm text-muted-foreground print:mt-12">
          <p>
            This document is a confirmation of your submission. Keep a copy for your records.
          </p>
          <p className="mt-1">
            For questions, contact the Technology Innovation team.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
