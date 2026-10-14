import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider as JotaiProvider } from 'jotai';
import { initialize } from '@microsoft/power-apps/app';

import Layout from '@/pages/_layout';
import { queryClient } from '@/lib/query-client';
import { Toaster } from '@/components/ui/sonner';
import ErrorBoundary from '@/components/system/error-boundary';
import HomePage from '@/pages/index';
import SubmitPage from '@/pages/submit';
import SubmissionConfirmationPage from '@/pages/submission-confirmation';
import MySubmissionsPage from '@/pages/my-submissions';
import BlueprintDocumentsPage from '@/pages/blueprint-documents';
import KnowledgeHubPage from '@/pages/knowledge-hub';
import SubmissionsPage from '@/pages/submissions';
import ReviewPage from '@/pages/review';
import PrioritizePage from '@/pages/prioritize';
import PortfolioPage from '@/pages/portfolio';
import BudgetPage from '@/pages/budget';
import BlueprintKnowledgeAdministrationPage from '@/pages/blueprint-knowledge-administration';
import SharePointUpdateTestPage from '@/pages/sharepoint-update-test';
import TeamPage from '@/pages/team';
import SettingsPage from '@/pages/settings';
import NotFoundPage from '@/pages/not-found';

function App() {
  useEffect(() => {
    void initialize();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary resetQueryCache>
        <JotaiProvider>
          <Toaster richColors />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="submit" element={<SubmitPage />} />
                <Route path="submission-confirmation" element={<SubmissionConfirmationPage />} />
                <Route path="my-submissions" element={<MySubmissionsPage />} />
                <Route path="blueprint-documents" element={<BlueprintDocumentsPage />} />
                <Route path="knowledge-hub" element={<KnowledgeHubPage />} />
                <Route path="submissions" element={<SubmissionsPage />} />
                <Route path="review" element={<ReviewPage />} />
                <Route path="prioritize" element={<PrioritizePage />} />
                <Route path="portfolio" element={<PortfolioPage />} />
                <Route path="budget" element={<BudgetPage />} />
                <Route path="blueprint-knowledge-administration" element={<BlueprintKnowledgeAdministrationPage />} />
                <Route path="sharepoint-update-test" element={<SharePointUpdateTestPage />} />
                <Route path="team" element={<TeamPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </JotaiProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

export default App;
