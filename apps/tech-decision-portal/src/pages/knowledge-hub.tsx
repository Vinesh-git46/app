import { useState } from 'react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import {
  Search,
  BookOpen,
  Target,
  MapPin,
  Beaker,
  ExternalLink,
  Download,
  FileText,
  Users,
  Mail,
  Phone,
  Layers,
  FolderOpen,
  Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fallbackKnowledgeHubPrograms, fallbackGoals, fallbackCorridors, fallbackProjects } from '@/lib/fallback-data';

const technologyImages = [
  'https://res-dev.cdn.officeppe.net/m365content/publish/eb66f95d-1531-4ad3-9fcc-1bd3786585c5/thumbnails/large.jpg', // Autonomous Vehicles - Hydrogen-powered car
  'https://res-dev.cdn.officeppe.net/m365content/publish/607e56f0-ba0f-4d14-b44c-b872a078a89b/thumbnails/large.jpg', // Smart Traffic Signals - Traffic light
  'https://res-dev.cdn.officeppe.net/m365content/publish/939c85cd-bb17-47e9-8af9-11e0e5ed890a/thumbnails/large.jpg', // Electric Bus Fleet - EV charger
  'https://res-dev.cdn.officeppe.net/m365content/publish/281ff4f9-bc7a-4ae6-9556-3d7e26580fd6/thumbnails/large.jpg', // Bike Sharing - Bicycle
  'https://res-dev.cdn.officeppe.net/m365content/publish/c442063b-5289-4ab9-b202-09583f9c5ecf/thumbnails/large.jpg', // C-V2X - Highway view from car
  'https://res-dev.cdn.officeppe.net/m365content/publish/92efe385-2d23-4f2b-bf95-dae580203b6a/thumbnails/large.jpg', // Broadband - Fiber optic network
  'https://res-dev.cdn.officeppe.net/m365content/publish/5f24dfb3-ac19-4c5f-9d7b-ca6177d906eb/thumbnails/large.jpg', // Traffic Signal Maintenance - Cell towers
  'https://res-dev.cdn.officeppe.net/m365content/publish/cd634421-cce1-4f89-9d9c-d7948ef01c59/thumbnails/large.jpg', // ITS Operations - Truck on highway
  'https://res-dev.cdn.officeppe.net/m365content/publish/13d4b153-168c-4d1b-b302-6d36b4356965/thumbnails/large.jpg', // SigOps - Street view
  'https://res-dev.cdn.officeppe.net/m365content/publish/19a06fc9-ff5a-4563-a478-7235e6d0d919/thumbnails/large.jpg', // Commercial Model - Shipping containers
];

const mockContacts = [
  { name: 'Sarah Martinez', role: 'Technology Program Manager', email: 'smartinez@example.gov', phone: '(555) 123-4567' },
  { name: 'David Kim', role: 'Innovation Lead', email: 'dkim@example.gov', phone: '(555) 234-5678' },
  { name: 'Jennifer Thompson', role: 'Pilot Project Coordinator', email: 'jthompson@example.gov', phone: '(555) 345-6789' },
  { name: 'Michael Chen', role: 'Strategic Planning Analyst', email: 'mchen@example.gov', phone: '(555) 456-7890' },
];

const mockTemplates = [
  { name: 'Problem Statement Template', type: 'Word', size: '45 KB' },
  { name: 'Cost-Benefit Analysis Worksheet', type: 'Excel', size: '128 KB' },
  { name: 'Risk Assessment Matrix', type: 'Excel', size: '85 KB' },
  { name: 'Pilot Planning Guide', type: 'PDF', size: '2.4 MB' },
  { name: 'Change Management Template', type: 'Word', size: '67 KB' },
  { name: 'Implementation Checklist', type: 'PDF', size: '890 KB' },
];

type KnowledgeDocument = {
  name: string;
  format: string;
  summary: string;
  url: string;
};

const knowledgeLibraryUrl =
  'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Shared%20Documents/Forms/AllItems.aspx?id=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Knowledge%20base&viewid=74b682eb%2Ddd31%2D49e4%2D8d45%2Db2161c1fe5eb&newTargetListUrl=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents&viewpath=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FForms%2FAllItems%2Easpx';

// TODO: Connect these legacy Shared Documents links through a separately verified document-library API.

