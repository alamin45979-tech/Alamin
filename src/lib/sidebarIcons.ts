import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeftRight,
  Award,
  Banknote,
  BarChart3,
  Bell,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calculator,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarOff,
  CalendarRange,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  IdCard,
  Layers,
  MessageSquare,
  MoreHorizontal,
  Network,
  Pencil,
  Receipt,
  RefreshCw,
  Settings,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SquarePen,
  Tags,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
  Wrench,
} from 'lucide-react';

export const SIDEBAR_GROUP_ICONS: Record<string, LucideIcon> = {
  'grp-master-settings': Settings,
  'grp-students': GraduationCap,
  'grp-hr': UsersRound,
  'grp-exams': Award,
  'grp-fees': Calculator,
  'grp-accounts': Wallet,
  'grp-routine': CalendarClock,
  'grp-layout': FileText,
  'grp-messages': Bell,
  'grp-admin': ShieldCheck,
};

export const SIDEBAR_ITEM_ICONS: Record<string, LucideIcon> = {
  // Master Settings
  'nav-calendar': Calendar,
  'nav-institute-setup': Building2,
  'nav-institute-profile': SlidersHorizontal,
  'nav-startup': Sparkles,
  'nav-class-setup': Network,
  'nav-class-mapping': Network,
  'nav-subject-setup': BookOpen,
  'nav-subjects': BookOpen,
  'nav-subject-configure': Wrench,
  'nav-fourth-subject': BookmarkCheck,
  'nav-fourth-subject-assign': UserCheck,
  'nav-irregular-subject': Layers,
  'nav-irregular-assign': ClipboardCheck,
  'nav-irregular-update': SquarePen,
  'nav-general-config': Settings2,

  // Student Management
  'nav-stu-enroll': UserPlus,
  'nav-stu-list': Users,
  'nav-stu-att': CalendarCheck,
  'nav-stu-att-rep': Bookmark,
  'nav-stu-leave': CalendarOff,
  'nav-stu-promo': RefreshCw,

  // Human Resource
  'nav-hr-enroll': UserPlus,
  'nav-hr-assign': UserCheck,
  'nav-hr-att': Clock,
  'nav-hr-payroll': Banknote,

  // Exam & Result
  'nav-exam-setup': Pencil,
  'nav-exam-marks': BarChart3,
  'nav-exam-reports': FileText,

  // Fees Management
  'nav-fee-setup': Tags,
  'nav-fee-collect': Receipt,

  // General Accounts
  'nav-acc-voucher': ArrowLeftRight,
  'nav-acc-reports': TrendingUp,

  // Routine Management
  'nav-routine-class': CalendarRange,

  // Layout & Certificate
  'nav-layout-cards': IdCard,

  // Message & Notification
  'nav-msg-sms': MessageSquare,

  // User & Portal
  'nav-portal-users': UserCog,
  'nav-online-adm': FileSpreadsheet,
  'nav-subscription': CreditCard,
};

export function getSidebarGroupIcon(groupId: string): LucideIcon {
  return SIDEBAR_GROUP_ICONS[groupId] || Layers;
}

export function getSidebarItemIcon(itemId: string): LucideIcon {
  return SIDEBAR_ITEM_ICONS[itemId] || MoreHorizontal;
}
