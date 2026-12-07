import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  MessageSquare,
  X,
  Sparkles,
  Maximize2,
  Minimize2,
  ExternalLink,
  Loader2,
} from 'lucide-react';

// Copilot Studio agent embed URL
const COPILOT_EMBED_URL = 'https://copilot.cloud.microsoft/chat/agent/T_f9e8c318-da13-bb14-576c-9228248a346c.7dce23a1-7c08-4e1d-83cb-aa7918585050';

interface CopilotPanelProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CopilotPanel({ isOpen, onOpenChange }: CopilotPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleClose = () => {
    onOpenChange(false);
    setIsExpanded(false);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className={cn(
            'fixed right-0 top-0 h-screen z-50 flex flex-col bg-background border-l shadow-2xl',
            isExpanded ? 'w-[600px]' : 'w-[400px]',
            'transition-[width] duration-300'
          )}
        >
          {/* Header */}
          <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-primary/10 via-chart-2/10 to-chart-3/10">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center shadow-lg">
                <Sparkles className="size-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  Copilot Assistant
                  <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] font-medium rounded-full">
                    AI
                  </span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Ask questions about your submission
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? 'Minimize' : 'Expand'}
                className="hover:bg-muted"
              >
                {isExpanded ? (
                  <Minimize2 className="size-4" />
                ) : (
                  <Maximize2 className="size-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => window.open(COPILOT_EMBED_URL, '_blank')}
                title="Open in new window"
                className="hover:bg-muted"
              >
                <ExternalLink className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleClose}
                title="Close panel"
                className="hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-4" />
              </Button>
            </div>
          </div>

          {/* Copilot Iframe Container */}
          <div className="flex-1 relative overflow-hidden bg-muted/20">
            {/* Loading State */}
            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background z-10">
                <div className="relative">
                  <div className="size-16 rounded-2xl bg-gradient-to-br from-primary/20 to-chart-2/20 flex items-center justify-center">
                    <Sparkles className="size-8 text-primary animate-pulse" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 size-6 rounded-full bg-chart-3 flex items-center justify-center">
                    <Loader2 className="size-4 text-white animate-spin" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-medium text-sm">Loading Copilot Assistant...</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Connecting to AI assistant
                  </p>
                </div>
              </div>
            )}

            {/* Copilot Embed */}
            <iframe
              src={COPILOT_EMBED_URL}
              title="Copilot Assistant"
              className="w-full h-full border-0"
              onLoad={handleIframeLoad}
              allow="microphone; clipboard-write"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            />
          </div>

          {/* Footer */}
          <div className="shrink-0 px-4 py-2 border-t bg-muted/30 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Powered by <span className="font-medium text-primary">Microsoft Copilot</span>
            </p>
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-chart-3 animate-pulse" />
              <span className="text-xs text-muted-foreground">Connected</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Button component to trigger the Copilot panel
interface CopilotButtonProps {
  onClick: () => void;
  className?: string;
}

export function CopilotButton({ onClick, className }: CopilotButtonProps) {
  return (
    <Button
      onClick={onClick}
      variant="outline"
      className={cn(
        'gap-2 bg-gradient-to-r from-primary/5 to-chart-2/5 border-primary/20 hover:border-primary/40 hover:from-primary/10 hover:to-chart-2/10 transition-all',
        className
      )}
    >
      <div className="size-5 rounded-md bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
        <MessageSquare className="size-3 text-white" />
      </div>
      <span className="font-medium">Open Copilot Assistant</span>
      <Sparkles className="size-3.5 text-primary" />
    </Button>
  );
}
