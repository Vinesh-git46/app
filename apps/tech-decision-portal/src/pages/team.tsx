import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import {
  Search,
  Mail,
  Phone,
  MapPin,
  Building2,
  Users,
  UserCircle,
} from 'lucide-react';

const teamMembers = [
  {
    id: '1',
    name: 'Sarah Martinez',
    role: 'Technology Program Manager',
    department: 'Innovation Office',
    email: 'smartinez@example.gov',
    phone: '(555) 123-4567',
    location: 'HQ Building A',
    avatar: 'SM',
    expertise: ['Program Management', 'Strategic Planning', 'Stakeholder Engagement'],
  },
  {
    id: '2',
    name: 'David Kim',
    role: 'Innovation Lead',
    department: 'Research & Development',
    email: 'dkim@example.gov',
    phone: '(555) 234-5678',
    location: 'Technology Center',
    avatar: 'DK',
    expertise: ['Emerging Tech', 'Pilot Programs', 'Vendor Relations'],
  },
  {
    id: '3',
    name: 'Jennifer Thompson',
    role: 'Pilot Project Coordinator',
    department: 'Operations',
    email: 'jthompson@example.gov',
    phone: '(555) 345-6789',
    location: 'Field Operations',
    avatar: 'JT',
    expertise: ['Project Coordination', 'Field Testing', 'Data Collection'],
  },
  {
    id: '4',
    name: 'Michael Chen',
    role: 'Strategic Planning Analyst',
    department: 'Strategy Office',
    email: 'mchen@example.gov',
    phone: '(555) 456-7890',
    location: 'HQ Building B',
    avatar: 'MC',
    expertise: ['Data Analysis', 'Business Cases', 'ROI Modeling'],
  },
  {
    id: '5',
    name: 'Lisa Rodriguez',
    role: 'Change Management Specialist',
    department: 'Human Resources',
    email: 'lrodriguez@example.gov',
    phone: '(555) 567-8901',
    location: 'HQ Building A',
    avatar: 'LR',
    expertise: ['Change Management', 'Training', 'Communication'],
  },
  {
    id: '6',
    name: 'James Wilson',
    role: 'IT Architecture Lead',
    department: 'Information Technology',
    email: 'jwilson@example.gov',
    phone: '(555) 678-9012',
    location: 'Data Center',
    avatar: 'JW',
    expertise: ['System Integration', 'Security', 'Cloud Infrastructure'],
  },
];

export default function TeamPage() {
  const [search, setSearch] = useState('');

  const filteredMembers = teamMembers.filter(
    (member) =>
      member.name.toLowerCase().includes(search.toLowerCase()) ||
      member.role.toLowerCase().includes(search.toLowerCase()) ||
      member.department.toLowerCase().includes(search.toLowerCase()) ||
      member.expertise.some((e) => e.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Team Directory
          </h1>
          <p className="text-muted-foreground">Connect with technology initiative stakeholders</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Users className="size-3" />
            {teamMembers.length} Members
          </Badge>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, role, department, or expertise..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Team Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {filteredMembers.map((member, idx) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Card className="hover:shadow-md transition-shadow h-full">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="size-14 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-semibold text-lg">
                    {member.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg truncate">{member.name}</h3>
                    <p className="text-sm text-muted-foreground">{member.role}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <Building2 className="size-3" />
                      {member.department}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="size-4 text-muted-foreground" />
                    <a href={`mailto:${member.email}`} className="text-primary hover:underline truncate">
                      {member.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="size-4" />
                    {member.phone}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="size-4" />
                    {member.location}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {member.expertise.map((exp) => (
                    <Badge key={exp} variant="secondary" className="text-xs">
                      {exp}
                    </Badge>
                  ))}
                </div>

                <Button variant="outline" className="w-full mt-4" size="sm">
                  <Mail className="mr-2 size-4" />
                  Contact
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {filteredMembers.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <UserCircle className="size-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="font-semibold text-lg mb-2">No team members found</h3>
            <p className="text-muted-foreground">Try adjusting your search criteria</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
