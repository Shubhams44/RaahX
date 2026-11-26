import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  FileCheck2,
  CalendarClock,
  Megaphone,
  BarChart3,
  Settings,
  UserCircle,
  FileText,
  GraduationCap,
  ClipboardCheck
} from 'lucide-react';

export const ROLE_HOME = {
  admin: '/admin',
  student: '/student',
  company: '/company',
  faculty: '/faculty'
};

export const ROLE_NAV_ITEMS = {
  admin: [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Students', to: '/admin/students', icon: GraduationCap },
    { label: 'Faculty', to: '/admin/faculty', icon: Users },
    { label: 'Companies', to: '/admin/companies', icon: Building2 },
    { label: 'Jobs', to: '/admin/jobs', icon: Briefcase },
    { label: 'Applications', to: '/admin/applications', icon: FileCheck2 },
    { label: 'Interviews', to: '/admin/interviews', icon: CalendarClock },
    { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
    { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
    { label: 'Institution Setup', to: '/admin/institution', icon: Settings }
  ],
  student: [
    { label: 'Overview', to: '/student', icon: LayoutDashboard, end: true },
    { label: 'My Profile', to: '/student/profile', icon: UserCircle },
    { label: 'Browse Jobs', to: '/student/jobs', icon: Briefcase },
    { label: 'My Applications', to: '/student/applications', icon: FileCheck2 },
    { label: 'My Interviews', to: '/student/interviews', icon: CalendarClock },
    { label: 'Resume & Analyzer', to: '/student/resume', icon: FileText },
    { label: 'Aptitude & Readiness', to: '/student/aptitude', icon: ClipboardCheck }
  ],
  company: [
    { label: 'Overview', to: '/company', icon: LayoutDashboard, end: true },
    { label: 'Company Profile', to: '/company/profile', icon: Building2 },
    { label: 'Manage Jobs', to: '/company/jobs', icon: Briefcase },
    { label: 'Applicants', to: '/company/applicants', icon: Users },
    { label: 'Interviews & Offers', to: '/company/interviews', icon: CalendarClock }
  ],
  faculty: [
    { label: 'Overview', to: '/faculty', icon: LayoutDashboard, end: true },
    { label: 'Assigned Students', to: '/faculty/students', icon: GraduationCap },
    { label: 'Performance & Scores', to: '/faculty/performance', icon: ClipboardCheck }
  ]
};

