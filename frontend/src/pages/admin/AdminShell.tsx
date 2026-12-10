import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCheck,
  Users,
  BookOpen,
  Film,
  ClipboardList,
  CreditCard,
  Award,
  MessageSquare,
  Shield,
  Settings,
  Layers,
  Plus,
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { adminPath } from '../../lib/adminConfig';

const adminNav: SidebarNavItem[] = [
  { to: adminPath('/dashboard'), label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: adminPath('/teachers'), label: 'Teacher IDs', icon: <UserCheck className="w-4 h-4" /> },
  { to: adminPath('/permissions'), label: 'Teacher Permissions', icon: <Shield className="w-4 h-4" /> },
  { to: adminPath('/courses'), label: 'Courses & Modules', icon: <BookOpen className="w-4 h-4" /> },
  { to: adminPath('/portfolio'), label: 'Video Portfolio', icon: <Film className="w-4 h-4" /> },
  { to: adminPath('/students'), label: 'Students', icon: <Users className="w-4 h-4" /> },
  { to: adminPath('/enrollments'), label: 'Enrollments', icon: <Layers className="w-4 h-4" /> },
  { to: adminPath('/assignments'), label: 'Assignments', icon: <ClipboardList className="w-4 h-4" /> },
  { to: adminPath('/payments'), label: 'Payments & Refunds', icon: <CreditCard className="w-4 h-4" /> },
  { to: adminPath('/certificates'), label: 'Certificates', icon: <Award className="w-4 h-4" /> },
  { to: adminPath('/inquiries'), label: 'Service Inquiries', icon: <MessageSquare className="w-4 h-4" /> },
  { to: adminPath('/settings'), label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
];

export const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DashboardLayout
    title="Super Admin HQ"
    subtitle="Creative Editor Academy"
    navItems={adminNav}
    badgeText="EXECUTIVE ADMIN"
    headerActions={
      <Link to={adminPath('/teachers/create')} className="btn-primary py-1.5 px-3.5 text-xs">
        <Plus className="w-3.5 h-3.5" /> New Teacher ID
      </Link>
    }
  >
    {children}
  </DashboardLayout>
);
