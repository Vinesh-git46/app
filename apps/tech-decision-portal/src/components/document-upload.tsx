import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
  processAutofill,
  isFileSupported,
  getSupportedExtensions,
  getConfidenceLevel,
  getConfidenceColor,
  getConfidenceBgColor,
  type AutofillResult,
  type AutofillField,
  type ExtractedAnswer,
} from '@/lib/autofill-service';
import {
  extractDocumentHybrid,
  type HybridExtractionResult,
} from '@/lib/power-automate-extractor';
import { getFieldLabel, type FormFieldKey, FORM_FIELD_QUESTIONS } from '@/lib/form-field-questions';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  FileUp,
  File,
  Search,
  Brain,
  ChevronDown,
  ChevronUp,
  Info,
  Target,
  ImageIcon,
  Eye,
  AlertTriangle,
  Check,
  X,
  MinusCircle,
  Wand2,
  Zap,
  Cloud,
  Cpu,
} from 'lucide-react';

interface ExtractedData {
  title?: string;
  description?: string;
  problemStatement?: string;
  solutionOptions?: string;
  commercialModel?: string;
  governanceStructure?: string;
  iterationPlan?: string;
  deploymentPlan?: string;
  trainingNeeds?: string;
  changeManagement?: string;
  stakeholders?: string;
  budgetNeeded?: number;
  totalBenefits?: number;
  pilotDuration?: number;
}

interface DocumentUploadProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExtracted: (data: ExtractedData) => void;
  onDocumentLoaded?: (fileName: string, content: string) => void;
}

// Processing stages for UI feedback
type ProcessingStage = 'uploading' | 'parsing' | 'ocr' | 'ai-analyzing' | 'analyzing' | 'extracting' | 'complete';

const PROCESSING_STAGES: { stage: ProcessingStage; label: string; icon: React.ElementType }[] = [
  { stage: 'uploading', label: 'Uploading document...', icon: Upload },
  { stage: 'parsing', label: 'Reading document content...', icon: FileText },
  { stage: 'ocr', label: 'Running OCR on image...', icon: Eye },
  { stage: 'ai-analyzing', label: 'AI Document Intelligence analyzing...', icon: Cloud },
  { stage: 'analyzing', label: 'Analyzing content...', icon: Brain },
  { stage: 'extracting', label: 'Mapping answers to form fields...', icon: Search },
  { stage: 'complete', label: 'Extraction complete!', icon: CheckCircle2 },
];

