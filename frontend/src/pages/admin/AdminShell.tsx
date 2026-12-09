import React from 'react';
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
} from 'lucide-react';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';

const adminNav: SidebarNavItem[] = [
  { to: '/admin/dashboard', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/admin/teachers', label: 'Teacher IDs', icon: <UserCheck className="w-4 h-4" /> },
  { to: '/admin/permissions', label: 'Teacher Permissions', icon: <Shield className="w-4 h-4" /> },
  { to: '/admin/courses', label: 'Courses & Modules', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/admin/portfolio', label: 'Video Portfolio', icon: <Film className="w-4 h-4" /> },
  { to: '/admin/students', label: 'Students', icon: <Users className="w-4 h-4" /> },
  { to: '/admin/enrollments', label: 'Enrollments', icon: <Layers className="w-4 h-4" /> },
  { to: '/admin/assignments', label: 'Assignments', icon: <ClipboardList className="w-4 h-4" /> },
  { to: '/admin/payments', label: 'Payments & Refunds', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/admin/certificates', label: 'Certificates', icon: <Award className="w-4 h-4" /> },
  { to: '/admin/inquiries', label: 'Service Inquiries', icon: <MessageSquare className="w-4 h-4" /> },
  { to: '/admin/settings', label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
];

export const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DashboardLayout
    title="Super Admin Panel"
    subtitle="Creative Editor Academy"
    navItems={adminNav}
    badgeText="SUPER ADMIN"
  >
    {children}
  </DashboardLayout>
);
