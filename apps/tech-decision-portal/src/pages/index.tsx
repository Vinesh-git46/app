import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  Lightbulb,
  Plus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

type PathwayOption = {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  className: string;
  features: string[];
  action: string;
  badge?: string;
  badgeVariant: 'default' | 'secondary' | 'outline';
};

type QuickStat = {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  trend: string;
};

type RecentInitiative = {
  name: string;
  status: string;
  category: string;
};

const pathwayOptions: PathwayOption[] = [
  {
    id: 'check-existing',
    title: 'Check Existing Initiatives',
    description: 'Search the knowledge base to find existing solutions that might meet your needs.',
    icon: Search,
    className: 'border-l-4 border-l-primary',
    features: ['Search existing technologies', 'View active pilots', 'Find similar initiatives'],
    action: '/knowledge-hub',
    badge: 'Recommended first',
    badgeVariant: 'default',
  },
  {
    id: 'add-new',
    title: 'Add a New Initiative',
    description: 'Submit a new technology or initiative proposal for review and approval.',
    icon: Plus,
    className: 'border-l-4 border-l-accent-foreground',
    features: ['Guided submission wizard', 'Strategic alignment mapping', 'Risk assessment integration'],
    action: '/submit',
    badgeVariant: 'secondary',
  },
  {
    id: 'explore-learn',
    title: 'Explore & Learn',
    description: 'Browse the Knowledge Hub to understand technologies and best practices.',
    icon: BookOpen,
    className: 'border-l-4 border-l-secondary-foreground',
    features: ['Technology documentation', 'Framework guidelines', 'Implementation best practices'],
    action: '/knowledge-hub',
    badge: 'Knowledge Hub',
    badgeVariant: 'outline',
  },
];

const quickStats: QuickStat[] = [
  { label: 'Active Pilots', value: '12', icon: Clock, trend: '+3 this month' },
  { label: 'Technologies', value: '47', icon: Layers, trend: '8 pending review' },
  { label: 'Success Rate', value: '89%', icon: TrendingUp, trend: 'From pilot to production' },
];