const knowledgeDocuments: KnowledgeDocument[] = [
  {
    name: 'Decision_Framework_Filled.xlsx',
    format: 'Excel',
    summary: 'Completed decision framework workbook used as a reference for assessment responses.',
    url: 'https://arcadiso365.sharepoint.com/:x:/r/teams/BusinessIntelligenceData/Shared%20Documents/Blueprint%20Knowledge%20base/Decision_Framework_Filled.xlsx?d=wfce7c9a55d8642fca578d829cd9600fa&csf=1&web=1&e=qlYpqK',
  },
  {
    name: 'GDOT_Organizational_Chart_Excel.xlsx',
    format: 'Excel',
    summary: 'Organizational structure reference for GDOT governance and readiness reviews.',
    url: 'https://arcadiso365.sharepoint.com/:x:/r/teams/BusinessIntelligenceData/_layouts/15/Doc.aspx?sourcedoc=%7B5F333B39-B5C8-439F-ADCD-E2F5E78B32B3%7D&file=GDOT_Organizational_Chart_Excel.xlsx&action=default&mobileredirect=true',
  },
  {
    name: 'Joint agency Big Data.docx',
    format: 'Word',
    summary: 'Joint agency document covering big data considerations and collaboration context.',
    url: 'https://www.dot.ga.gov/GDOT/Pages/BigData.aspx',
  },
  {
    name: 'Roadmap digital delivery document.pdf',
    format: 'PDF',
    summary: 'Digital delivery roadmap reference for technology implementation planning.',
    url: 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Shared%20Documents/Forms/AllItems.aspx?viewid=74b682eb%2Ddd31%2D49e4%2D8d45%2Db2161c1fe5eb&newTargetListUrl=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents&viewpath=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FForms%2FAllItems%2Easpx&id=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Knowledge%20base%2FRoadmap%20digital%20delivery%20document%2Epdf&parent=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Knowledge%20base',
  },
  {
    name: 'Software Usage.xlsx',
    format: 'Excel',
    summary: 'Software usage workbook supporting portfolio and technology review decisions.',
    url: 'https://arcadiso365.sharepoint.com/:x:/r/teams/BusinessIntelligenceData/_layouts/15/Doc.aspx?sourcedoc=%7B55E89FD7-39B5-4BB2-84A4-5C5755982D80%7D&file=Software%20Usage.xlsx&action=default&mobileredirect=true',
  },
  {
    name: 'GDOT CV2X Roadmap',
    format: 'Roadmap',
    summary: 'GDOT connected vehicle roadmap reference for CV2X planning and technology alignment.',
    url: 'https://arcadiso365.sharepoint.com/teams/BusinessIntelligenceData/Shared%20Documents/Forms/AllItems.aspx?viewid=74b682eb%2Ddd31%2D49e4%2D8d45%2Db2161c1fe5eb&newTargetListUrl=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents&viewpath=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FForms%2FAllItems%2Easpx&id=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Knowledge%20base%2FGDOT%20Programs%2FGDOT%20CV2X%20Roadmap%2Epdf&parent=%2Fteams%2FBusinessIntelligenceData%2FShared%20Documents%2FBlueprint%20Knowledge%20base%2FGDOT%20Programs',
  },
  {
    name: 'GDOT Broadband',
    format: 'ArcGIS Hub',
    summary: 'GDOT statewide broadband network operations hub for broadband planning and program reference.',
    url: 'https://statewidebroadbandnetworkoperations-gdot.hub.arcgis.com/',
  },
  {
    name: 'National Usecases',
    format: 'PDF',
    summary: 'ITS America national use case library for transportation technology examples and implementation reference.',
    url: 'https://itsa.org/wp-content/uploads/2025/06/ITSA-Use-Case-Library-2025-COPY.pdf',
  },
  {
    name: 'Joint Agency Data Acquisition and Management Program',
    format: 'SharePoint',
    summary: 'Joint agency data acquisition and management program reference for cross-agency coordination and data planning.',
    url: 'https://teams.public.onecdn.static.microsoft/evergreen-assets/safelinks/2/atp-safelinks.html',
  },
];

type KnowledgeGoal = {
  id: string;
  goalname: string;
  description: string;
  url: string;
};

