import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/hooks/use-user';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { KnowledgeHubDialog } from '@/components/knowledge-hub-dialog';
import { CopilotPanel } from '@/components/copilot-panel';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { getSharePointErrorMessage, signInToSharePoint, signOutFromSharePoint } from '@/lib/sharepoint-graph';

import {
  Menu,
  LayoutDashboard,
  FileEdit,
  FolderOpen,
  Library,
  BookOpenCheck,
  ClipboardCheck,
  ArrowUpDown,
  PieChart,
  Wallet,
  Users,
  Settings,
  ChevronRight,
  ChevronDown,
  BotMessageSquare,
  LogIn,
  LogOut,
  LoaderCircle,
} from 'lucide-react';


interface NavItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  onClick?: () => void;
}

const NavItem = ({ to, icon, label, badge, onClick }: NavItemProps) => {
  const location = useLocation();
  const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));

  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={cn(
        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
        'hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        isActive
          ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-md shadow-black/10'
          : 'text-sidebar-foreground'
      )}
    >
      <span className="size-5">{icon}</span>
      <span className="flex-1">{label}</span>
      {badge && (
        <Badge variant="secondary" className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
          {badge}
        </Badge>
      )}
      {isActive && <ChevronRight className="size-4 text-sidebar-primary-foreground" />}
    </NavLink>
  );
};

const NavSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="space-y-1">
    <p className="px-3 py-2 text-xs font-semibold text-sidebar-foreground uppercase tracking-wider">
      {title}
    </p>
    {children}
  </div>
);



interface SidebarContentProps {
  onItemClick?: () => void;
  userName?: string;
  userEmail?: string;
  isSharePointSignedIn: boolean;
  isSharePointAuthInProgress: boolean;
  onSharePointAuthToggle: () => void;
}

