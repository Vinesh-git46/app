import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Clock3,
  Layers3,
  TrendingUp,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useLiveDecisionFrameworkQuestions } from '@/hooks/use-live-decision-framework-questions';
import { getAssessmentAnswer } from '@/lib/assessment-analytics';
import type { DecisionFrameworkQuestions } from '@/generated/models';


export default function HomePage() {
  const navigate = useNavigate();
  const {
    data: assessments = [],
    isPending: isAssessmentsPending,
    isError: isAssessmentsError,
    error: assessmentsError,
  } = useLiveDecisionFrameworkQuestions();
  const pilotCount = assessments.filter((record: DecisionFrameworkQuestions) =>
    /^pilot\b/i.test(getAssessmentAnswer(record, 'field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment')),
  ).length;
  const fullDeploymentCount = assessments.filter((record: DecisionFrameworkQuestions) =>
    /^full\s+deployment\b/i.test(getAssessmentAnswer(record, 'field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment')),
  ).length;
  const submissionCount = isAssessmentsPending ? '...' : isAssessmentsError ? '—' : String(assessments.length);
  const pilotCountLabel = isAssessmentsPending ? '...' : isAssessmentsError ? '—' : String(pilotCount);
  const fullDeploymentCountLabel = isAssessmentsPending ? '...' : isAssessmentsError ? '—' : String(fullDeploymentCount);

  return (
    <div className="min-h-full bg-background text-foreground">
      <section className="home-hero relative isolate overflow-hidden gradient-hero text-foreground">
        <div className="pointer-events-none absolute -right-36 -top-40 size-[30rem] rounded-full border border-primary/5" aria-hidden="true" />
        <div className="home-hero-content relative mx-auto max-w-7xl px-5 py-10 sm:px-8 md:py-12 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' as const }}
            className="home-hero-grid grid items-center gap-10 lg:gap-16"
          >
            <div className="home-hero-copy min-w-0">
              <div className="home-hero-brand mb-6 inline-flex items-center gap-2 rounded-full border border-primary/10 bg-white/80 px-3.5 py-1.5 text-sm font-bold text-primary shadow-sm">
                <span className="size-2 rounded-full bg-secondary" aria-hidden="true" />
                GDOT Blueprint
              </div>
              <div className="home-hero-accent mb-5 h-1 w-14 rounded-full bg-accent" />
              <h1 className="mb-5 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
                Decision Framework for
                <span className="mt-1 block text-primary">Transportation Technologies</span>
              </h1>
              <p className="mb-8 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                Explore, pilot, and implement transportation technologies through a guided evaluation process.
              </p>
              <div className="home-hero-actions mb-6 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className="h-12 min-w-52 rounded-xl px-6 shadow-md shadow-primary/15 transition-transform hover:-translate-y-0.5" onClick={() => navigate('/submit')}>
                  View previous ideas
                  <ArrowRight className="ml-2 size-4" />
                </Button>
                <Button size="lg" variant="outline" className="h-12 min-w-52 rounded-xl border-primary/20 bg-white/80 px-6 text-primary shadow-sm transition-colors hover:bg-primary/5 hover:text-primary" onClick={() => navigate('/submit-new-idea')}>
                  Submit a new idea
                </Button>
              </div>
              <button
                type="button"
                className="home-hero-knowledge mb-8 inline-flex items-center gap-2 rounded-md text-sm font-semibold text-primary transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
                onClick={() => navigate('/knowledge-hub')}
              >
                Knowledge Hub
                <ArrowRight className="size-4" />
              </button>
              <div className="home-hero-stats grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex min-h-24 items-center gap-3 rounded-2xl border border-primary/10 bg-white/90 px-4 py-4 shadow-[0_12px_30px_-24px_rgba(4,85,148,0.5)]">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Layers3 className="size-5" />
                  </span>
                  <div>
                    <div className="text-2xl font-bold leading-none text-foreground">{submissionCount}</div>
                    <div className="mt-1 text-xs font-medium text-muted-foreground">Submissions</div>
                  </div>
                </div>
                <div className="flex min-h-24 items-center gap-3 rounded-2xl border border-accent/30 bg-white/90 px-4 py-4 shadow-[0_12px_30px_-24px_rgba(4,85,148,0.5)]">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-amber-700">
                    <Clock3 className="size-5" />
                  </span>
                  <div>
                    <div className="text-2xl font-bold leading-none text-foreground">{pilotCountLabel}</div>
                    <div className="mt-1 text-xs font-medium text-muted-foreground">Pilot proposals</div>
                  </div>
                </div>
                <div className="flex min-h-24 items-center gap-3 rounded-2xl border border-secondary/15 bg-white/90 px-4 py-4 shadow-[0_12px_30px_-24px_rgba(4,85,148,0.5)]">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                    <TrendingUp className="size-5" />
                  </span>
                  <div>
                    <div className="text-2xl font-bold leading-none text-foreground">{fullDeploymentCountLabel}</div>
                    <div className="mt-1 text-xs font-medium text-muted-foreground">Full deployment</div>
                  </div>
                </div>
              </div>
              {isAssessmentsError ? (
                <p role="alert" className="mt-4 max-w-2xl text-sm text-destructive">
                  {assessmentsError instanceof Error ? assessmentsError.message : 'Unable to load submission counts.'}
                </p>
              ) : null}
            </div>

            <div className="home-hero-framework mx-auto mt-2 w-full max-w-[520px] rounded-[1.75rem] border border-primary/10 bg-white/90 p-3 shadow-[0_28px_70px_-34px_rgba(4,85,148,0.38)] backdrop-blur-sm sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-primary px-5 py-4 text-sm font-bold text-primary-foreground">
                <span>Decision Framework</span>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white/90">IDEA TO DELIVERY</span>
              </div>
              <img
                src="/blueprint-pathway.png"
                alt="Decision framework process: Request, Scoping, Synopsis, Funding Approval and Programming, and Delivery"
                className="w-full rounded-xl"
              />
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
