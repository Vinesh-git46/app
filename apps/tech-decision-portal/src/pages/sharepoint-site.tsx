import { SharePointListData } from '@/components/sharepoint-list-data';

export default function SharePointSitePage() {
  return (
    <div className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">SharePoint Site Data</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Read-only records from the configured SharePoint lists.
        </p>
      </header>
      <SharePointListData />
    </div>
  );
}