const recentInitiatives: RecentInitiative[] = [
  { name: 'AI Document Processing', status: 'In Pilot', category: 'AI/ML' },
  { name: 'Cloud Data Warehouse', status: 'Approved', category: 'Data' },
  { name: 'DevOps Automation Suite', status: 'Under Review', category: 'Infrastructure' },
];

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-full bg-background text-foreground">
      <section className="relative overflow-hidden gradient-hero text-foreground">
        <div className="absolute inset-0 grid-pattern" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' as const }}
            className="text-center lg:text-left"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm font-medium shadow-sm">
              <Sparkles className="size-4" />
              <span>GDOT Blueprint</span>
            </div>
            <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
              Decision Framework for
              <span className="block text-foreground">Transportation Technologies</span>
            </h1>
            <p className="mx-auto mb-8 max-w-2xl text-lg text-foreground lg:mx-0">
              A standardized framework for exploring, piloting, and implementing transportation technologies. Turn ideas into funding-ready plans with a guided evaluation process.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-6 lg:justify-start">
              {quickStats.map((stat: QuickStat, index: number) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + index * 0.1, ease: 'easeOut' as const }}
                    className={cn('flex items-center gap-3 rounded-xl border px-5 py-3 shadow-sm', index === 0 && 'bg-primary text-primary-foreground', index === 1 && 'bg-accent text-accent-foreground', index === 2 && 'bg-secondary text-secondary-foreground') }
                  >
                    <Icon className="size-5" />
                    <div className="text-left">
                      <div className="text-2xl font-bold">{stat.value}</div>
                      <div className="text-xs">{stat.label}</div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.5, ease: 'easeOut' as const }}
            className="rounded-2xl border bg-card text-card-foreground p-5 shadow-xl"
          >
            <div className="mb-4 rounded-xl bg-accent text-accent-foreground px-4 py-3 text-sm font-semibold">
              Blueprint pathway
            </div>
            <div className="space-y-3">
              {[
                { emoji: '📝', title: 'REQUEST', text: 'Identify the problem, need, or opportunity.' },
                { emoji: '🎯', title: 'SCOPING', text: 'Define the solution scope and analysis pathway.' },
                { emoji: '⚖️', title: 'SYNOPSIS', text: 'Assess potential programmatic solution options.' },
                { emoji: '💰', title: 'FUNDING APPROVAL', text: 'Obtain leadership approval and programme funding.' },
                { emoji: '🚀', title: 'DELIVERY', text: 'Execute the pilot or full deployment.' },
              ].map((step: { emoji: string; title: string; text: string }, index: number) => (
                <div key={step.title}>
                  <div className={cn('rounded-xl border bg-card text-card-foreground p-4 shadow-sm', index === 0 && 'border-l-4 border-l-primary', index === 1 && 'border-l-4 border-l-chart-4', index === 2 && 'border-l-4 border-l-chart-3', index === 3 && 'border-l-4 border-l-chart-5', index === 4 && 'border-l-4 border-l-chart-2')}>
                    <div className="flex items-start gap-3">
                      <span className="text-2xl" aria-hidden="true">{step.emoji}</span>
                      <div>
                        <h3 className="font-bold tracking-tight">{step.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                      </div>
                    </div>
                  </div>
                  {index < 4 ? (
                    <div className="flex justify-center py-2 text-2xl font-bold text-foreground" aria-hidden="true">
                      ↓
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, ease: 'easeOut' as const }}
          className="mb-12"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
              <Target className="size-5" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Choose Your Path</h2>
              <p className="text-muted-foreground">Select the option that best fits your needs.</p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {pathwayOptions.map((option: PathwayOption, index: number) => {
              const Icon = option.icon;
              return (
                <motion.div
                  key={option.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.1, ease: 'easeOut' as const }}
                >
                  <Card
                    className={cn('group h-full cursor-pointer transition-all duration-300 hover:shadow-lg', option.className)}
                    onClick={() => navigate(option.action)}
                  >
                    <CardHeader className="pb-4">
                      <div className="mb-3 flex items-start justify-between">
                        <div className={cn('flex size-14 items-center justify-center rounded-2xl text-primary-foreground shadow-sm', option.id === 'check-existing' && 'bg-primary', option.id === 'add-new' && 'bg-accent text-accent-foreground', option.id === 'explore-learn' && 'bg-secondary text-secondary-foreground')}>
                          <Icon className="size-7" />
                        </div>
                        {option.badge ? <Badge variant={option.badgeVariant}>{option.badge}</Badge> : null}
                      </div>
                      <CardTitle className="text-xl">{option.title}</CardTitle>
                      <CardDescription>{option.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ul className="mb-6 space-y-2">
                        {option.features.map((feature: string) => (
                          <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="size-4 shrink-0 text-foreground" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <Button variant="ghost" className="w-full justify-between">
                        Get Started
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </motion.section>

        <Separator className="my-12" />

        <div className="grid gap-8 md:grid-cols-2">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6, ease: 'easeOut' as const }}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Lightbulb className="size-5 text-foreground" />
                  <CardTitle className="text-lg">Recent Initiatives</CardTitle>
                </div>
                <CardDescription>Latest submissions in the pipeline.</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {recentInitiatives.map((initiative: RecentInitiative) => (
                    <li key={initiative.name} className="flex items-center justify-between rounded-lg bg-muted text-muted-foreground p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{initiative.name}</p>
                        <p className="text-xs">{initiative.category}</p>
                      </div>
                      <Badge variant={initiative.status === 'Approved' ? 'default' : 'secondary'}>{initiative.status}</Badge>
                    </li>
                  ))}
                </ul>
                <Button variant="ghost" className="mt-4 w-full" onClick={() => navigate('/submissions')}>
                  View All Submissions
                  <ChevronRight className="ml-1 size-4" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7, ease: 'easeOut' as const }}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Target className="size-5 text-foreground" />
                  <CardTitle className="text-lg">Submission Process</CardTitle>
                </div>
                <CardDescription>How your initiative gets evaluated.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { step: '1', title: 'Submit', desc: 'Complete the guided wizard' },
                    { step: '2', title: 'Review', desc: 'Governance team evaluation' },
                    { step: '3', title: 'Prioritize', desc: 'Strategic alignment scoring' },
                    { step: '4', title: 'Pilot', desc: 'Test in controlled environment' },
                    { step: '5', title: 'Deploy', desc: 'Full production rollout' },
                  ].map((item: { step: string; title: string; desc: string }) => (
                    <div key={item.step} className="flex items-center gap-4">
                      <div className="flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground text-sm font-bold">{item.step}</div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, ease: 'easeOut' as const }} className="mt-12">
          <div className="relative overflow-hidden rounded-2xl bg-primary text-primary-foreground border p-8 shadow-lg">
            <div className="relative flex flex-col items-center justify-between gap-6 md:flex-row">
              <div>
                <h3 className="mb-2 text-2xl font-bold">Ready to Transform?</h3>
                <p className="text-primary-foreground">Start your technology initiative journey today. The guided process makes it easy.</p>
              </div>
              <Button
                size="lg"
                variant="secondary"
                className="shrink-0"
                onClick={() => {
                  sessionStorage.setItem('clearNewSubmission', 'true');
                  navigate('/submit');
                }}
              >
                Start New Submission
                <ArrowRight className="ml-2 size-4" />
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