const gdotStrategicGoals: KnowledgeGoal[] = [
  {
    id: 'streamline-processes',
    goalname: 'Streamline Processes',
    description: 'Improve access to opportunities for small businesses.',
    url: 'https://www.dot.ga.gov/GDOT/Pages/AboutGDOT.aspx',
  },
  {
    id: 'performance-management',
    goalname: 'Utilize Performance-based Management, Innovation, & P3',
    description: "Deliver GDOT's mission responsibly and more efficiently.",
    url: 'https://www.dot.ga.gov/GDOT/Pages/AboutGDOT.aspx',
  },
  {
    id: 'multimodal-development',
    goalname: 'Provide Multimodal Transportation Development',
    description: 'Advance infrastructure innovation throughout Georgia.',
    url: 'https://www.dot.ga.gov/GDOT/Pages/AboutGDOT.aspx',
  },
  {
    id: 'safety-first',
    goalname: "Put Georgians' Safety First",
    description: 'Improve safety through innovation & technology.',
    url: 'https://www.dot.ga.gov/GDOT/Pages/AboutGDOT.aspx',
  },
];



export default function KnowledgeHubPage() {
  const [search, setSearch] = useState('');
  const programs = fallbackKnowledgeHubPrograms;
  const goals = gdotStrategicGoals;
  const corridors = fallbackCorridors;
  const projects = fallbackProjects;

  const filteredPrograms = programs.filter(
    (p) => p.programname.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredGoals = goals.filter(
    (g: KnowledgeGoal) => g.goalname.toLowerCase().includes(search.toLowerCase()) ||
      g.description.toLowerCase().includes(search.toLowerCase())
  );

  const filteredCorridors = corridors.filter(
    (c) => c.pilotcorridorname.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredProjects = projects.filter(
    (p) => p.pilotprojectname.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredContacts = mockContacts.filter(
    (c: { name: string; role: string }) => c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.role.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTemplates = mockTemplates.filter(
    (t: { name: string }) => t.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredDocuments = knowledgeDocuments.filter(
    (document: KnowledgeDocument) =>
      document.name.toLowerCase().includes(search.toLowerCase()) ||
      document.format.toLowerCase().includes(search.toLowerCase()) ||
      document.summary.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-primary p-8 text-primary-foreground shadow-lg">
        <div className="absolute inset-y-0 right-0 w-1/3 bg-accent" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 h-3 w-full bg-sidebar-accent" aria-hidden="true" />
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 inline-flex rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
            GDOT Knowledge Base
          </div>
          <h1 className="mb-3 text-3xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Knowledge Hub
          </h1>
          <p className="mb-6 text-primary-foreground">
            Explore existing technologies, programs, contacts, and templates to avoid redundant investments
            and leverage existing resources.
          </p>
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-foreground" />
            <Input
              placeholder="Search technologies, programs, contacts, templates..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              className="h-12 border-sidebar-accent bg-card pl-10 text-card-foreground placeholder:text-muted-foreground shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Document Library */}
      <Card className="border-l-4 border-l-primary shadow-sm">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <FolderOpen className="size-5 text-foreground" />
              Blueprint Knowledge Base Documents
            </CardTitle>
            <CardDescription>
              Access key GDOT reference documents below.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredDocuments.map((document: KnowledgeDocument, idx: number) => (
              <motion.div
                key={document.name}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, ease: 'easeOut' as const }}
              >
                <Card className="h-full bg-card text-card-foreground transition-shadow hover:shadow-md">
                  <CardContent className="flex h-full flex-col gap-4 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <FileText className="size-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-semibold leading-snug">{document.name}</h3>
                        <Badge variant="secondary" className="mt-2">
                          {document.format}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{document.summary}</p>
                    <div className="mt-auto">
                      <Button asChild variant="outline" size="sm" className="w-full">
                        <a href={document.url} target="_blank" rel="noreferrer">
                          View
                          <BookOpen className="ml-2 size-4" />
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs defaultValue="programs" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 h-auto p-1">
          <TabsTrigger value="programs" className="gap-2">
            <Layers className="size-4" />
            Programs
          </TabsTrigger>
          <TabsTrigger value="goals" className="gap-2">
            <Target className="size-4" />
            Strategic Goals
          </TabsTrigger>
          <TabsTrigger value="pilots" className="gap-2">
            <Beaker className="size-4" />
            Pilot Sites
          </TabsTrigger>
          <TabsTrigger value="contacts" className="gap-2">
            <Users className="size-4" />
            Contacts
          </TabsTrigger>
          <TabsTrigger value="templates" className="gap-2">
            <FileText className="size-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        {/* Programs Tab */}
        <TabsContent value="programs" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground">
              {filteredPrograms.length} transportation program{filteredPrograms.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="data-grid">
            {filteredPrograms.map((program, idx: number) => (
              <motion.div
                key={program.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="knowledge-card h-full">
                  <div className="aspect-video relative overflow-hidden">
                    <img
                      src={technologyImages[idx % technologyImages.length]}
                      alt={program.programname}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <Badge className="absolute bottom-3 left-3 bg-white/90 text-foreground">
                      Active Program
                    </Badge>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-2">{program.programname}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {program.description || 'Transportation program supporting technology initiatives.'}
                    </p>
                    <Button variant="link" className="p-0 h-auto mt-3 text-primary">
                      Learn more <ExternalLink className="ml-1 size-3" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        {/* Strategic Goals Tab */}
        <TabsContent value="goals" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground">
              {filteredGoals.length} strategic goal{filteredGoals.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="grid gap-4">
            {filteredGoals.map((goal, idx: number) => (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="size-12 rounded-xl bg-chart-1/10 flex items-center justify-center shrink-0">
                        <Target className="size-6 text-chart-1" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{goal.goalname}</h3>
                        <p className="text-muted-foreground mt-1">
                          {goal.description}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge variant="outline">Active</Badge>
                        <Button asChild variant="outline" size="sm">
                          <a href={goal.url} target="_blank" rel="noreferrer">
                            Learn more
                            <ExternalLink className="ml-2 size-4" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        {/* Pilots Tab */}
        <TabsContent value="pilots" className="space-y-6">
          {/* Corridors */}
          <div>
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <MapPin className="size-5 text-chart-2" />
              Pilot Corridors
            </h3>
            <div className="data-grid">
              {filteredCorridors.map((corridor, idx: number) => (
                <motion.div
                  key={corridor.id}


                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="knowledge-card">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="size-10 rounded-lg bg-chart-2/10 flex items-center justify-center">
                          <MapPin className="size-5 text-chart-2" />
                        </div>
                        <div>
                          <h4 className="font-semibold">{corridor.pilotcorridorname}</h4>
                          <Badge variant="outline" className="text-xs mt-1">
                            Available for Pilots
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {corridor.description || 'Transportation corridor designated for pilot testing.'}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Projects */}
          <div>
            <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
              <Beaker className="size-5 text-chart-3" />
              Active Pilot Projects
            </h3>
            <div className="data-grid">
              {filteredProjects.map((project, idx: number) => (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card className="knowledge-card">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="size-10 rounded-lg bg-chart-3/10 flex items-center justify-center">
                          <Beaker className="size-5 text-chart-3" />
                        </div>
                        <div>
                          <h4 className="font-semibold">{project.pilotprojectname}</h4>
                          <Badge className="bg-chart-3 text-white text-xs mt-1">
                            Active
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {project.description || 'Pilot project evaluating transportation technology.'}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Contacts Tab */}
        <TabsContent value="contacts" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground">
              {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredContacts.map((contact: { name: string; role: string; email: string; phone: string }, idx: number) => (
              <motion.div
                key={contact.email}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="font-semibold text-primary">
                          {contact.name.split(' ').map((n) => n[0]).join('')}
                        </span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold">{contact.name}</h4>
                        <p className="text-sm text-muted-foreground">{contact.role}</p>
                        <div className="flex flex-col gap-1 mt-3">
                          <a
                            href={`mailto:${contact.email}`}
                            className="flex items-center gap-2 text-sm text-primary hover:underline"
                          >
                            <Mail className="size-3" />
                            {contact.email}
                          </a>
                          <span className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="size-3" />
                            {contact.phone}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground">
              {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} available
            </p>
          </div>
          <div className="grid gap-3">
            {filteredTemplates.map((template: { name: string; type: string; size: string }, idx: number) => (
              <motion.div
                key={template.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="size-10 rounded-lg bg-muted flex items-center justify-center">
                        <FileText className="size-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">{template.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {template.type} • {template.size}
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        <Download className="mr-2 size-4" />
                        Download
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
