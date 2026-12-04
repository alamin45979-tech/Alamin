import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Bell,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Home,
  KeyRound,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ALL_PORTAL_MODULES, DEFAULT_ROLE_PERMISSIONS, SIDEBAR_SECTIONS } from '../lib/defaults';
import { getSidebarGroupIcon, getSidebarItemIcon } from '../lib/sidebarIcons';
import {
  LanguageToggle,
  MODULE_LABEL_BN,
  SIDEBAR_GROUP_BN,
  SIDEBAR_ITEM_BN,
  SIDEBAR_SECTION_BN,
  useLanguage,
} from '../lib/i18n';
import { getExamSetup } from '../services/examService';
import { getAccountsSetup, getFeeConfig } from '../services/financeService';
import { getAcademicConfig, listInstituteMembers } from '../services/portalService';
import { getHrAssignments, getHrDirectory, getRolePermissions } from '../services/hrService';
import {
  getAttendanceMonthSummary,
  loadAllStudents,
  makeMonthId,
} from '../services/studentService';
import {
  getAdmissionConfig,
  getLayoutConfig,
  getRoutineConfig,
  getSmsConfig,
} from '../services/utilitiesService';
import type {
  AcademicMasterPayload,
  AccountsSetupPayload,
  AdmissionConfigPayload,
  AttendanceDailyTotal,
  CalendarPayload,
  ClassMappingsPayload,
  ExamSetupPayload,
  FeeConfigPayload,
  HrAssignmentsPayload,
  Institute,
  InstituteMember,
  InstituteStats,
  LayoutConfigPayload,
  MemberRole,
  PermissionLevel,
  PermissionModuleKey,
  RolePermissionsPayload,
  RoutineConfigPayload,
  ScreenId,
  SidebarNavItem,
  SmsConfigPayload,
  StaffMemberRecord,
  StudentRecord,
  SubjectsPayload,
} from '../types/portal';
import { AccountsManager } from './AccountsManager';
import { AttendanceManager } from './AttendanceManager';
import { ExamMarksManager } from './ExamMarksManager';
import { ExamReportsManager } from './ExamReportsManager';
import { ExamSetupManager } from './ExamSetupManager';
import { FeesManager } from './FeesManager';
import { HrOperationsManager } from './HrOperationsManager';
import { HrStaffManager } from './HrStaffManager';
import { InstituteDashboard } from './InstituteDashboard';
import { InstituteHome } from './InstituteHome';
import { MasterSettings } from './MasterSettings';
import { PortalUsersAndRoles } from './PortalUsersAndRoles';
import { RoutineAndLayoutManager } from './RoutineAndLayoutManager';
import { SmsAndAdmissionManager } from './SmsAndAdmissionManager';
import { StudentDirectory } from './StudentDirectory';
import { StudentEnrollment } from './StudentEnrollment';

interface PortalWorkspaceProps {
  institute: Institute;
  currentUid: string;
  currentEmail: string;
  currentDisplayName?: string;
  currentRole: MemberRole | 'superadmin';
  isSupportMode: boolean;
  onExitSupportMode: () => void;
  onSignOut: () => Promise<void>;
  onInstitutePatched: (patch: Partial<Institute>) => void;
}

