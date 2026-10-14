import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  MessageSquare,
  X,
  Sparkles,
  Send,
  Bot,
  User,
  Loader2,
  BookOpen,
  FileText,
  Link2,
  ChevronDown,
  Minimize2,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

// SharePoint Knowledge Hub grounding context
const KNOWLEDGE_BASE_CONTEXT = {
  siteName: 'GDOT Technology Blueprint',
  siteUrl: 'https://arcadiso365.sharepoint.com/sites/GDOTTechnologyBlueprint',
  description: 'Transportation technology planning and implementation knowledge base',
};

// Suggested questions for the assistant
const SUGGESTED_QUESTIONS = [
  {
    question: 'What are the strategic goals for transportation technology?',
    category: 'Strategy',
  },
  {
    question: 'How do I evaluate technology risks?',
    category: 'Assessment',
  },
  {
    question: 'What pilot projects have been successful?',
    category: 'Examples',
  },
  {
    question: 'What are the cost-benefit analysis requirements?',
    category: 'Process',
  },
];

// Simulated knowledge base responses grounded in SharePoint content
const KNOWLEDGE_RESPONSES: Record<string, { answer: string; sources: Array<{ title: string; url: string }> }> = {
  'strategic goals': {
    answer: `Based on the GDOT Technology Blueprint, the key strategic goals for transportation technology include:\n\n1. **Improve Safety** - Reduce crashes and fatalities through technology-enabled solutions\n2. **Enhance Mobility** - Decrease congestion and improve travel time reliability\n3. **Increase Sustainability** - Support environmental goals through smart infrastructure\n4. **Optimize Asset Management** - Use data-driven approaches for infrastructure maintenance\n5. **Modernize Operations** - Integrate advanced systems for traffic management\n\nEach submission should align with at least one strategic goal to demonstrate value alignment.`,
    sources: [
      { title: 'Strategic Goals Framework', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/StrategicGoals.pdf` },
      { title: 'Technology Alignment Guide', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/AlignmentGuide.pdf` },
    ],
  },
  'risk': {
    answer: `When evaluating technology risks, consider these key categories from our risk assessment framework:\n\n**Technical Risks**\n- Integration complexity with existing systems\n- Technology maturity and vendor stability\n- Cybersecurity vulnerabilities\n\n**Operational Risks**\n- Staff training requirements\n- Change management challenges\n- Maintenance dependencies\n\n**Financial Risks**\n- Budget overruns potential\n- Ongoing operational costs\n- ROI uncertainty\n\nUse the Risk Assessment Matrix template to score each risk on likelihood and impact.`,
    sources: [
      { title: 'Risk Assessment Matrix', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/RiskMatrix.xlsx` },
      { title: 'Risk Mitigation Guidelines', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/RiskMitigation.pdf` },
    ],
  },
  'pilot': {
    answer: `Several pilot projects have demonstrated success in our technology portfolio:\n\n**Smart Traffic Signal System** (I-85 Corridor)\n- 18% reduction in average travel time\n- $2.3M annual savings in fuel costs\n- Successfully scaled statewide\n\n**Connected Vehicle Warning System** (Atlanta Metro)\n- 23% reduction in work zone incidents\n- Positive user acceptance (87% satisfaction)\n- Phase 2 expansion approved\n\n**AI-Powered Pavement Analysis**\n- 40% faster assessment cycles\n- 15% cost reduction in maintenance planning\n- Currently in operationalization phase\n\nReview these case studies when designing your pilot approach.`,
    sources: [
      { title: 'Pilot Success Stories', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/PilotCaseStudies.pdf` },
      { title: 'Lessons Learned Database', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Lists/LessonsLearned` },
    ],
  },
  'cost-benefit': {
    answer: `Cost-benefit analysis requirements for technology submissions:\n\n**Required Elements**\n1. **Total Lifecycle Cost** - Include all phases from pilot to decommissioning\n2. **Quantified Benefits** - Monetary value of expected outcomes\n3. **ROI Calculation** - Minimum 15% ROI threshold for approval\n4. **Payback Period** - Target < 5 years for most initiatives\n\n**Cost Categories to Include**\n- Construction/Implementation\n- Operations & Maintenance\n- Change Management & Training\n- Contingency (10-20% recommended)\n\n**Benefits to Quantify**\n- Safety improvements (crash reduction value)\n- Efficiency gains (time savings)\n- Cost avoidance (maintenance, energy)\n- Environmental benefits\n\nUse our Cost-Benefit Analysis Template for standardized calculations.`,
    sources: [
      { title: 'CBA Template', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/CBATemplate.xlsx` },
      { title: 'Benefits Calculation Guide', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/BenefitsGuide.pdf` },
    ],
  },
  'default': {
    answer: `I can help you with information from the GDOT Technology Blueprint knowledge base. Here are some topics I can assist with:\n\n- **Strategic alignment** - How to map your initiative to organizational goals\n- **Risk assessment** - Evaluating and mitigating technology risks\n- **Pilot planning** - Designing effective pilot projects\n- **Cost-benefit analysis** - Calculating ROI and benefits\n- **Governance** - Understanding approval processes\n- **Best practices** - Lessons from successful implementations\n\nWhat would you like to know more about?`,
    sources: [
      { title: 'Technology Blueprint Home', url: KNOWLEDGE_BASE_CONTEXT.siteUrl },
      { title: 'Submission Guidelines', url: `${KNOWLEDGE_BASE_CONTEXT.siteUrl}/Documents/SubmissionGuide.pdf` },
    ],
  },
};

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sources?: Array<{ title: string; url: string }>;
  isLoading?: boolean;
}

