import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { useUserContext, roleLabels } from '@/lib/user-context';
import {
  Home,
  FileEdit,
  BookOpen,
  Settings,
  Layers,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { UserRoleKey } from '@/generated/models/user-model';

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles?: UserRoleKey[];
}

const mainNavItems: NavItem[] = [
  { title: 'Dashboard', href: '/', icon: Home },
  { title: 'New Submission', href: '/submit', icon: FileEdit },
  { title: 'Blueprint Documents', href: '/blueprint-knowledge-administration', icon: BookOpen },
  { title: 'Team Directory', href: '/team', icon: Users },
  { title: 'Settings', href: '/settings', icon: Settings },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentRole, setCurrentRole } = useUserContext();

  const handleNewSubmissionClick = (e: React.MouseEvent) => {
    e.preventDefault();
    sessionStorage.setItem('clearNewSubmission', 'true');
    navigate('/submit');
  };

  const filterByRole = (items: NavItem[]) =>
    items.filter((item) => !item.roles || item.roles.includes(currentRole));

  const renderNavGroup = (items: NavItem[], label?: string) => {
    const filteredItems = filterByRole(items);
    if (filteredItems.length === 0) return null;

    return (
      <SidebarGroup>
        {label && <SidebarGroupLabel className="text-sidebar-foreground/60 uppercase text-xs tracking-wider">{label}</SidebarGroupLabel>}
        <SidebarGroupContent>
          <SidebarMenu>
            {filteredItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={location.pathname === item.href}
                  className={cn(
                    'transition-all duration-200',
                    location.pathname === item.href && 'bg-sidebar-accent text-sidebar-accent-foreground'
                  )}
                >
                  {item.href === '/submit' ? (
                    <a href="/submit" onClick={handleNewSubmissionClick}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </a>
                  ) : (
                    <Link to={item.href}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  };

  return (
    <Sidebar className="border-r-0">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Layers className="size-5 text-sidebar-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sidebar-foreground tracking-tight">TransportTech</span>
            <span className="text-xs text-sidebar-foreground/60">Decision Framework</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="custom-scrollbar">
        {renderNavGroup(mainNavItems, 'Menu')}
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="space-y-3">
          <div className="text-xs text-sidebar-foreground/60 uppercase tracking-wider">View As</div>
          <Select value={currentRole} onValueChange={(value) => setCurrentRole(value as UserRoleKey)}>
            <SelectTrigger className="bg-sidebar-accent border-sidebar-border text-sidebar-foreground h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="RoleKey0">{roleLabels.RoleKey0}</SelectItem>
              <SelectItem value="RoleKey1">{roleLabels.RoleKey1}</SelectItem>
              <SelectItem value="RoleKey2">{roleLabels.RoleKey2}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