export function DocumentUpload({ open, onOpenChange, onExtracted, onDocumentLoaded }: DocumentUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingState, setProcessingState] = useState<'idle' | 'processing' | 'review' | 'error'>('idle');
  const [processingStage, setProcessingStage] = useState<ProcessingStage>('uploading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [autofillResult, setAutofillResult] = useState<AutofillResult | HybridExtractionResult | null>(null);
  const [selectedFields, setSelectedFields] = useState<Set<FormFieldKey>>(new Set());
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());
  const [showNotFound, setShowNotFound] = useState(false);
  const [useAIExtraction, setUseAIExtraction] = useState(true); // Power Automate AI extraction toggle
  const [extractionSource, setExtractionSource] = useState<'power-automate' | 'local' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): boolean => {
    if (!isFileSupported(file)) {
      setErrorMessage(`Unsupported file type. Please upload ${getSupportedExtensions().join(', ')} files.`);
      return false;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage('File size exceeds 15MB limit.');
      return false;
    }
    return true;
  };

  const isImageFile = (file: File): boolean => {
    return file.type.startsWith('image/') || 
      ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(
        file.name.split('.').pop()?.toLowerCase() || ''
      );
  };

  const processFile = async (selectedFile: File) => {
    setFile(selectedFile);
    setProcessingState('processing');
    setProcessingStage('uploading');
    setErrorMessage(null);
    setAutofillResult(null);
    setSelectedFields(new Set());
    setExtractionSource(null);
    
    try {
      // Stage 1: Upload progress simulation
      for (let i = 0; i <= 100; i += 15) {
        await new Promise(resolve => setTimeout(resolve, 25));
        setUploadProgress(i);
      }
      
      // Stage 2: Parsing
      setProcessingStage('parsing');
      await new Promise(resolve => setTimeout(resolve, 150));
      
      // Stage 3: OCR for images
      if (isImageFile(selectedFile)) {
        setProcessingStage('ocr');
        await new Promise(resolve => setTimeout(resolve, 600));
      }
      
      let result: AutofillResult | HybridExtractionResult;
      let usedSource: 'power-automate' | 'local' = 'local';
      
      if (useAIExtraction) {
        // Try Power Automate hybrid extraction (AI Document Intelligence + fallback)
        setProcessingStage('ai-analyzing');
        await new Promise(resolve => setTimeout(resolve, 300));
        
        try {
          const hybridResult = await extractDocumentHybrid(selectedFile, {
            useAzureDocIntelligence: true,
            useOpenAI: false,
            timeout: 60000,
          });
          
          result = hybridResult;
          usedSource = hybridResult.source === 'power-automate' ? 'power-automate' : 'local';
          
          // If hybrid extraction had warnings about fallback, show them
          if (hybridResult.source === 'local' && hybridResult.warnings.some((w: string) => w.includes('fallback'))) {
            console.log('Used local fallback extraction');
          }
        } catch (hybridError) {
          console.warn('Hybrid extraction failed, using local only:', hybridError);
          // Fall back to local extraction
          setProcessingStage('analyzing');
          result = await processAutofill(selectedFile, {
            maxRetries: 3,
            minConfidence: 0.25,
          });
          usedSource = 'local';
        }
      } else {
        // Use local extraction only
        setProcessingStage('analyzing');
        await new Promise(resolve => setTimeout(resolve, 300));
        
        setProcessingStage('extracting');
        result = await processAutofill(selectedFile, {
          maxRetries: 3,
          minConfidence: 0.25,
        });
        usedSource = 'local';
      }
      
      // Stage: Complete
      setProcessingStage('complete');
      await new Promise(resolve => setTimeout(resolve, 200));
      
      setAutofillResult(result);
      setExtractionSource(usedSource);
      
      // Pre-select all found fields with confidence >= 0.4
      const preSelected = new Set<FormFieldKey>(
        result.fields.filter((f: AutofillField) => f.confidence >= 0.4).map((f: AutofillField) => f.fieldKey)
      );
      setSelectedFields(preSelected);
      
      // Notify parent with extracted text for Copilot Q&A
      if (onDocumentLoaded && result.allAnswers.length > 0) {
        const extractedText = result.allAnswers
          .filter((a: ExtractedAnswer) => !a.notFound)
          .map((a: ExtractedAnswer) => `${getFieldLabel(a.fieldKey)}: ${a.rawExtract}`)
          .join('\n\n');
        onDocumentLoaded(selectedFile.name, extractedText);
      }
      
      // Always go to review - we show all questions with their answers (found or not)
      if (result.success) {
        setProcessingState('review');
      } else if (result.error) {
        throw new Error(result.error);
      }
      
    } catch (error) {
      console.error('Document processing error:', error instanceof Error ? error.message : 'Unknown');
      setErrorMessage(
        error instanceof Error 
          ? error.message 
          : 'Failed to process the document. Please try again.'
      );
      setProcessingState('error');
    }
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && validateFile(droppedFile)) {
      processFile(droppedFile);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && validateFile(selectedFile)) {
      processFile(selectedFile);
    }
  };

  const handleConfirmExtraction = () => {
    if (autofillResult && selectedFields.size > 0) {
      const data: ExtractedData = {};
      
      for (const field of autofillResult.fields) {
        if (selectedFields.has(field.fieldKey)) {
          const key = field.fieldKey as keyof ExtractedData;
          (data as Record<string, string | number>)[key] = field.value;
        }
      }
      
      onExtracted(data);
      resetState();
      onOpenChange(false);
    }
  };

  const resetState = () => {
    setFile(null);
    setUploadProgress(0);
    setProcessingState('idle');
    setProcessingStage('uploading');
    setErrorMessage(null);
    setAutofillResult(null);
    setSelectedFields(new Set());
    setExpandedFields(new Set());
    setShowNotFound(false);
    setExtractionSource(null);
  };

  const handleClose = () => {
    resetState();
    onOpenChange(false);
  };

  const handleSkip = () => {
    onOpenChange(false);
  };

  const toggleFieldSelection = (fieldKey: FormFieldKey) => {
    setSelectedFields(prev => {
      const next = new Set(prev);
      if (next.has(fieldKey)) {
        next.delete(fieldKey);
      } else {
        next.add(fieldKey);
      }
      return next;
    });
  };

  const toggleFieldExpand = (field: string) => {
    setExpandedFields(prev => {
      const next = new Set(prev);
      if (next.has(field)) {
        next.delete(field);
      } else {
        next.add(field);
      }
      return next;
    });
  };

  const selectAllFields = () => {
    if (autofillResult) {
      setSelectedFields(new Set(autofillResult.fields.map(f => f.fieldKey)));
    }
  };

  const deselectAllFields = () => {
    setSelectedFields(new Set());
  };

  const getFoundCount = () => {
    if (!autofillResult) return 0;
    return autofillResult.allAnswers.filter(a => !a.notFound).length;
  };

  const getNotFoundCount = () => {
    if (!autofillResult) return 0;
    return autofillResult.allAnswers.filter(a => a.notFound).length;
  };

  const getHighConfidenceCount = () => {
    if (!autofillResult) return 0;
    return autofillResult.fields.filter(f => f.confidence >= 0.7).length;
  };

  const shouldShowOcrStage = () => {
    return file && isImageFile(file);
  };

  const shouldShowAIStage = () => {
    return useAIExtraction;
  };

  const getFilteredStages = () => {
    let stages = PROCESSING_STAGES;
    if (!shouldShowOcrStage()) {
      stages = stages.filter(s => s.stage !== 'ocr');
    }
    if (!shouldShowAIStage()) {
      stages = stages.filter(s => s.stage !== 'ai-analyzing');
    }
    return stages;
  };

  // Group answers by form section
  const groupedAnswers = () => {
    if (!autofillResult) return {};
    
    const groups: Record<string, ExtractedAnswer[]> = {};
    
    for (const answer of autofillResult.allAnswers) {
      const question = FORM_FIELD_QUESTIONS[answer.fieldKey];
      const section = question?.formSection || 'Other';
      if (!groups[section]) {
        groups[section] = [];
      }
      groups[section].push(answer);
    }
    
    return groups;
  };

  // Get field data for selection (only found fields can be selected)
  const getFieldForAnswer = (answer: ExtractedAnswer): AutofillField | undefined => {
    return autofillResult?.fields.find(f => f.fieldKey === answer.fieldKey);
  };

  const supportedExtensions = getSupportedExtensions();

  // Confidence indicator component
  const ConfidenceIndicator = ({ confidence, notFound }: { confidence: number; notFound: boolean }) => {
    if (notFound) {
      return (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <div className="size-2 rounded-full bg-muted-foreground/40" />
          <span>Not found</span>
        </div>
      );
    }
    
    const level = getConfidenceLevel(confidence);
    const percent = Math.round(confidence * 100);
    
    return (
      <div className={cn('flex items-center gap-1.5 text-xs', getConfidenceColor(confidence))}>
        <div className={cn(
          'size-2 rounded-full',
          level === 'high' ? 'bg-chart-3' : level === 'medium' ? 'bg-chart-2' : 'bg-destructive'
        )} />
        <span>{percent}% match</span>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="size-5 text-primary" />
            Smart Document Import
          </DialogTitle>
          <DialogDescription>
            Upload any document and we'll extract answers to fill your form automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto py-4">
          <AnimatePresence mode="wait">
            {processingState === 'idle' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                {/* Drop Zone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
                    isDragging
                      ? 'border-primary bg-primary/5 scale-[1.02]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={supportedExtensions.join(',')}
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  
                  <motion.div
                    animate={{ y: isDragging ? -5 : 0 }}
                    className="flex flex-col items-center gap-3"
                  >
                    <div className={cn(
                      'size-14 rounded-2xl flex items-center justify-center transition-colors',
                      isDragging ? 'bg-primary text-primary-foreground' : 'bg-muted'
                    )}>
                      <FileUp className="size-7" />
                    </div>
                    
                    <div>
                      <p className="font-semibold text-lg">
                        {isDragging ? 'Drop your document' : 'Drag & drop your document'}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        or click to browse
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-wrap justify-center mt-1">
                      <Badge variant="outline" className="text-xs bg-chart-3/10 border-chart-3/30">
                        <FileText className="size-3 mr-1" />
                        PDF / DOCX / TXT
                      </Badge>
                      <Badge variant="outline" className="text-xs bg-primary/10 border-primary/30">
                        <ImageIcon className="size-3 mr-1" />
                        Images (OCR)
                      </Badge>
                    </div>
                  </motion.div>
                </div>

                {errorMessage && (
                  <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-2 text-sm text-destructive">
                    <AlertCircle className="size-4 shrink-0" />
                    {errorMessage}
                  </div>
                )}

                {/* How it works */}
                <div className="mt-5 p-4 bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 rounded-xl">
                  <div className="flex items-start gap-3">
                    <Sparkles className="size-5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-primary">AI-Powered Smart Extraction</p>
                      <p className="text-sm text-muted-foreground mt-1.5">
                        Documents are processed using Azure AI Document Intelligence for accurate extraction. Falls back to local processing if needed.
                      </p>
                      <ul className="text-sm text-muted-foreground mt-2.5 space-y-1.5">
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 text-chart-3" />
                          Business proposals, project documents, RFPs
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 text-chart-3" />
                          Meeting notes, emails, or any text document
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 text-chart-3" />
                          Scanned documents with OCR support
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* AI Extraction Toggle */}
                <div className="mt-4 p-4 bg-muted/50 rounded-xl border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-lg bg-gradient-to-br from-primary to-chart-3 flex items-center justify-center">
                        <Zap className="size-5 text-white" />
                      </div>
                      <div>
                        <Label htmlFor="ai-extraction" className="font-semibold cursor-pointer">
                          AI Document Intelligence
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Use Azure AI for more accurate extraction
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="ai-extraction"
                      checked={useAIExtraction}
                      onCheckedChange={setUseAIExtraction}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {processingState === 'processing' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="py-6 space-y-5"
              >
                {/* File info */}
                <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg border">
                  <div className="size-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    {isImageFile(file!) ? (
                      <ImageIcon className="size-6 text-primary" />
                    ) : (
                      <File className="size-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{file?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {((file?.size || 0) / 1024).toFixed(1)} KB
                      {isImageFile(file!) && (
                        <span className="ml-2 text-primary">• OCR enabled</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Processing stages */}
                <div className="space-y-3">
                  {getFilteredStages().map((stage, idx) => {
                    const currentIdx = getFilteredStages().findIndex(s => s.stage === processingStage);
                    const isComplete = idx < currentIdx;
                    const isCurrent = idx === currentIdx;
                    const isPending = idx > currentIdx;
                    const StageIcon = stage.icon;

                    return (
                      <motion.div
                        key={stage.stage}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ 
                          opacity: isPending ? 0.4 : 1, 
                          x: 0,
                          scale: isCurrent ? 1.02 : 1,
                        }}
                        transition={{ delay: idx * 0.08 }}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-lg border transition-colors',
                          isComplete && 'bg-chart-3/5 border-chart-3/20',
                          isCurrent && 'bg-primary/5 border-primary/30',
                          isPending && 'bg-muted/30 border-transparent'
                        )}
                      >
                        <div className={cn(
                          'size-8 rounded-full flex items-center justify-center',
                          isComplete && 'bg-chart-3/20',
                          isCurrent && 'bg-primary/20',
                          isPending && 'bg-muted'
                        )}>
                          {isComplete ? (
                            <CheckCircle2 className="size-4 text-chart-3" />
                          ) : isCurrent ? (
                            <Loader2 className="size-4 text-primary animate-spin" />
                          ) : (
                            <StageIcon className="size-4 text-muted-foreground" />
                          )}
                        </div>
                        <span className={cn(
                          'text-sm font-medium',
                          isComplete && 'text-chart-3',
                          isCurrent && 'text-primary',
                          isPending && 'text-muted-foreground'
                        )}>
                          {stage.label}
                        </span>
                        {isCurrent && stage.stage === 'uploading' && (
                          <span className="ml-auto text-sm text-muted-foreground">
                            {uploadProgress}%
                          </span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                {/* Progress bar for upload stage */}
                {processingStage === 'uploading' && (
                  <Progress value={uploadProgress} className="h-1" />
                )}
              </motion.div>
            )}

            {processingState === 'review' && autofillResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {/* Summary header */}
                <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-primary/10 to-chart-3/10 border border-primary/20 rounded-xl">
                  <div className="size-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <CheckCircle2 className="size-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Found {getFoundCount()} of {autofillResult?.allAnswers.length || 0} answers</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>{getHighConfidenceCount()} high confidence</span>
                      {getNotFoundCount() > 0 && <span>• {getNotFoundCount()} not found</span>}
                      {extractionSource && (
                        <Badge 
                          variant="outline" 
                          className={cn(
                            'text-xs ml-1',
                            extractionSource === 'power-automate' 
                              ? 'bg-chart-3/10 border-chart-3/30 text-chart-3' 
                              : 'bg-muted border-muted-foreground/30'
                          )}
                        >
                          {extractionSource === 'power-automate' ? (
                            <><Cloud className="size-3 mr-1" /> AI Extracted</>
                          ) : (
                            <><Cpu className="size-3 mr-1" /> Local</>
                          )}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* AI Review Notice */}
                {extractionSource === 'power-automate' && (
                  <div className="p-3 bg-chart-3/10 border border-chart-3/20 rounded-lg">
                    <div className="flex items-start gap-2">
                      <Sparkles className="size-4 text-chart-3 shrink-0 mt-0.5" />
                      <p className="text-sm text-chart-3 font-medium">
                        Fields auto-filled using AI — please review before submitting
                      </p>
                    </div>
                  </div>
                )}

                {/* Warnings */}
                {autofillResult.warnings.length > 0 && (
                  <div className="p-3 bg-chart-2/10 border border-chart-2/20 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="size-4 text-chart-2 shrink-0 mt-0.5" />
                      <div className="text-sm">
                        {autofillResult.warnings.map((warning, idx) => (
                          <p key={idx} className="text-muted-foreground">{warning}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Selection controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="showNotFound"
                      checked={showNotFound}
                      onCheckedChange={(checked) => setShowNotFound(checked === true)}
                    />
                    <label htmlFor="showNotFound" className="text-sm text-muted-foreground cursor-pointer">
                      Show not found ({getNotFoundCount()})
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={selectAllFields}>
                      Select All
                    </Button>
                    <Button variant="ghost" size="sm" onClick={deselectAllFields}>
                      Clear
                    </Button>
                  </div>
                </div>

                {/* Extracted answers */}
                <ScrollArea className="h-[260px] pr-4">
                  <div className="space-y-3">
                    {Object.entries(groupedAnswers()).map(([section, answers]) => {
                      const visibleAnswers = showNotFound 
                        ? answers 
                        : answers.filter(a => !a.notFound);
                      
                      if (visibleAnswers.length === 0) return null;
                      
                      return (
                        <div key={section}>
                          <div className="flex items-center gap-2 mb-2 sticky top-0 bg-background/95 backdrop-blur py-1">
                            <Target className="size-4 text-muted-foreground" />
                            <h4 className="text-sm font-semibold text-muted-foreground">{section}</h4>
                            <Badge variant="outline" className="text-xs ml-auto">
                              {answers.filter(a => !a.notFound).length}/{answers.length}
                            </Badge>
                          </div>
                          
                          <div className="space-y-2">
                            {visibleAnswers.map((answer) => {
                              const field = getFieldForAnswer(answer);
                              const isExpanded = expandedFields.has(answer.fieldKey);
                              const isSelected = selectedFields.has(answer.fieldKey);
                              const canSelect = !answer.notFound && field;
                              
                              // Truncate display value
                              const displayValue = answer.notFound 
                                ? 'Not found in document'
                                : typeof answer.answer === 'number'
                                  ? `$${answer.answer.toLocaleString()}`
                                  : String(answer.answer).slice(0, isExpanded ? 1000 : 150) + 
                                    (String(answer.answer).length > (isExpanded ? 1000 : 150) ? '...' : '');
                              
                              return (
                                <motion.div
                                  key={answer.fieldKey}
                                  layout
                                  className={cn(
                                    'p-3 rounded-lg border transition-all',
                                    answer.notFound 
                                      ? 'bg-muted/30 border-muted-foreground/10'
                                      : getConfidenceBgColor(answer.confidence),
                                    isSelected && !answer.notFound && 'ring-2 ring-primary ring-offset-1'
                                  )}
                                >
                                  <div className="flex items-start gap-3">
                                    {canSelect ? (
                                      <Checkbox
                                        checked={isSelected}
                                        onCheckedChange={() => toggleFieldSelection(answer.fieldKey)}
                                        className="mt-0.5"
                                      />
                                    ) : (
                                      <div className="mt-0.5">
                                        <MinusCircle className="size-4 text-muted-foreground/50" />
                                      </div>
                                    )}
                                    
                                    <div 
                                      className="flex-1 min-w-0 cursor-pointer"
                                      onClick={() => !answer.notFound && toggleFieldExpand(answer.fieldKey)}
                                    >
                                      {/* Field name and confidence */}
                                      <div className="flex items-center justify-between gap-2 mb-1">
                                        <p className="text-sm font-medium">
                                          {getFieldLabel(answer.fieldKey)}
                                        </p>
                                        <ConfidenceIndicator 
                                          confidence={answer.confidence} 
                                          notFound={answer.notFound} 
                                        />
                                      </div>
                                      
                                      {/* Extracted value */}
                                      <p className={cn(
                                        'text-sm',
                                        answer.notFound && 'italic text-muted-foreground/70'
                                      )}>
                                        {displayValue}
                                      </p>
                                      
                                      {/* Badges */}
                                      {!answer.notFound && (answer.normalized || answer.source === 'ocr') && (
                                        <div className="flex items-center gap-1.5 mt-2">
                                          {answer.normalized && (
                                            <Badge variant="secondary" className="text-xs py-0">
                                              Normalized
                                            </Badge>
                                          )}
                                          {answer.source === 'ocr' && (
                                            <Badge variant="outline" className="text-xs py-0">
                                              <Eye className="size-3 mr-1" />
                                              OCR
                                            </Badge>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    
                                    {!answer.notFound && String(answer.answer).length > 150 && (
                                      <button 
                                        className="p-1 hover:bg-muted rounded shrink-0"
                                        onClick={() => toggleFieldExpand(answer.fieldKey)}
                                      >
                                        {isExpanded ? (
                                          <ChevronUp className="size-4 text-muted-foreground" />
                                        ) : (
                                          <ChevronDown className="size-4 text-muted-foreground" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                  
                                  <AnimatePresence>
                                    {isExpanded && answer.sourceSnippet && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                      >
                                        <Separator className="my-2" />
                                        <div className="text-xs text-muted-foreground ml-7">
                                          <p className="font-medium mb-1">Source context:</p>
                                          <p className="italic bg-muted/50 p-2 rounded">
                                            "{answer.sourceSnippet.slice(0, 300)}..."
                                          </p>
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>

                {/* Review note */}
                <div className="p-3 bg-muted/50 rounded-lg text-sm flex items-start gap-2">
                  <Info className="size-4 text-primary shrink-0 mt-0.5" />
                  <p className="text-muted-foreground">
                    Select the answers you want to import. Lower confidence values should be reviewed carefully.
                  </p>
                </div>
              </motion.div>
            )}

            {processingState === 'error' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="py-8 text-center space-y-4"
              >
                <div className="size-16 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
                  <X className="size-8 text-destructive" />
                </div>
                <div>
                  <p className="font-semibold text-lg">Processing Failed</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {errorMessage || 'Unable to process this document.'}
                  </p>
                </div>
                <Button variant="outline" onClick={resetState}>
                  Try Another Document
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button variant="ghost" onClick={handleSkip}>
            Skip
          </Button>
          
          <div className="flex items-center gap-2">
            {processingState === 'review' && (
              <>
                <Button variant="outline" onClick={resetState}>
                  Upload Different
                </Button>
                {selectedFields.size > 0 ? (
                  <Button onClick={handleConfirmExtraction}>
                    <CheckCircle2 className="size-4 mr-2" />
                    Import {selectedFields.size} Field{selectedFields.size !== 1 ? 's' : ''}
                  </Button>
                ) : (
                  <Button onClick={handleSkip}>
                    Continue Without Import
                  </Button>
                )}
              </>
            )}
            
            {processingState === 'error' && (
              <Button onClick={handleSkip}>
                Continue Without Upload
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