interface KnowledgeAssistantProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KnowledgeAssistant({ isOpen, onOpenChange }: KnowledgeAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const getKnowledgeResponse = (query: string): { answer: string; sources: Array<{ title: string; url: string }> } => {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('strategic') || lowerQuery.includes('goal')) {
      return KNOWLEDGE_RESPONSES['strategic goals'];
    }
    if (lowerQuery.includes('risk') || lowerQuery.includes('evaluate')) {
      return KNOWLEDGE_RESPONSES['risk'];
    }
    if (lowerQuery.includes('pilot') || lowerQuery.includes('success') || lowerQuery.includes('example')) {
      return KNOWLEDGE_RESPONSES['pilot'];
    }
    if (lowerQuery.includes('cost') || lowerQuery.includes('benefit') || lowerQuery.includes('roi') || lowerQuery.includes('budget')) {
      return KNOWLEDGE_RESPONSES['cost-benefit'];
    }
    
    return KNOWLEDGE_RESPONSES['default'];
  };

  const handleSendMessage = async (text?: string) => {
    const messageText = text || inputValue.trim();
    if (!messageText) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Add loading message
    const loadingMessage: Message = {
      id: `assistant-loading-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isLoading: true,
    };
    setMessages(prev => [...prev, loadingMessage]);

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1200 + Math.random() * 800));

    // Get response
    const response = getKnowledgeResponse(messageText);

    // Replace loading message with actual response
    const assistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: response.answer,
      timestamp: new Date(),
      sources: response.sources,
    };

    setMessages(prev => prev.filter(m => !m.isLoading).concat(assistantMessage));
    setIsTyping(false);
  };

  const handleCopyMessage = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop for mobile */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden"
            onClick={handleClose}
          />

          {/* Chat Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className={cn(
              'fixed z-50 flex flex-col bg-background border shadow-2xl rounded-2xl overflow-hidden',
              'bottom-20 right-4 sm:right-6',
              'w-[calc(100vw-32px)] sm:w-[420px] max-w-[420px]',
              'h-[min(600px,calc(100vh-120px))]'
            )}
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-primary/5 via-chart-2/5 to-chart-3/5">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center shadow-lg relative">
                  <BookOpen className="size-5 text-white" />
                  <div className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-chart-3 flex items-center justify-center border-2 border-background">
                    <Sparkles className="size-2.5 text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    Knowledge Assistant
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                      SharePoint
                    </Badge>
                  </h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-chart-3 animate-pulse" />
                    Grounded in {KNOWLEDGE_BASE_CONTEXT.siteName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleClearChat}
                    title="Clear chat"
                    className="hover:bg-muted"
                  >
                    <RefreshCw className="size-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => window.open(KNOWLEDGE_BASE_CONTEXT.siteUrl, '_blank')}
                  title="Open Knowledge Hub"
                  className="hover:bg-muted"
                >
                  <ExternalLink className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleClose}
                  title="Close"
                  className="hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {/* Messages Area */}
            <ScrollArea ref={scrollAreaRef} className="flex-1">
              <div className="p-4 space-y-4">
                {/* Welcome message if no messages */}
                {messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <div className="text-center py-4">
                      <div className="size-16 mx-auto rounded-2xl bg-gradient-to-br from-primary/20 to-chart-2/20 flex items-center justify-center mb-3">
                        <Bot className="size-8 text-primary" />
                      </div>
                      <h4 className="font-semibold">How can I help you?</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Ask questions about technology submissions, guidelines, or best practices.
                      </p>
                    </div>

                    {/* Suggested Questions */}
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">
                        Suggested Questions
                      </p>
                      <div className="grid gap-2">
                        {SUGGESTED_QUESTIONS.map((item, idx) => (
                          <motion.button
                            key={idx}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            onClick={() => handleSendMessage(item.question)}
                            className="flex items-center gap-2 p-3 rounded-xl border bg-card hover:bg-muted/50 transition-colors text-left group"
                          >
                            <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                              <MessageSquare className="size-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{item.question}</p>
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                            </div>
                            <ChevronDown className="size-4 text-muted-foreground -rotate-90 group-hover:translate-x-1 transition-transform" />
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Message List */}
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      'flex gap-3',
                      message.role === 'user' && 'flex-row-reverse'
                    )}
                  >
                    {/* Avatar */}
                    <div
                      className={cn(
                        'size-8 rounded-lg flex items-center justify-center shrink-0',
                        message.role === 'assistant'
                          ? 'bg-gradient-to-br from-primary to-chart-2'
                          : 'bg-muted'
                      )}
                    >
                      {message.role === 'assistant' ? (
                        <Bot className="size-4 text-white" />
                      ) : (
                        <User className="size-4 text-muted-foreground" />
                      )}
                    </div>

                    {/* Message Content */}
                    <div
                      className={cn(
                        'flex-1 max-w-[85%] space-y-2',
                        message.role === 'user' && 'flex flex-col items-end'
                      )}
                    >
                      <div
                        className={cn(
                          'rounded-2xl px-4 py-3',
                          message.role === 'assistant'
                            ? 'bg-muted rounded-tl-md'
                            : 'bg-primary text-primary-foreground rounded-tr-md'
                        )}
                      >
                        {message.isLoading ? (
                          <div className="flex items-center gap-2 py-1">
                            <Loader2 className="size-4 animate-spin" />
                            <span className="text-sm text-muted-foreground">Searching knowledge base...</span>
                          </div>
                        ) : (
                          <div
                            className={cn(
                              'text-sm whitespace-pre-wrap',
                              message.role === 'assistant' && 'prose prose-sm max-w-none dark:prose-invert prose-p:my-2 prose-ul:my-2 prose-li:my-0.5'
                            )}
                            dangerouslySetInnerHTML={{
                              __html: message.content
                                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                .replace(/\n/g, '<br />')
                            }}
                          />
                        )}
                      </div>

                      {/* Sources */}
                      {message.sources && message.sources.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                            <Link2 className="size-3" />
                            Sources
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {message.sources.map((source, idx) => (
                              <a
                                key={idx}
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background border text-xs hover:bg-muted transition-colors group"
                              >
                                <FileText className="size-3 text-muted-foreground" />
                                <span className="truncate max-w-[150px]">{source.title}</span>
                                <ExternalLink className="size-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Message Actions */}
                      {message.role === 'assistant' && !message.isLoading && (
                        <div className="flex items-center gap-1 pt-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleCopyMessage(message.id, message.content)}
                            className="h-6 w-6 hover:bg-muted"
                          >
                            {copiedId === message.id ? (
                              <Check className="size-3 text-chart-3" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-6 w-6 hover:bg-muted"
                          >
                            <ThumbsUp className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-6 w-6 hover:bg-muted"
                          >
                            <ThumbsDown className="size-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="shrink-0 p-3 border-t bg-muted/20">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about submissions, guidelines..."
                  disabled={isTyping}
                  className="flex-1 rounded-xl bg-background border-muted-foreground/20"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!inputValue.trim() || isTyping}
                  className="rounded-xl bg-gradient-to-br from-primary to-chart-2 hover:from-primary/90 hover:to-chart-2/90"
                >
                  {isTyping ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </Button>
              </form>
              <p className="text-[10px] text-muted-foreground text-center mt-2">
                Responses are grounded in the{' '}
                <a
                  href={KNOWLEDGE_BASE_CONTEXT.siteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  GDOT Technology Blueprint
                </a>
                {' '}SharePoint site
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// Floating button to open the Knowledge Assistant
interface KnowledgeAssistantButtonProps {
  onClick: () => void;
  isOpen: boolean;
  className?: string;
}

export function KnowledgeAssistantButton({ onClick, isOpen, className }: KnowledgeAssistantButtonProps) {
  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          className={cn('fixed bottom-6 right-6 z-40', className)}
        >
          <Button
            onClick={onClick}
            size="lg"
            className="h-14 px-5 rounded-full shadow-xl bg-gradient-to-r from-primary via-chart-2 to-primary hover:from-primary/90 hover:via-chart-2/90 hover:to-primary/90 border-0 gap-3 group"
          >
            <div className="size-8 rounded-full bg-white/20 flex items-center justify-center group-hover:bg-white/30 transition-colors relative">
              <BookOpen className="size-4 text-white" />
              <div className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-chart-3 flex items-center justify-center">
                <Sparkles className="size-2 text-white" />
              </div>
            </div>
            <span className="font-semibold text-white hidden sm:inline">Knowledge Hub</span>
            <MessageSquare className="size-4 text-white/80 group-hover:text-white transition-colors" />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