const SidebarContent = ({ onItemClick, userName, userEmail, isSharePointSignedIn, isSharePointAuthInProgress, onSharePointAuthToggle }: SidebarContentProps) => {
  const sectionSummaryRows = [
    { section: 'Request', questionRange: '1.1–1.10', count: 14, sectionIndex: 0 },
    { section: 'Scoping', questionRange: '2.1–2.6', count: 9, sectionIndex: 1 },
    {
      section: 'Synopsis – Implementation Readiness',
      questionRange: '3.1–3.28',
      count: 54,
      sectionIndex: 2,
      subsections: [
        { title: 'Solution Definition & Delivery', questionRange: '3.1–3.2', subsectionStart: 23 },
        { title: 'Business Processes', questionRange: '3.3–3.7', subsectionStart: 32 },
        { title: 'Systems and Technology', questionRange: '3.8–3.11', subsectionStart: 39 },
        { title: 'Performance Measurement', questionRange: '3.12–3.17', subsectionStart: 50 },
        { title: 'Workforce', questionRange: '3.18–3.20', subsectionStart: 57 },
        { title: 'Collaboration', questionRange: '3.21–3.24', subsectionStart: 65 },
        { title: 'Funding', questionRange: '3.25–3.27', subsectionStart: 72 },
        { title: 'Risks & Mitigations', questionRange: '3.28', subsectionStart: 78 },
      ],
    },
  ];
  const location = useLocation();
  const navigate = useNavigate();
  const isOnSubmitPage = location.pathname === '/submit';
  const [showSubmitSections, setShowSubmitSections] = useState(false);
  const [showSynopsisSubsections, setShowSynopsisSubsections] = useState(false);

  useEffect(() => {
    if (!isOnSubmitPage) {
      setShowSubmitSections(false);
      setShowSynopsisSubsections(false);
    }
  }, [isOnSubmitPage]);
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Logo - Fixed */}
      <div className="shrink-0 border-b border-sidebar-border/70 bg-gradient-to-br from-sidebar to-[#034574] px-4 py-5">
        <div className="flex items-center gap-3">
          <img src="/1772725410599-e91dadc8-d180-443c-84d9-20cfee0f72aa.png" alt="" aria-hidden="true" className="size-10 shrink-0 object-contain" />
          <h1
            className="text-xl font-bold leading-tight text-sidebar-foreground"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Tech Decision Framework
          </h1>
        </div>
      </div>

      <Separator className="shrink-0 bg-sidebar-border" />

      {/* Navigation - Scrollable */}
      <div className="sidebar-scrollbar min-h-0 flex-1 overscroll-contain overflow-y-auto">
        <nav className="space-y-5 p-3">
          <div className="sticky top-0 z-10 -mx-3 -mt-3 border-b border-sidebar-border/50 bg-sidebar px-3 pb-2 pt-3">
          <NavSection title="Overview">
            <NavItem to="/" icon={<LayoutDashboard />} label="Home" onClick={onItemClick} />
          </NavSection>

          <NavSection title="Submitter">
            <NavItem
              to="/submit-new-idea"
              icon={<FileEdit />}
              label="Submit New Idea"
              onClick={onItemClick}
            />
            {/* New Submission with expandable steps */}
            <div>
              <button
                onClick={() => {
                  sessionStorage.setItem('clearNewSubmission', 'true');
                  setShowSubmitSections((current: boolean) => !current);
                  if (!isOnSubmitPage) {
                    window.dispatchEvent(new CustomEvent('submit-section-selected', { detail: { sectionIndex: 0 } }));
                    navigate('/submit');
                  }
                  if (onItemClick) onItemClick();
                }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                  'hover:bg-sidebar-accent/80',
                  isOnSubmitPage
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <span className="size-5"><FileEdit /></span>
                <span className="flex-1 text-left">View Previous Ideas</span>
                <ChevronDown
                  className={cn(
                    'size-4 transition-transform duration-200',
                    showSubmitSections ? 'rotate-180' : 'rotate-0'
                  )}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOnSubmitPage && showSubmitSections ? (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' as const }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 space-y-1 rounded-lg bg-sidebar-accent p-2 text-sidebar-accent-foreground">
                      {sectionSummaryRows.map((row: { section: string; questionRange: string; count: number; sectionIndex: number; subsections?: { title: string; questionRange: string; subsectionStart: number }[] }) => {
                        const isSynopsis = row.sectionIndex === 2;
                        return (
                          <div key={row.section} className="space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                window.dispatchEvent(new CustomEvent('submit-section-selected', { detail: { sectionIndex: row.sectionIndex } }));
                                navigate('/submit');
                                if (isSynopsis) setShowSynopsisSubsections((current: boolean) => !current);
                                if (onItemClick && !isSynopsis) onItemClick();
                              }}
                              className="w-full rounded-md bg-sidebar px-3 py-2 text-left text-xs text-sidebar-foreground shadow-sm transition-all duration-200 hover:bg-sidebar-primary hover:text-sidebar-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                            >
                              <div className="flex items-start gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold leading-snug">{row.section}</div>
                                  <div className="mt-1 flex items-center justify-between gap-2">
                                    <span>Q{row.questionRange}</span>
                                    <span>{row.count}</span>
                                  </div>
                                </div>
                                {isSynopsis ? (
                                  <ChevronDown
                                    className={cn(
                                      'mt-0.5 size-3.5 shrink-0 transition-transform duration-200',
                                      showSynopsisSubsections ? 'rotate-180' : 'rotate-0'
                                    )}
                                  />
                                ) : null}
                              </div>
                            </button>
                            <AnimatePresence initial={false}>
                              {isSynopsis && showSynopsisSubsections ? (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.18, ease: 'easeOut' as const }}
                                  className="overflow-hidden"
                                >
                                  <div className="ml-3 space-y-1 border-l border-sidebar-border pl-2">
                                    {row.subsections?.map((subsection: { title: string; questionRange: string; subsectionStart: number }) => (
                                      <button
                                        key={subsection.title}
                                        type="button"
                                        onClick={() => {
                                          sessionStorage.setItem('submitSubsectionTarget', String(subsection.subsectionStart));
                                          window.dispatchEvent(new CustomEvent('submit-section-selected', { detail: { sectionIndex: row.sectionIndex, subsectionStart: subsection.subsectionStart } }));
                                          navigate('/submit');
                                          if (onItemClick) onItemClick();
                                        }}
                                        className="w-full rounded-md px-2.5 py-1.5 text-left text-xs text-sidebar-accent-foreground transition-all duration-200 hover:bg-sidebar-primary hover:text-sidebar-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                                      >
                                        <div className="font-medium leading-snug">{subsection.title}</div>
                                        <div className="text-[11px] leading-snug">Q{subsection.questionRange}</div>
                                      </button>
                                    ))}
                                  </div>
                                </motion.div>
                              ) : null}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            <NavItem to="/my-submissions" icon={<FolderOpen />} label="My Submissions" onClick={onItemClick} />
            <NavItem to="/knowledge-hub" icon={<Library />} label="Knowledge Hub" onClick={onItemClick} />
          </NavSection>
          </div>

          <NavSection title="Governance">
            <NavItem to="/submissions" icon={<FolderOpen />} label="All Submissions" onClick={onItemClick} />
            <NavItem to="/review" icon={<ClipboardCheck />} label="Governance & Executive Oversight" onClick={onItemClick} />
            <NavItem to="/prioritize" icon={<ArrowUpDown />} label="Prioritization" onClick={onItemClick} />
          </NavSection>

          <NavSection title="Executive">
            <NavItem to="/portfolio" icon={<PieChart />} label="Portfolio" onClick={onItemClick} />
            <NavItem to="/budget" icon={<Wallet />} label="Budget Analysis" onClick={onItemClick} />
          </NavSection>

          <NavSection title="Resources">
            <NavItem to="/team" icon={<Users />} label="Team" onClick={onItemClick} />
            <NavItem to="/blueprint-knowledge-administration" icon={<BookOpenCheck />} label="Knowledge Administration" onClick={onItemClick} />
            <NavItem to="/settings" icon={<Settings />} label="Settings" onClick={onItemClick} />
          </NavSection>
        </nav>
      </div>

      {/* Footer - Fixed */}
      <div className="shrink-0 border-t border-sidebar-border/70 bg-black/5 p-4">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-full bg-sidebar-primary flex items-center justify-center text-sidebar-primary-foreground font-medium text-sm">
            {userName ? userName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() : 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">{userName || (userEmail ? 'Signed in' : 'Not signed in')}</p>
            <p className="text-xs text-sidebar-foreground truncate">{userEmail || 'No account connected'}</p>
          </div>
        </div>
        <Button
          className="mt-3 h-10 w-full justify-start rounded-xl border-sidebar-border/70 bg-white/10 text-sidebar-foreground shadow-none hover:bg-white/15 hover:text-sidebar-foreground"
          variant="outline"
          size="sm"
          disabled={isSharePointAuthInProgress}
          onClick={onSharePointAuthToggle}
        >
          {isSharePointAuthInProgress
            ? <LoaderCircle className="mr-2 size-4 animate-spin" />
            : isSharePointSignedIn
              ? <LogOut className="mr-2 size-4" />
              : <LogIn className="mr-2 size-4" />}
          {isSharePointAuthInProgress ? 'Connecting...' : isSharePointSignedIn ? 'Sign out' : 'Sign in to SharePoint'}
        </Button>
      </div>
    </div>
  );
};



export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { accounts, inProgress } = useMsal();
  const queryClient = useQueryClient();
  const isSharePointSignedIn = accounts.length > 0;
  const isSharePointAuthInProgress = inProgress !== InteractionStatus.None;
  const [knowledgeHubOpen, setKnowledgeHubOpen] = useState(false);
  const [copilotPanelOpen, setCopilotPanelOpen] = useState(false);
  const { data: user } = useUser();
  const userName = user?.fullName;
  const userEmail = user?.userPrincipalName;
  const location = useLocation();
  const mainContentRef = useRef<HTMLDivElement>(null);

  const isKnowledgeHubPage = location.pathname === '/knowledge-hub';
  const isHomePage = location.pathname === '/';

  useEffect(() => {
    if (mainContentRef.current) mainContentRef.current.scrollTop = 0;
  }, [location.pathname]);

  const handleSharePointAuthToggle = async (): Promise<void> => {
    try {
      if (isSharePointSignedIn) {
        await signOutFromSharePoint();
        queryClient.removeQueries({ queryKey: ['decisionFrameworkQuestions-list'] });
      } else {
        await signInToSharePoint();
        await queryClient.invalidateQueries({ queryKey: ['decisionFrameworkQuestions-list'] });
      }
    } catch (error: unknown) {
      toast.error(getSharePointErrorMessage(error));
    }
  };

  // Listen for custom event to open Knowledge Hub from submit page
  useEffect(() => {
    const handleOpenKnowledgeHub = () => {
      setKnowledgeHubOpen(true);
    };
    window.addEventListener('openKnowledgeHub', handleOpenKnowledgeHub);
    return () => window.removeEventListener('openKnowledgeHub', handleOpenKnowledgeHub);
  }, []);

  return (
    <>
      <div className="flex min-h-screen bg-background">
        {/* Desktop Sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border/70 bg-sidebar shadow-[8px_0_30px_-28px_rgba(15,35,55,0.6)] lg:flex">
          <SidebarContent
            userName={userName}
            userEmail={userEmail}
            isSharePointSignedIn={isSharePointSignedIn}
            isSharePointAuthInProgress={isSharePointAuthInProgress}
            onSharePointAuthToggle={() => { void handleSharePointAuthToggle(); }}
          />
        </aside>

        {/* Mobile Header & Sidebar */}
        <header className="fixed left-0 right-0 top-0 z-40 border-b border-sidebar-border/70 bg-sidebar shadow-sm lg:hidden">
          <div className="flex items-center justify-between p-3">
            <div className="flex min-w-0 items-center gap-2 px-1 py-1">
              <img src="/1772725410599-e91dadc8-d180-443c-84d9-20cfee0f72aa.png" alt="" aria-hidden="true" className="size-10 shrink-0 object-contain" />
              <p
                className="min-w-0 truncate text-lg font-bold leading-tight text-sidebar-foreground"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Tech Decision Framework
              </p>
            </div>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-xl text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-sidebar border-sidebar-border">
                <SidebarContent
                  onItemClick={() => setMobileOpen(false)}
                  userName={userName}
                  userEmail={userEmail}
                  isSharePointSignedIn={isSharePointSignedIn}
                  isSharePointAuthInProgress={isSharePointAuthInProgress}
                  onSharePointAuthToggle={() => { void handleSharePointAuthToggle(); }}
                />
              </SheetContent>
            </Sheet>
          </div>
        </header>

        {/* Main Content */}
        <main className="min-w-0 flex-1 lg:ml-64">
          <div ref={mainContentRef} className={cn(
            'overflow-y-auto bg-background pt-14 lg:pt-0',
            isHomePage ? 'h-screen' : 'h-[calc(100vh-3.5rem)] lg:h-screen',
          )}>
            <div className={cn('min-h-full', !isHomePage && 'pb-28')}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="min-h-full"
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className={cn(
              'pointer-events-none z-40 flex justify-end p-4 lg:p-6',
              isHomePage ? 'fixed bottom-0 right-0' : 'sticky bottom-0 bg-background',
            )}>
              <Button
                size="lg"
                className="pointer-events-auto h-14 rounded-full bg-primary px-4 text-primary-foreground shadow-xl hover:bg-primary"
                aria-label="Open Copilot chatbot"
                onClick={() => setCopilotPanelOpen(true)}
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary-foreground text-primary" aria-hidden="true">
                  <BotMessageSquare className="size-5" strokeWidth={2.4} />
                </span>
                <span className="hidden font-semibold sm:inline">Copilot</span>
              </Button>
            </div>
          </div>
        </main>

        {/* Knowledge Hub Dialog */}
        <CopilotPanel isOpen={copilotPanelOpen} onOpenChange={setCopilotPanelOpen} />

        <KnowledgeHubDialog open={knowledgeHubOpen} onOpenChange={setKnowledgeHubOpen} />
      </div>
    </>
  );
}