export const PortalWorkspace: React.FC<PortalWorkspaceProps> = ({
  institute,
  currentUid,
  currentEmail,
  currentDisplayName,
  currentRole,
  isSupportMode,
  onExitSupportMode,
  onSignOut,
  onInstitutePatched,
}) => {
  const { tx } = useLanguage();
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [comingSoonLabel, setComingSoonLabel] = useState<{ label: string; phase?: string }>({
    label: '',
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const headerActionsRef = useRef<HTMLDivElement | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'grp-master-settings': true,
    'nav-institute-setup': true,
    'nav-class-setup': true,
    'nav-subject-setup': true,
    'nav-fourth-subject': false,
    'nav-irregular-subject': false,
    'grp-students': true,
    'grp-hr': true,
    'grp-exams': true,
    'grp-fees': true,
    'grp-accounts': true,
    'grp-routine': true,
    'grp-layout': true,
    'grp-messages': true,
    'grp-admin': true,
  });

  const [loadingConfigs, setLoadingConfigs] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);
  const [masterConfig, setMasterConfig] = useState<AcademicMasterPayload | null>(null);
  const [mappingsConfig, setMappingsConfig] = useState<ClassMappingsPayload | null>(null);
  const [subjectsConfig, setSubjectsConfig] = useState<SubjectsPayload | null>(null);
  const [calendarConfig, setCalendarConfig] = useState<CalendarPayload | null>(null);
  const [examSetup, setExamSetup] = useState<ExamSetupPayload | null>(null);
  const [feeConfig, setFeeConfig] = useState<FeeConfigPayload | null>(null);
  const [accountsSetup, setAccountsSetup] = useState<AccountsSetupPayload | null>(null);
  const [routineConfig, setRoutineConfig] = useState<RoutineConfigPayload | null>(null);
  const [layoutConfig, setLayoutConfig] = useState<LayoutConfigPayload | null>(null);
  const [smsConfig, setSmsConfig] = useState<SmsConfigPayload | null>(null);
  const [admissionConfig, setAdmissionConfig] = useState<AdmissionConfigPayload | null>(null);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceDailyTotal | null>(null);
  const [staff, setStaff] = useState<StaffMemberRecord[]>([]);
  const [hrAssignments, setHrAssignments] = useState<HrAssignmentsPayload>({
    classTeachers: [],
    subjectTeachers: [],
  });
  const [rolePermissions, setRolePermissions] = useState<RolePermissionsPayload>(
    DEFAULT_ROLE_PERMISSIONS
  );

  const [members, setMembers] = useState<InstituteMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const isSuspendedBlocked = institute.status === 'suspended' && !isSupportMode;
  const isAdminOrSupport = isSupportMode || currentRole === 'superadmin' || currentRole === 'admin';

  const getTodayStr = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  };

  const resolvePermFrom = useCallback(
    (perms: RolePermissionsPayload, key: PermissionModuleKey): PermissionLevel => {
      if (isAdminOrSupport) return 'edit';
      return perms.matrix[currentRole as 'teacher' | 'accountant' | 'staff']?.[key] || 'none';
    },
    [isAdminOrSupport, currentRole]
  );

  const getModulePerm = useCallback(
    (key: PermissionModuleKey): PermissionLevel => resolvePermFrom(rolePermissions, key),
    [resolvePermFrom, rolePermissions]
  );

  const loadWorkspaceData = useCallback(
    async (isManualRefresh = false) => {
      if (isSuspendedBlocked) {
        setLoadingConfigs(false);
        return;
      }
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoadingConfigs(true);
      }
      setConfigError(null);
      const todayStr = getTodayStr();
      try {
        const [
          m,
          map,
          sub,
          cal,
          hrDir,
          hrAssign,
          perms,
          exSetup,
          fCfg,
          accCfg,
          rtCfg,
          layCfg,
          smsCfg,
          admCfg,
        ] = await Promise.all([
          getAcademicConfig<AcademicMasterPayload>(institute.id, 'master'),
          getAcademicConfig<ClassMappingsPayload>(institute.id, 'mappings'),
          getAcademicConfig<SubjectsPayload>(institute.id, 'subjects'),
          getAcademicConfig<CalendarPayload>(institute.id, 'calendar'),
          getHrDirectory(institute.id),
          getHrAssignments(institute.id),
          getRolePermissions(institute.id),
          getExamSetup(institute.id, institute.instituteType),
          getFeeConfig(institute.id, institute.instituteType),
          getAccountsSetup(institute.id),
          getRoutineConfig(institute.id),
          getLayoutConfig(institute.id),
          getSmsConfig(institute.id),
          getAdmissionConfig(institute.id, institute.instituteType),
        ]);

        const canReadStudents =
          resolvePermFrom(perms, 'students') !== 'none' ||
          resolvePermFrom(perms, 'exams') !== 'none' ||
          resolvePermFrom(perms, 'fees') !== 'none' ||
          resolvePermFrom(perms, 'settings') !== 'none';
        const canReadAtt = resolvePermFrom(perms, 'attendance') !== 'none';

        const [stuRes, attSum] = await Promise.all([
          canReadStudents
            ? loadAllStudents(institute.id)
            : Promise.resolve({ students: [] as StudentRecord[], index: { registries: [] } }),
          canReadAtt
            ? getAttendanceMonthSummary(institute.id, makeMonthId(todayStr))
            : Promise.resolve(null),
        ]);

        setMasterConfig(m);
        setMappingsConfig(map);
        setSubjectsConfig(sub);
        setCalendarConfig(cal);
        setExamSetup(exSetup);
        setFeeConfig(fCfg);
        setAccountsSetup(accCfg);
        setRoutineConfig(rtCfg);
        setLayoutConfig(layCfg);
        setSmsConfig(smsCfg);
        setAdmissionConfig(admCfg);
        setStaff(hrDir.staff);
        setHrAssignments(hrAssign);
        setRolePermissions(perms);
        setStudents(stuRes.students);
        setTodayAttendance(attSum?.dailyTotals?.[todayStr] || null);
      } catch (err) {
        setConfigError(err instanceof Error ? err.message : 'Unable to load institute configuration.');
      } finally {
        setLoadingConfigs(false);
        setRefreshing(false);
      }
    },
    [institute.id, institute.instituteType, isSuspendedBlocked, resolvePermFrom]
  );

  useEffect(() => {
    void loadWorkspaceData(false);
  }, [loadWorkspaceData]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        headerActionsRef.current &&
        !headerActionsRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const loadMembers = useCallback(async () => {
    if (isSuspendedBlocked || !isAdminOrSupport) return;
    setLoadingMembers(true);
    try {
      const list = await listInstituteMembers(institute.id);
      setMembers(list);
    } catch {
      setMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  }, [institute.id, isSuspendedBlocked, isAdminOrSupport]);

  useEffect(() => {
    if (activeScreen === 'portal-users') {
      void loadMembers();
    }
  }, [activeScreen, loadMembers]);

  const handleStudentsUpdated = (nextStudents: StudentRecord[], nextStats: InstituteStats) => {
    setStudents(nextStudents);
    onInstitutePatched({ stats: nextStats });
  };

  const handleStaffUpdated = (nextStaff: StaffMemberRecord[], nextStats: InstituteStats) => {
    setStaff(nextStaff);
    onInstitutePatched({ stats: nextStats });
  };

  const handleAttendanceSaved = async (savedDate: string) => {
    const todayStr = getTodayStr();
    if (savedDate === todayStr) {
      const attSum = await getAttendanceMonthSummary(institute.id, makeMonthId(todayStr));
      setTodayAttendance(attSum?.dailyTotals?.[todayStr] || null);
    }
  };

  const handleExamSetupUpdated = (nextSetup: ExamSetupPayload, nextStats: InstituteStats) => {
    setExamSetup(nextSetup);
    onInstitutePatched({ stats: nextStats });
  };

  const handleFeeConfigUpdated = (nextCfg: FeeConfigPayload, nextStats: InstituteStats) => {
    setFeeConfig(nextCfg);
    onInstitutePatched({ stats: nextStats });
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectNav = (screen: ScreenId, label: string, phase?: string) => {
    setActiveScreen(screen);
    if (screen === 'coming-soon') {
      setComingSoonLabel({ label, phase });
    }
    setSidebarOpen(false);
  };

  const canViewScreen = (screen: ScreenId): boolean => {
    if (
      screen === 'home' ||
      screen === 'dashboard' ||
      screen === 'view-profile' ||
      screen === 'help-subscription' ||
      screen === 'coming-soon'
    ) {
      return true;
    }
    if (screen === 'portal-users') return isAdminOrSupport;
    if (screen.startsWith('ms-')) return getModulePerm('settings') !== 'none';
    if (screen.startsWith('stu-')) return getModulePerm('students') !== 'none';
    if (screen.startsWith('att-')) return getModulePerm('attendance') !== 'none';
    if (screen === 'hr-payroll') return getModulePerm('payroll') !== 'none';
    if (screen.startsWith('hr-')) return getModulePerm('hr') !== 'none';
    if (screen.startsWith('exam-')) return getModulePerm('exams') !== 'none';
    if (screen.startsWith('fee-')) return getModulePerm('fees') !== 'none';
    if (screen.startsWith('acc-')) return getModulePerm('accounts') !== 'none';
    if (screen === 'routine-manage') {
      return isAdminOrSupport || getModulePerm('exams') !== 'none' || getModulePerm('settings') !== 'none';
    }
    if (screen === 'layout-cards' || screen === 'msg-sms' || screen === 'adm-online') {
      return isAdminOrSupport || getModulePerm('students') !== 'none';
    }
    return true;
  };

  const portalNotifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; screen: ScreenId }> = [];
    const todayStr = getTodayStr();
    const todayMs = new Date(`${todayStr}T00:00:00`).getTime();

    if (calendarConfig?.holidays) {
      const upcoming = calendarConfig.holidays
        .filter((h) => {
          const diffDays = Math.ceil((new Date(`${h.date}T00:00:00`).getTime() - todayMs) / 86400000);
          return diffDays >= 0 && diffDays <= 14;
        })
        .slice(0, 2);
      for (const h of upcoming) {
        items.push({
          id: `hol-${h.id}`,
          title: h.title,
          detail: tx(
            `${h.type} scheduled on ${h.date}`,
            `${h.date} তারিখে নির্ধারিত`
          ),
          screen: 'home',
        });
      }
    }

    if (institute.stats.activeStudents > 0 && (!todayAttendance || todayAttendance.totalMarked === 0)) {
      items.push({
        id: `att-${todayStr}`,
        title: tx("Today's Attendance Pending", 'আজকের হাজিরা এখনো নেওয়া হয়নি'),
        detail: tx(
          `${institute.stats.activeStudents} active students have not been marked today.`,
          `আজ ${institute.stats.activeStudents} জন সক্রিয় শিক্ষার্থীর হাজিরা নেওয়া হয়নি।`
        ),
        screen: 'att-take',
      });
    }

    if (institute.smsBalanceMasking + institute.smsBalanceNonMasking < 50) {
      items.push({
        id: 'sms-low',
        title: tx('Low SMS Balance', 'এসএমএস ব্যালেন্স কম'),
        detail: tx(
          `Masking: ${institute.smsBalanceMasking} · Non-masking: ${institute.smsBalanceNonMasking}`,
          `মাস্কিং: ${institute.smsBalanceMasking} · নন-মাস্কিং: ${institute.smsBalanceNonMasking}`
        ),
        screen: 'msg-sms',
      });
    }

    if (admissionConfig?.admissionOpen) {
      items.push({
        id: 'adm-open',
        title: tx('Online Admission Open', 'অনলাইন ভর্তি চালু রয়েছে'),
        detail: tx(
          `Active intake for session ${admissionConfig.academicYear}`,
          `শিক্ষাবর্ষ ${admissionConfig.academicYear}-এর আবেদন চলছে`
        ),
        screen: 'adm-online',
      });
    }

    if (institute.subscriptionExpiresAt) {
      const daysLeft = Math.ceil(
        (new Date(`${institute.subscriptionExpiresAt}T00:00:00`).getTime() - todayMs) / 86400000
      );
      if (Number.isFinite(daysLeft) && daysLeft <= 30) {
        items.push({
          id: 'sub-expiry',
          title:
            daysLeft < 0
              ? tx('Subscription Expired', 'সাবস্ক্রিপশনের মেয়াদ শেষ')
              : tx(`Plan Renews in ${daysLeft} Days`, `${daysLeft} দিনের মধ্যে মেয়াদ শেষ হবে`),
          detail: tx(
            `${institute.planName} · Valid until ${institute.subscriptionExpiresAt}`,
            `${institute.planName} · মেয়াদ ${institute.subscriptionExpiresAt}`
          ),
          screen: 'help-subscription',
        });
      }
    }

    return items.filter((item) => canViewScreen(item.screen));
  }, [
    admissionConfig,
    calendarConfig,
    institute.planName,
    institute.smsBalanceMasking,
    institute.smsBalanceNonMasking,
    institute.stats.activeStudents,
    institute.subscriptionExpiresAt,
    todayAttendance,
    tx,
  ]);

  const unreadNotifCount = portalNotifications.filter((n) => !readNotifIds.includes(n.id)).length;
  const matchedHrStaff = useMemo(() => {
    const cleanEmail = currentEmail.trim().toLowerCase();
    if (cleanEmail) {
      const byEmail = staff.find((s) => s.email && s.email.trim().toLowerCase() === cleanEmail);
      if (byEmail) return byEmail;
    }
    if (currentRole === 'admin' || currentRole === 'superadmin' || isSupportMode) {
      const headSet = new Set(['principal', 'headmaster', 'head teacher', 'muhtamim', 'acting principal']);
      const byHeadRole = staff.find((s) => headSet.has(s.designation.trim().toLowerCase()));
      if (byHeadRole) return byHeadRole;
      const targetName = (currentDisplayName || institute.principalName || '').trim().toLowerCase();
      if (targetName) {
        return staff.find((s) => s.name.trim().toLowerCase() === targetName) || null;
      }
    }
    return null;
  }, [staff, currentEmail, currentRole, isSupportMode, currentDisplayName, institute.principalName]);

  const resolvedDisplayName =
    matchedHrStaff?.name ||
    currentDisplayName ||
    (isSupportMode ? tx('Super Admin', 'সুপার অ্যাডমিন') : institute.principalName || institute.name);
  const resolvedProfilePhotoUrl =
    matchedHrStaff?.photoDataUrl ||
    (currentRole === 'admin' || currentRole === 'superadmin' || isSupportMode
      ? institute.principalPhotoUrl
      : '') ||
    '';
  const resolvedInitials =
    resolvedDisplayName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || institute.logoInitials;

  if (isSuspendedBlocked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 text-center shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <Ban className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            {tx('Portal Access Suspended', 'পোর্টাল অ্যাক্সেস স্থগিত রয়েছে')}
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            {tx(
              `Access for ${institute.name} (Code: ${institute.code}) is currently paused. Please contact your software administrator to renew or reactivate your subscription.`,
              `${institute.name} (কোড: ${institute.code})-এর পোর্টাল অ্যাক্সেস সাময়িকভাবে বন্ধ রয়েছে। পুনরায় চালু করতে আপনার সফটওয়্যার অ্যাডমিনের সাথে যোগাযোগ করুন।`
            )}
          </p>
          <div className="mt-5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
            {tx('Plan:', 'প্যাকেজ:')} <strong>{institute.planName}</strong> ·{' '}
            {tx('Expiry:', 'মেয়াদ:')}{' '}
            <span className="font-mono-num">{institute.subscriptionExpiresAt}</span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-6 w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
          >
            {tx('Sign Out', 'লগআউট করুন')}
          </button>
        </div>
      </div>
    );
  }

  const screenTitleMap: Record<ScreenId, string> = {
    home: tx('Home', 'হোম'),
    dashboard: tx('Dashboard', 'ড্যাশবোর্ড'),
    'ms-class-mapping': tx(
      'Master Settings / Class Setup / Mapping',
      'মাস্টার সেটিংস / শ্রেণি সেটআপ / ম্যাপিং'
    ),
    'ms-subjects': tx(
      'Master Settings / Subject Setup / Subjects',
      'মাস্টার সেটিংস / বিষয় সেটআপ / বিষয়সমূহ'
    ),
    'ms-subject-configure': tx(
      'Master Settings / Subject Setup / Configure',
      'মাস্টার সেটিংস / বিষয় সেটআপ / কনফিগার'
    ),
    'ms-fourth-subject-assign': tx(
      'Master Settings / Subject Setup / 4th Subject / Assign',
      'মাস্টার সেটিংস / বিষয় সেটআপ / ৪র্থ বিষয় / নির্ধারণ'
    ),
    'ms-irregular-assign': tx(
      'Master Settings / Subject Setup / Irregular Subject Assign / Assign',
      'মাস্টার সেটিংস / বিষয় সেটআপ / অনিয়মিত বিষয় / নির্ধারণ'
    ),
    'ms-irregular-update': tx(
      'Master Settings / Subject Setup / Irregular Subject Assign / Update',
      'মাস্টার সেটিংস / বিষয় সেটআপ / অনিয়মিত বিষয় / আপডেট'
    ),
    'ms-academic-calendar': tx('Master Settings / Academic Calendar', 'মাস্টার সেটিংস / একাডেমিক ক্যালেন্ডার'),
    'ms-institute-profile': tx(
      'Master Settings / Institute Setup / Basic Setup',
      'মাস্টার সেটিংস / প্রতিষ্ঠান সেটআপ / বেসিক সেটআপ'
    ),
    'ms-startup': tx(
      'Master Settings / Institute Setup / Startup',
      'মাস্টার সেটিংস / প্রতিষ্ঠান সেটআপ / স্টার্টআপ'
    ),
    'ms-general-config': tx(
      'Master Settings / General Configuration',
      'মাস্টার সেটিংস / সাধারণ কনফিগারেশন'
    ),
    'stu-enrollment': tx('Student Management / Enrollment & CSV Import', 'শিক্ষার্থী ব্যবস্থাপনা / নতুন ভর্তি'),
    'stu-directory': tx('Student Management / Directory & Summary', 'শিক্ষার্থী ব্যবস্থাপনা / তালিকা ও সারসংক্ষেপ'),
    'stu-promotion': tx('Student Management / Promotion & Pushback', 'শিক্ষার্থী ব্যবস্থাপনা / শ্রেণি উত্তীর্ণ'),
    'att-take': tx('Student Attendance / Daily & Exam Sheet', 'শিক্ষার্থী হাজিরা / দৈনিক হাজিরা'),
    'att-reports': tx('Student Attendance / Monthly Reports', 'শিক্ষার্থী হাজিরা / মাসিক রিপোর্ট'),
    'att-leave': tx('Student Attendance / Leave Management', 'শিক্ষার্থী হাজিরা / ছুটি ব্যবস্থাপনা'),
    'hr-staff': tx('Human Resource / Staff Directory & Enrollment', 'শিক্ষক ও স্টাফ / স্টাফ তালিকা ও নিয়োগ'),
    'hr-assign': tx('Human Resource / Subject & Class Teacher', 'শিক্ষক ও স্টাফ / শ্রেণি ও বিষয় বণ্টন'),
    'hr-att': tx('Human Resource / Staff Attendance & Leave', 'শিক্ষক ও স্টাফ / হাজিরা ও ছুটি'),
    'hr-payroll': tx('Human Resource / Payroll & Payslips', 'শিক্ষক ও স্টাফ / বেতন ও পে-স্লিপ'),
    'exam-setup': tx('Exam & Result / Class Test, Semester & Grading Scale', 'পরীক্ষা ও ফলাফল / পরীক্ষা ও গ্রেডিং সেটআপ'),
    'exam-marks': tx('Exam & Result / Mark Input & Processing', 'পরীক্ষা ও ফলাফল / নম্বর ইনপুট ও প্রসেস'),
    'exam-reports': tx('Exam & Result / Marksheet & Tabulation', 'পরীক্ষা ও ফলাফল / মার্কশিট ও টেবুলেশন'),
    'fee-setup': tx('Fees Management / Fee Mapping & Student Waivers', 'ফি ব্যবস্থাপনা / ফি ম্যাপিং ও ছাড়'),
    'fee-collect': tx('Fees Management / Quick Collection & Receipts', 'ফি ব্যবস্থাপনা / দ্রুত ফি আদায় ও রসিদ'),
    'acc-voucher': tx('General Accounts / Vouchers & Fund Transfers', 'সাধারণ হিসাব / ভাউচার ও ফান্ড ট্রান্সফার'),
    'acc-reports': tx('General Accounts / Balance Sheet & Cash Flow', 'সাধারণ হিসাব / ব্যালেন্স শীট ও ক্যাশ ফ্লো'),
    'routine-manage': tx('Routine Management / Class & Exam Routine', 'রুটিন ব্যবস্থাপনা / ক্লাস ও পরীক্ষার রুটিন'),
    'layout-cards': tx('Layout & Certificate / ID Card, Admit & TC', 'কার্ড ও সনদপত্র / আইডি কার্ড, প্রবেশপত্র ও টিসি'),
    'msg-sms': tx('Message & Notification / Send SMS & Templates', 'মেসেজ ও নোটিফিকেশন / এসএমএস ও টেমপ্লেট'),
    'adm-online': tx('Administration / Online Admission', 'প্রশাসন / অনলাইন ভর্তি'),
    'portal-users': tx('Administration / Portal Users & Role Permissions', 'প্রশাসন / পোর্টাল ইউজার ও অনুমতি'),
    'view-profile': tx('View Profile', 'ব্যবহারকারী প্রোফাইল'),
    'help-subscription': tx('Subscription & Billing Info', 'সাবস্ক্রিপশন ও বিলিং তথ্য'),
    'coming-soon': comingSoonLabel.label || tx('Upcoming Module', 'আসন্ন মডিউল'),
  };

  const normalizedQuery = menuSearch.trim().toLowerCase();
  const showHomeNav = !normalizedQuery || 'home profile calendar হোম প্রোফাইল ক্যালেন্ডার'.includes(normalizedQuery);
  const showDashboardNav =
    institute.enabledModules.includes('dashboard') &&
    (!normalizedQuery || 'dashboard analytics overview ড্যাশবোর্ড'.includes(normalizedQuery));

  const sidebarBody = (
    <div className="flex flex-col h-full bg-white text-slate-700 border-r border-slate-200">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {institute.logoDataUrl ? (
            <img
              src={institute.logoDataUrl}
              alt={`${institute.name} logo`}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover bg-slate-50 border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1d4ed8] to-[#2563eb] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {institute.logoInitials}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{institute.name}</div>
            <div className="text-[11px] text-slate-500 font-mono-num">ID: {institute.code}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-slate-700 rounded-md"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search Menu Bar */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder={tx('Search menu...', 'মেনু খুঁজুন...')}
            className="w-full pl-8 pr-7 py-2 text-xs text-slate-800 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20"
          />
          {menuSearch && (
            <button
              type="button"
              onClick={() => setMenuSearch('')}
              className="absolute right-2 text-slate-400 hover:text-slate-600"
              aria-label={tx('Clear menu search', 'সার্চ মুছুন')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-1 space-y-4">
        {/* Top-level Home & Dashboard links */}
        {(showHomeNav || showDashboardNav) && (
          <div className="space-y-1 pb-2 border-b border-slate-100">
            {showHomeNav && (
              <button
                type="button"
                onClick={() => handleSelectNav('home', tx('Home', 'হোম'))}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg transition-colors text-left ${
                  activeScreen === 'home'
                    ? 'bg-blue-50 text-[#1d4ed8] font-semibold border border-blue-200'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Home className={`w-4 h-4 shrink-0 ${activeScreen === 'home' ? 'text-[#2563eb]' : 'text-slate-500'}`} />
                <span className="truncate">{tx('Home', 'হোম')}</span>
              </button>
            )}
            {showDashboardNav && (
              <button
                type="button"
                onClick={() => handleSelectNav('dashboard', tx('Dashboard', 'ড্যাশবোর্ড'))}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg transition-colors text-left ${
                  activeScreen === 'dashboard'
                    ? 'bg-blue-50 text-[#1d4ed8] font-semibold border border-blue-200'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <LayoutGrid className={`w-4 h-4 shrink-0 ${activeScreen === 'dashboard' ? 'text-[#2563eb]' : 'text-slate-500'}`} />
                <span className="truncate">{tx('Dashboard', 'ড্যাশবোর্ড')}</span>
              </button>
            )}
          </div>
        )}

        {SIDEBAR_SECTIONS.map((section) => {
          const visibleGroups = section.groups.filter((grp) =>
            institute.enabledModules.includes(grp.moduleId)
          );
          if (visibleGroups.length === 0) return null;
          const sectionLabelBn = SIDEBAR_SECTION_BN[section.title] || section.title;

          const renderedGroups = visibleGroups
            .map((grp) => {
              const groupLabelBn = SIDEBAR_GROUP_BN[grp.id] || grp.label;
              const matchesDeepNode = (node: SidebarNavItem): boolean => {
                const nodeLabelBn = SIDEBAR_ITEM_BN[node.id] || node.label;
                if (
                  node.label.toLowerCase().includes(normalizedQuery) ||
                  nodeLabelBn.toLowerCase().includes(normalizedQuery)
                ) {
                  return true;
                }
                return Boolean(node.children?.some(matchesDeepNode));
              };
              const visibleChildren = grp.children.filter((ch) => {
                if (!institute.enabledModules.includes(ch.moduleId) || !canViewScreen(ch.screen)) {
                  return false;
                }
                if (!normalizedQuery) return true;
                const matchesGroup =
                  grp.label.toLowerCase().includes(normalizedQuery) ||
                  groupLabelBn.toLowerCase().includes(normalizedQuery) ||
                  section.title.toLowerCase().includes(normalizedQuery) ||
                  sectionLabelBn.toLowerCase().includes(normalizedQuery);
                return matchesGroup || matchesDeepNode(ch);
              });
              if (visibleChildren.length === 0) return null;
              const isOpen = normalizedQuery ? true : !!expandedGroups[grp.id];
              const GroupIcon = getSidebarGroupIcon(grp.id);
              const renderSidebarNode = (item: SidebarNavItem): React.ReactNode => {
                const itemLabel = tx(item.label, SIDEBAR_ITEM_BN[item.id] || item.label);
                const ItemIcon = getSidebarItemIcon(item.id);
                if (item.children && item.children.length > 0) {
                  const subItems = item.children.filter((sub) => {
                    if (!institute.enabledModules.includes(sub.moduleId) || !canViewScreen(sub.screen)) {
                      return false;
                    }
                    if (!normalizedQuery) return true;
                    return (
                      matchesDeepNode(sub) ||
                      item.label.toLowerCase().includes(normalizedQuery) ||
                      itemLabel.toLowerCase().includes(normalizedQuery) ||
                      grp.label.toLowerCase().includes(normalizedQuery) ||
                      groupLabelBn.toLowerCase().includes(normalizedQuery)
                    );
                  });
                  if (subItems.length === 0) return null;
                  const isSubOpen = normalizedQuery ? true : !!expandedGroups[item.id];
                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleGroup(item.id)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 rounded-md transition-colors text-left"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <ItemIcon
                            className="w-3.5 h-3.5 text-slate-500 shrink-0"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">{itemLabel}</span>
                        </span>
                        {isSubOpen ? (
                          <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                      </button>
                      {isSubOpen && (
                        <div className="pl-3 space-y-0.5 border-l border-slate-200 ml-2.5">
                          {subItems.map((sub) => renderSidebarNode(sub))}
                        </div>
                      )}
                    </div>
                  );
                }

                const isActive =
                  activeScreen === item.screen &&
                  (item.screen !== 'coming-soon' || comingSoonLabel.label === item.label);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.screen, itemLabel, item.phaseLabel)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors text-left ${
                      isActive
                        ? 'bg-[#2563eb] text-white font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <ItemIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-white' : 'text-slate-500'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{itemLabel}</span>
                    </span>
                    {item.phaseLabel && (
                      <span
                        className={`text-[10px] shrink-0 ml-1 ${
                          isActive ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {item.phaseLabel}
                      </span>
                    )}
                  </button>
                );
              };

              return (
                <div key={grp.id}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(grp.id)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100/80 rounded-lg transition-colors text-left"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <GroupIcon
                        className="w-4 h-4 text-[#2563eb] shrink-0"
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{tx(grp.label, groupLabelBn)}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="mt-0.5 pl-3 space-y-0.5">
                      {visibleChildren.map((item) => renderSidebarNode(item))}
                    </div>
                  )}
                </div>
              );
            })
            .filter(Boolean);

          if (renderedGroups.length === 0) return null;

          return (
            <div key={section.title}>
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {tx(section.title, sectionLabelBn)}
              </div>
              <div className="space-y-1">{renderedGroups}</div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-600 shrink-0">
        <div className="truncate font-semibold text-slate-900">{resolvedDisplayName}</div>
        <div className="text-[11px] text-slate-500 capitalize mt-0.5 truncate">
          {currentEmail} · {isSupportMode ? tx('Super Admin', 'সুপার অ্যাডমিন') : currentRole}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block print:hidden w-[264px] shrink-0 sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden flex">
          <div className="w-[272px] h-full shadow-xl">{sidebarBody}</div>
          <div className="flex-1 bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Vibrant Royal Blue Header */}
        <header className="print:hidden h-16 bg-gradient-to-r from-[#1e40af] via-[#1d4ed8] to-[#2563eb] text-white px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-white/95 hover:text-white hover:bg-white/15 rounded-lg transition-colors"
              aria-label={tx('Open menu', 'মেনু খুলুন')}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-semibold text-white truncate">
              {screenTitleMap[activeScreen]}
            </div>
          </div>

          <div ref={headerActionsRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            {isSupportMode && (
              <button
                type="button"
                onClick={onExitSupportMode}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#1e40af] bg-white hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {tx('Super Admin Console', 'সুপার অ্যাডমিন কনসোল')}
                </span>
              </button>
            )}

            <LanguageToggle variant="header" />

            {/* Refresh Workspace Data Button */}
            <button
              type="button"
              onClick={() => void loadWorkspaceData(true)}
              disabled={refreshing || loadingConfigs}
              className="p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-lg transition-colors disabled:opacity-60"
              aria-label={tx('Refresh workspace data', 'তথ্য রিফ্রেশ করুন')}
              title={tx('Refresh', 'রিফ্রেশ')}
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            {/* Notifications Popover Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 text-white/90 hover:text-white hover:bg-white/15 rounded-lg transition-colors"
                aria-label={tx('Notifications', 'নোটিফিকেশন')}
                title={tx('Notifications', 'নোটিফিকেশন')}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white text-slate-900 border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      {tx('Portal Alerts', 'পোর্টাল নোটিশ')} ({portalNotifications.length})
                    </span>
                    {unreadNotifCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setReadNotifIds(portalNotifications.map((n) => n.id))}
                        className="text-[11px] font-semibold text-[#2563eb] hover:underline"
                      >
                        {tx('Mark all read', 'সব পঠিত করুন')}
                      </button>
                    )}
                  </div>
                  {portalNotifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500">
                      {tx('All caught up. No pending alerts.', 'কোনো নতুন নোটিশ বা সতর্কবার্তা নেই।')}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                      {portalNotifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setReadNotifIds((prev) =>
                              prev.includes(item.id) ? prev : [...prev, item.id]
                            );
                            setActiveScreen(item.screen);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="text-xs font-semibold text-slate-900">{item.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.detail}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Avatar Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="w-9 h-9 rounded-full bg-white text-[#1e40af] font-bold text-xs flex items-center justify-center hover:bg-blue-50 transition-colors shrink-0 overflow-hidden"
                aria-label={tx('Account menu', 'অ্যাকাউন্ট মেনু')}
                title={resolvedDisplayName}
              >
                {resolvedProfilePhotoUrl ? (
                  <img
                    src={resolvedProfilePhotoUrl}
                    alt={resolvedDisplayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  resolvedInitials
                )}
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white text-slate-900 border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {resolvedDisplayName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {currentEmail}
                    </div>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <div className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {tx('Account', 'অ্যাকাউন্ট')}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveScreen('view-profile');
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 rounded-lg text-left"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[#2563eb]" />
                      <span>{tx('View Profile', 'প্রোফাইল দেখুন')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setChangePasswordOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 rounded-lg text-left"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#2563eb]" />
                      <span>{tx('Change Password', 'পাসওয়ার্ড পরিবর্তন')}</span>
                    </button>
                  </div>
                  <div className="p-1.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        void onSignOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{tx('Logout', 'লগআউট')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {configError && (
            <div className="mb-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {configError}
            </div>
          )}

          {loadingConfigs ? (
            <div className="space-y-4">
              <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          ) : activeScreen === 'home' ? (
            <InstituteHome
              institute={institute}
              currentEmail={currentEmail}
              currentDisplayName={resolvedDisplayName}
              currentRole={currentRole}
              isSupportMode={isSupportMode}
              userPhotoUrl={resolvedProfilePhotoUrl}
              canEditSettings={getModulePerm('settings') === 'edit'}
              canAccessSms={
                institute.enabledModules.includes('messages') &&
                (isAdminOrSupport || getModulePerm('students') !== 'none')
              }
              masterConfig={masterConfig}
              calendarConfig={calendarConfig}
              onNavigate={setActiveScreen}
            />
          ) : activeScreen === 'dashboard' ? (
            <InstituteDashboard
              institute={institute}
              masterConfig={masterConfig}
              mappingsConfig={mappingsConfig}
              subjectsConfig={subjectsConfig}
              calendarConfig={calendarConfig}
              todayAttendance={todayAttendance}
              onNavigate={setActiveScreen}
            />
          ) : (activeScreen === 'ms-class-mapping' ||
              activeScreen === 'ms-subjects' ||
              activeScreen === 'ms-subject-configure' ||
              activeScreen === 'ms-fourth-subject-assign' ||
              activeScreen === 'ms-irregular-assign' ||
              activeScreen === 'ms-irregular-update' ||
              activeScreen === 'ms-academic-calendar' ||
              activeScreen === 'ms-institute-profile' ||
              activeScreen === 'ms-startup' ||
              activeScreen === 'ms-general-config') &&
            masterConfig &&
            mappingsConfig &&
            subjectsConfig &&
            calendarConfig ? (
            <MasterSettings
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('settings') === 'edit'}
              masterConfig={masterConfig}
              mappingsConfig={mappingsConfig}
              subjectsConfig={subjectsConfig}
              calendarConfig={calendarConfig}
              students={students}
              onMasterUpdated={setMasterConfig}
              onMappingsUpdated={setMappingsConfig}
              onSubjectsUpdated={setSubjectsConfig}
              onCalendarUpdated={setCalendarConfig}
              onInstituteUpdated={onInstitutePatched}
              onNavigate={setActiveScreen}
            />
          ) : activeScreen === 'stu-enrollment' && masterConfig ? (
            <StudentEnrollment
              institute={institute}
              currentUid={currentUid}
              masterConfig={masterConfig}
              existingStudentsCount={students.length}
              onEnrolled={handleStudentsUpdated}
            />
          ) : (activeScreen === 'stu-directory' || activeScreen === 'stu-promotion') &&
            masterConfig ? (
            <StudentDirectory
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              masterConfig={masterConfig}
              students={students}
              onStudentsUpdated={handleStudentsUpdated}
              onGoEnroll={() => setActiveScreen('stu-enrollment')}
            />
          ) : (activeScreen === 'att-take' ||
              activeScreen === 'att-reports' ||
              activeScreen === 'att-leave') &&
            masterConfig ? (
            <AttendanceManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              masterConfig={masterConfig}
              students={students}
              onAttendanceSaved={handleAttendanceSaved}
              onGoEnroll={() => setActiveScreen('stu-enrollment')}
            />
          ) : (activeScreen === 'hr-staff' || activeScreen === 'hr-assign') &&
            masterConfig &&
            subjectsConfig ? (
            <HrStaffManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('hr') === 'edit'}
              canSyncPrincipal={isAdminOrSupport}
              masterConfig={masterConfig}
              subjectsConfig={subjectsConfig}
              staff={staff}
              assignments={hrAssignments}
              onStaffUpdated={handleStaffUpdated}
              onInstituteUpdated={onInstitutePatched}
              onAssignmentsUpdated={setHrAssignments}
            />
          ) : (activeScreen === 'hr-att' || activeScreen === 'hr-payroll') && masterConfig ? (
            <HrOperationsManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={
                activeScreen === 'hr-payroll'
                  ? getModulePerm('payroll') === 'edit'
                  : getModulePerm('hr') === 'edit'
              }
              masterConfig={masterConfig}
              staff={staff}
              onGoStaffDirectory={() => setActiveScreen('hr-staff')}
            />
          ) : activeScreen === 'exam-setup' && masterConfig && examSetup ? (
            <ExamSetupManager
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('exams') === 'edit'}
              masterConfig={masterConfig}
              examSetup={examSetup}
              onExamSetupUpdated={handleExamSetupUpdated}
              onGoMarks={() => setActiveScreen('exam-marks')}
            />
          ) : activeScreen === 'exam-marks' && masterConfig && subjectsConfig && examSetup ? (
            <ExamMarksManager
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('exams') === 'edit'}
              masterConfig={masterConfig}
              mappingsConfig={mappingsConfig}
              subjectsConfig={subjectsConfig}
              examSetup={examSetup}
              students={students}
              onGoSetup={() => setActiveScreen('exam-setup')}
              onGoReports={() => setActiveScreen('exam-reports')}
              onGoEnroll={() => setActiveScreen('stu-enrollment')}
            />
          ) : activeScreen === 'exam-reports' && masterConfig && examSetup ? (
            <ExamReportsManager
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('exams') === 'edit'}
              masterConfig={masterConfig}
              mappingsConfig={mappingsConfig}
              examSetup={examSetup}
              onGoMarks={() => setActiveScreen('exam-marks')}
            />
          ) : (activeScreen === 'fee-setup' || activeScreen === 'fee-collect') &&
            masterConfig &&
            feeConfig ? (
            <FeesManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('fees') === 'edit'}
              masterConfig={masterConfig}
              mappingsConfig={mappingsConfig}
              feeConfig={feeConfig}
              students={students}
              onFeeConfigUpdated={handleFeeConfigUpdated}
              onInstituteStatsUpdated={(nextStats) => onInstitutePatched({ stats: nextStats })}
              onGoCollect={() => setActiveScreen('fee-collect')}
              onGoSetup={() => setActiveScreen('fee-setup')}
              onGoEnroll={() => setActiveScreen('stu-enrollment')}
            />
          ) : (activeScreen === 'acc-voucher' || activeScreen === 'acc-reports') &&
            masterConfig &&
            accountsSetup ? (
            <AccountsManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={getModulePerm('accounts') === 'edit'}
              masterConfig={masterConfig}
              accountsSetup={accountsSetup}
              onAccountsSetupUpdated={setAccountsSetup}
              onGoReports={() => setActiveScreen('acc-reports')}
              onGoVouchers={() => setActiveScreen('acc-voucher')}
            />
          ) : (activeScreen === 'routine-manage' || activeScreen === 'layout-cards') &&
            masterConfig &&
            subjectsConfig &&
            examSetup &&
            routineConfig &&
            layoutConfig ? (
            <RoutineAndLayoutManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={
                activeScreen === 'routine-manage'
                  ? isAdminOrSupport ||
                    getModulePerm('exams') === 'edit' ||
                    getModulePerm('settings') === 'edit'
                  : isAdminOrSupport || getModulePerm('students') === 'edit'
              }
              masterConfig={masterConfig}
              subjectsConfig={subjectsConfig}
              examSetup={examSetup}
              staff={staff}
              students={students}
              routineConfig={routineConfig}
              layoutConfig={layoutConfig}
              onRoutineUpdated={setRoutineConfig}
              onLayoutUpdated={setLayoutConfig}
              onGoEnroll={() => setActiveScreen('stu-enrollment')}
            />
          ) : (activeScreen === 'msg-sms' || activeScreen === 'adm-online') &&
            masterConfig &&
            smsConfig &&
            admissionConfig ? (
            <SmsAndAdmissionManager
              mode={activeScreen}
              institute={institute}
              currentUid={currentUid}
              canEdit={isAdminOrSupport || getModulePerm('students') === 'edit'}
              masterConfig={masterConfig}
              students={students}
              staff={staff}
              smsConfig={smsConfig}
              admissionConfig={admissionConfig}
              onSmsConfigUpdated={setSmsConfig}
              onSmsBalancesUpdated={(masking, nonMasking) =>
                onInstitutePatched({
                  smsBalanceMasking: masking,
                  smsBalanceNonMasking: nonMasking,
                })
              }
              onAdmissionConfigUpdated={setAdmissionConfig}
              onStudentsEnrolled={handleStudentsUpdated}
            />
          ) : activeScreen === 'portal-users' ? (
            <PortalUsersAndRoles
              institute={institute}
              currentUid={currentUid}
              canManageUsers={isAdminOrSupport}
              members={members}
              loadingMembers={loadingMembers}
              rolePermissions={rolePermissions}
              onMembersReload={loadMembers}
              onPermissionsUpdated={setRolePermissions}
            />
          ) : activeScreen === 'view-profile' ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-4 min-w-0">
                  {resolvedProfilePhotoUrl ? (
                    <img
                      src={resolvedProfilePhotoUrl}
                      alt={resolvedDisplayName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover border border-blue-200 bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-50 border border-blue-200 text-[#1e40af] font-bold text-xl flex items-center justify-center shrink-0">
                      {resolvedInitials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 truncate">
                      {resolvedDisplayName}
                    </h2>
                    <div className="text-xs text-slate-500 truncate mt-0.5">{currentEmail}</div>
                    <div className="mt-1 inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-blue-50 text-[#2563eb] border border-blue-200 rounded capitalize">
                      {isSupportMode
                        ? tx('Super Admin (Support)', 'সুপার অ্যাডমিন (সহায়তা)')
                        : matchedHrStaff?.designation || currentRole}
                    </div>
                  </div>
                </div>
                {canViewScreen('hr-staff') && (
                  <button
                    type="button"
                    onClick={() => setActiveScreen('hr-staff')}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg whitespace-nowrap"
                  >
                    {tx('Manage in HR Profile', 'HR প্রোফাইলে আপডেট করুন')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{tx('Institute', 'প্রতিষ্ঠান')}</div>
                  <div className="font-semibold text-slate-900 mt-1">{institute.name}</div>
                  <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                    {tx('ID:', 'আইডি:')} {institute.code}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{tx('HR Employee Record', 'HR প্রোফাইল তথ্য')}</div>
                  {matchedHrStaff ? (
                    <>
                      <div className="font-semibold text-slate-900 mt-1">
                        {matchedHrStaff.designation} · {matchedHrStaff.department}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                        {matchedHrStaff.employeeCode} · {matchedHrStaff.phone || tx('No phone', 'ফোন নেই')}
                      </div>
                    </>
                  ) : (
                    <div className="text-slate-600 mt-1">
                      {tx(
                        'Photo & designation sync automatically when linked to an HR Staff profile.',
                        'HR স্টাফ প্রোফাইলের সাথে যুক্ত করলে ছবি ও পদবি স্বয়ংক্রিয়ভাবে দেখাবে।'
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeScreen === 'help-subscription' ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-5">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#2563eb]" />
                <h2 className="text-sm font-bold text-slate-900">
                  {tx('Subscription & Package Info', 'সাবস্ক্রিপশন ও প্যাকেজের তথ্য')}
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{tx('Active Plan', 'চালু প্যাকেজ')}</div>
                  <div className="font-bold text-slate-900 text-sm mt-1">{institute.planName}</div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{tx('Valid Until', 'মেয়াদ শেষ')}</div>
                  <div className="font-mono-num font-bold text-slate-900 text-sm mt-1">
                    {institute.subscriptionExpiresAt}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{tx('Student Quota', 'শিক্ষার্থী সীমা')}</div>
                  <div className="font-mono-num font-bold text-slate-900 text-sm mt-1">
                    {institute.studentLimit}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{tx('SMS Credits', 'এসএমএস ব্যালেন্স')}</div>
                  <div className="font-mono-num font-bold text-slate-900 text-sm mt-1">
                    {institute.smsBalanceMasking} M · {institute.smsBalanceNonMasking} NM
                  </div>
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  {tx('Enabled Modules', 'চালু থাকা মডিউলসমূহ')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_PORTAL_MODULES.filter((m) => institute.enabledModules.includes(m.id)).map(
                    (m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-blue-50 border border-blue-200 text-blue-900 rounded-md"
                      >
                        <Shield className="w-3 h-3 text-[#2563eb]" />
                        <span>{tx(m.label, MODULE_LABEL_BN[m.id] || m.label)}</span>
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-xl mx-auto text-center">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center mx-auto mb-3">
                <Layers className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900">{comingSoonLabel.label}</h2>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {tx(
                  `This module is enabled for ${institute.name} and scheduled for ${comingSoonLabel.phase || 'upcoming release'}. Your Master Settings (Class Mapping, Subjects, and Calendar) are already configured and ready to power it.`,
                  `এই মডিউলটি ${institute.name}-এর জন্য সক্রিয় করা আছে। মাস্টার সেটিংস থেকে শ্রেণি, বিষয় ও ক্যালেন্ডার সাজানো থাকলে এটি সরাসরি কাজ করবে।`
                )}
              </p>
              <button
                type="button"
                onClick={() => setActiveScreen('ms-class-mapping')}
                className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
              >
                {tx('Go to Master Settings', 'মাস্টার সেটিংসে যান')}
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Change Password Modal */}
      {changePasswordOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-lg">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#2563eb]" />
                <h2 className="text-sm font-bold text-slate-900">
                  {tx('Change Password', 'পাসওয়ার্ড পরিবর্তন')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setChangePasswordOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label={tx('Close', 'বন্ধ করুন')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-slate-500">{tx('Signed-in Account', 'লগইনকৃত অ্যাকাউন্ট')}</div>
                <div className="font-semibold text-slate-900 mt-0.5">{resolvedDisplayName}</div>
                <div className="text-[11px] text-slate-500 font-mono-num">{currentEmail}</div>
              </div>

              {isSupportMode || currentRole === 'superadmin' ? (
                <p>
                  {tx(
                    'You are signed in with your Super Admin Google account. To reset this institute’s login credentials, exit to Super Admin Console and click Reset Keys.',
                    'আপনি সুপার অ্যাডমিন গুগল অ্যাকাউন্ট দিয়ে লগইন করেছেন। প্রতিষ্ঠানের লগইন পাসওয়ার্ড পরিবর্তন করতে সুপার অ্যাডমিন কনসোল ব্যবহার করুন।'
                  )}
                </p>
              ) : currentRole === 'admin' ? (
                <p>
                  {tx(
                    'Institute Admin login credentials are controlled by the Super Admin for security. You can issue or reset teacher, accountant, and staff passwords from Administration → Portal Users.',
                    'নিরাপত্তার স্বার্থে প্রতিষ্ঠান অ্যাডমিনের পাসওয়ার্ড সুপার অ্যাডমিনের মাধ্যমে পরিবর্তন করা হয়। তবে শিক্ষক, হিসাবরক্ষক ও স্টাফদের পাসওয়ার্ড Administration → Portal Users থেকে পরিবর্তন করতে পারবেন।'
                  )}
                </p>
              ) : (
                <p>
                  {tx(
                    'Your portal credentials are managed by your Institute Admin. Please contact your Institute Admin to reset or update your password.',
                    'আপনার পোর্টাল পাসওয়ার্ড প্রতিষ্ঠানের অ্যাডমিনের নিয়ন্ত্রণে রয়েছে। পাসওয়ার্ড পরিবর্তন করতে প্রতিষ্ঠানের অ্যাডমিনের সাথে যোগাযোগ করুন।'
                  )}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              {canViewScreen('portal-users') && (
                <button
                  type="button"
                  onClick={() => {
                    setChangePasswordOpen(false);
                    setActiveScreen('portal-users');
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
                >
                  {tx('Open Portal Users', 'পোর্টাল ইউজার খুলুন')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setChangePasswordOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                {tx('Close', 'বন্ধ করুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
