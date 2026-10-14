import { useState } from 'react';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fallbackKnowledgeHubPrograms, fallbackGoals, fallbackCorridors, fallbackProjects } from '@/lib/fallback-data';

const technologyImages = [
  'https://res-dev.cdn.officeppe.net/m365content/publish/eb66f95d-1531-4ad3-9fcc-1bd3786585c5/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/607e56f0-ba0f-4d14-b44c-b872a078a89b/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/939c85cd-bb17-47e9-8af9-11e0e5ed890a/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/281ff4f9-bc7a-4ae6-9556-3d7e26580fd6/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/c442063b-5289-4ab9-b202-09583f9c5ecf/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/92efe385-2d23-4f2b-bf95-dae580203b6a/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/5f24dfb3-ac19-4c5f-9d7b-ca6177d906eb/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/cd634421-cce1-4f89-9d9c-d7948ef01c59/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/13d4b153-168c-4d1b-b302-6d36b4356965/thumbnails/large.jpg',
  'https://res-dev.cdn.officeppe.net/m365content/publish/19a06fc9-ff5a-4563-a478-7235e6d0d919/thumbnails/large.jpg',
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

interface KnowledgeHubDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KnowledgeHubDialog({ open, onOpenChange }: KnowledgeHubDialogProps) {
  const [search, setSearch] = useState('');
  const programs = fallbackKnowledgeHubPrograms;
  const goals = fallbackGoals;
  const corridors = fallbackCorridors;
  const projects = fallbackProjects;

  const filteredPrograms = programs.filter(
    (p) => p.programname.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredGoals = goals.filter(
    (g) => g.goalname.toLowerCase().includes(search.toLowerCase()) ||
      g.description?.toLowerCase().includes(search.toLowerCase())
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
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.role.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTemplates = mockTemplates.filter(
    (t) => t.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[85vh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="p-4 pb-3 border-b shrink-0 bg-gradient-to-r from-primary/10 to-primary/5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary flex items-center justify-center">
              <BookOpen className="size-5 text-primary-foreground" />
            </div>
            <div>
              <DialogTitle className="text-xl">Knowledge Hub</DialogTitle>
              <DialogDescription>
                Search technologies, programs, contacts, and templates
              </DialogDescription>
            </div>
          </div>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search technologies, programs, contacts, templates..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              className="pl-9 h-10"
              autoFocus
            />
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs defaultValue="programs" className="h-full flex flex-col">
            <div className="px-4 pt-2 shrink-0">
              <TabsList className="grid w-full grid-cols-5 h-9">
                <TabsTrigger value="programs" className="gap-1.5 text-xs">
                  <Layers className="size-3.5" />
                  Programs
                </TabsTrigger>
                <TabsTrigger value="goals" className="gap-1.5 text-xs">
                  <Target className="size-3.5" />
                  Goals
                </TabsTrigger>
                <TabsTrigger value="pilots" className="gap-1.5 text-xs">
                  <Beaker className="size-3.5" />
                  Pilots
                </TabsTrigger>
                <TabsTrigger value="contacts" className="gap-1.5 text-xs">
                  <Users className="size-3.5" />
                  Contacts
                </TabsTrigger>
                <TabsTrigger value="templates" className="gap-1.5 text-xs">
                  <FileText className="size-3.5" />
                  Templates
                </TabsTrigger>
              </TabsList>
            </div>

            <ScrollArea className="flex-1 px-4 pb-4 overflow-y-auto" style={{ maxHeight: 'calc(85vh - 180px)' }}>
              {/* Programs Tab */}
              <TabsContent value="programs" className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">
                  {filteredPrograms.length} program{filteredPrograms.length !== 1 ? 's' : ''}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredPrograms.map((program, idx) => (
                    <motion.div
                      key={program.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                    >
                      <Card className="overflow-hidden hover:shadow-md transition-shadow h-full">
                        <div className="aspect-video relative overflow-hidden">
                          <img
                            src={technologyImages[idx % technologyImages.length]}
                            alt={program.programname}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                          <Badge className="absolute bottom-2 left-2 bg-white/90 text-foreground text-xs">
                            Active
                          </Badge>
                        </div>
                        <CardContent className="p-3">
                          <h4 className="font-semibold text-sm mb-1 line-clamp-1">{program.programname}</h4>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {program.description || 'Transportation program supporting technology initiatives.'}
                          </p>
                          <Button variant="link" className="p-0 h-auto mt-2 text-xs text-primary">
                            Learn more <ExternalLink className="ml-1 size-3" />
                          </Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              {/* Goals Tab */}
              <TabsContent value="goals" className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">
                  {filteredGoals.length} goal{filteredGoals.length !== 1 ? 's' : ''}
                </p>
                <div className="space-y-2">
                  {filteredGoals.map((goal, idx) => (
                    <motion.div
                      key={goal.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                    >
                      <Card className="hover:shadow-sm transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="size-10 rounded-lg bg-chart-1/10 flex items-center justify-center shrink-0">
                              <Target className="size-5 text-chart-1" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-sm">{goal.goalname}</h4>
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                                {goal.description || 'Strategic organizational goal.'}
                              </p>
                            </div>
                            <Badge variant="outline" className="text-xs shrink-0">Active</Badge>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              {/* Pilots Tab */}
              <TabsContent value="pilots" className="mt-3 space-y-4">
                {/* Corridors */}
                <div>
                  <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                    <MapPin className="size-4 text-chart-2" />
                    Pilot Corridors ({filteredCorridors.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredCorridors.map((corridor, idx) => (
                      <motion.div
                        key={corridor.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.03 }}
                      >
                        <Card className="hover:shadow-sm transition-shadow">
                          <CardContent className="p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <div className="size-8 rounded-md bg-chart-2/10 flex items-center justify-center">
                                <MapPin className="size-4 text-chart-2" />
                              </div>
                              <h5 className="font-medium text-sm line-clamp-1">{corridor.pilotcorridorname}</h5>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {corridor.description || 'Corridor for pilot testing.'}
                            </p>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Projects */}
                <div>
                  <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                    <Beaker className="size-4 text-chart-3" />
                    Active Pilot Projects ({filteredProjects.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {filteredProjects.map((project, idx) => (
                      <motion.div
                        key={project.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.03 }}
                      >
                        <Card className="hover:shadow-sm transition-shadow">
                          <CardContent className="p-3">
                            <div className="flex items-center gap-2 mb-1.5">
                              <div className="size-8 rounded-md bg-chart-3/10 flex items-center justify-center">
                                <Beaker className="size-4 text-chart-3" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h5 className="font-medium text-sm line-clamp-1">{project.pilotprojectname}</h5>
                                <Badge className="bg-chart-3 text-white text-[10px] mt-0.5">Active</Badge>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {project.description || 'Pilot project evaluating technology.'}
                            </p>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* Contacts Tab */}
              <TabsContent value="contacts" className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">
                  {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {filteredContacts.map((contact, idx) => (
                    <motion.div
                      key={contact.email}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                    >
                      <Card className="hover:shadow-sm transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="font-semibold text-primary text-sm">
                                {contact.name.split(' ').map((n) => n[0]).join('')}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-sm">{contact.name}</h4>
                              <p className="text-xs text-muted-foreground">{contact.role}</p>
                              <div className="flex flex-col gap-0.5 mt-2">
                                <a
                                  href={`mailto:${contact.email}`}
                                  className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                                >
                                  <Mail className="size-3" />
                                  {contact.email}
                                </a>
                                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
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
              <TabsContent value="templates" className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">
                  {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''}
                </p>
                <div className="space-y-2">
                  {filteredTemplates.map((template, idx) => (
                    <motion.div
                      key={template.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                    >
                      <Card className="hover:shadow-sm transition-shadow">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="size-9 rounded-lg bg-muted flex items-center justify-center">
                              <FileText className="size-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-sm">{template.name}</h4>
                              <p className="text-xs text-muted-foreground">
                                {template.type} • {template.size}
                              </p>
                            </div>
                            <Button variant="outline" size="sm" className="h-8 text-xs">
                              <Download className="mr-1.5 size-3" />
                              Download
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
