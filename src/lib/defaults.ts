import type {
  AcademicMasterPayload,
  AccountsSetupPayload,
  AdmissionConfigPayload,
  CalendarPayload,
  ClassMappingsPayload,
  ExamSetupPayload,
  FeeConfigPayload,
  GeneralConfigurationPayload,
  GradeRuleItem,
  InstituteType,
  LayoutConfigPayload,
  PortalModuleId,
  RolePermissionsPayload,
  RoutineConfigPayload,
  SidebarSection,
  SmsConfigPayload,
  SubjectsPayload,
} from '../types/portal';

export const SUPER_ADMIN_EMAIL = 'newgmailid79@gmail.com';
export const SUPER_ADMIN_EMAILS = [
  'newgmailid79@gmail.com',
  'alamin2004u@gmail.com',
];

export const ALL_PORTAL_MODULES: { id: PortalModuleId; label: string; description: string }[] = [
  { id: 'dashboard', label: 'Dashboard & Analytics', description: 'Live institute summary & calendar' },
  { id: 'settings', label: 'Master Settings', description: 'Class mapping, subjects, calendar & profile' },
  { id: 'students', label: 'Student Management', description: 'Enrollment, attendance, promotion & reports' },
  { id: 'hr', label: 'Human Resource', description: 'Staff directory, attendance & teacher mapping' },
  { id: 'exams', label: 'Exam & Result', description: 'Class test, semester & combined GPA/CGPA' },
  { id: 'fees', label: 'Fees Management', description: 'Fee mapping, waivers & quick collection' },
  { id: 'accounts', label: 'General Accounts', description: 'Vouchers, cash flow & balance sheet' },
  { id: 'routine', label: 'Routine Management', description: 'Class & exam schedules' },
  { id: 'layout', label: 'Layout & Certificate', description: 'ID card, admit card, TC & testimonials' },
  { id: 'messages', label: 'Messages & SMS', description: 'Templates, bulk SMS & balance tracking' },
  { id: 'admission', label: 'Online Admission', description: 'Applicant portal & admission register' },
];

export const DEFAULT_ENABLED_MODULES: PortalModuleId[] = ALL_PORTAL_MODULES.map((m) => m.id);

export const INSTITUTE_PRESET_DEPARTMENTS: Record<InstituteType, string[]> = {
  School: ['School'],
  'High School': ['School', 'High School'],
  College: [
    'HSC',
    'BMT',
    'BM',
    'Degree',
    'Honours',
    'Masters',
    'Bangla',
    'Accounting',
    'Islamic History and Culture',
    'Management',
    'Sociology',
    'Economics',
    'Political Science',
    'Philosophy',
    'Social Work',
    'Profesonal',
  ],
  Madrasah: ['Ebtedayi', 'Dakhil', 'Alim', 'Fazil', 'Kamil', 'Hifz'],
  Combined: [
    'School',
    'High School',
    'HSC',
    'BMT',
    'BM',
    'Alim',
    'Degree',
    'Honours',
    'Masters',
    'Bangla',
    'Accounting',
    'Islamic History and Culture',
    'Management',
    'Sociology',
    'Economics',
    'Political Science',
    'Philosophy',
    'Social Work',
    'Profesonal',
  ],
};

export function createDefaultGeneralConfiguration(): GeneralConfigurationPayload {
  return {
    defaultSmsType: 'Non-Masking',
    studentAttendanceType: 'Day Wise',
    hrAttendanceType: '',
    allowEditStudentBasicProfile: 'no',
    onlinePaymentMethod: 'Due Upto Current Date',
    enableFeesPaymentByWeb: 'yes',
    duplicateRollAllow: 'no',
    allowBackdatedCollection: 'no',
    sendReceiptLinkWithPaidSms: 'no',
    realTimePresentSms: 'no',
    autoSmsInCollection: 'no',
    previousUnpaidFeeCheck: 'omit',
    quickCollectionReceiptType: 'A5 Single v2',
    paymentPortalReceiptType: 'A5 Single v2',
  };
}

export function createDefaultMasterPayload(type: InstituteType): AcademicMasterPayload {
  const departments = INSTITUTE_PRESET_DEPARTMENTS[type];
  const classes =
    type === 'College'
      ? ['HSC 1st Year', 'HSC 2nd Year', '1st Year', '2nd Year', '3rd Year', '4th Year', 'Final Year']
      : type === 'Madrasah'
        ? ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Alim 1st Year', 'Alim 2nd Year']
        : ['Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', '1st Year', '2nd Year'];

  return {
    academicYears: ['2026', '2025', '2027'],
    sessions: ['N/A', '2025-2026', '2024-2025', '2023-2024'],
    departments,
    classes,
    shifts: ['Day', 'Morning'],
    sections: ['A', 'B', 'C', 'D'],
    groups: ['Common', 'Science', 'Business Studies', 'Humanities', 'General'],
    activeYear: '2026',
    generalConfig: createDefaultGeneralConfiguration(),
  };
}

export function createDefaultMappingsPayload(type: InstituteType): ClassMappingsPayload {
  if (type === 'Madrasah') {
    return {
      rows: [
        {
          id: 'map-1',
          academicYear: '2026',
          session: 'N/A',
          department: 'Dakhil',
          className: 'Nine',
          shift: 'Day',
          sections: ['A'],
          groups: ['General', 'Science'],
          serial: 1,
          active: true,
        },
        {
          id: 'map-2',
          academicYear: '2026',
          session: '2025-2026',
          department: 'Alim',
          className: 'Alim 1st Year',
          shift: 'Day',
          sections: ['A', 'B'],
          groups: ['General'],
          serial: 2,
          active: true,
        },
      ],
    };
  }

  if (type === 'College') {
    return {
      rows: [
        {
          id: 'map-1',
          academicYear: '2026',
          session: '2025-2026',
          department: 'HSC',
          className: 'HSC 1st Year',
          shift: 'Day',
          sections: ['A', 'B'],
          groups: ['Science', 'Business Studies', 'Humanities'],
          serial: 1,
          active: true,
        },
        {
          id: 'map-2',
          academicYear: '2026',
          session: '2025-2026',
          department: 'BMT',
          className: 'HSC 1st Year',
          shift: 'Day',
          sections: ['A'],
          groups: ['Business Studies'],
          serial: 2,
          active: true,
        },
        {
          id: 'map-3',
          academicYear: '2026',
          session: '2024-2025',
          department: 'Accounting',
          className: '1st Year',
          shift: 'Day',
          sections: ['A'],
          groups: ['Common'],
          serial: 3,
          active: true,
        },
      ],
    };
  }

  return {
    rows: [
      {
        id: 'map-1',
        academicYear: '2026',
        session: 'N/A',
        department: 'School',
        className: 'Six',
        shift: 'Day',
        sections: ['A', 'B'],
        groups: ['Common'],
        serial: 1,
        active: true,
      },
      {
        id: 'map-2',
        academicYear: '2026',
        session: 'N/A',
        department: 'High School',
        className: 'Nine',
        shift: 'Day',
        sections: ['A'],
        groups: ['Science', 'Business Studies', 'Humanities'],
        serial: 2,
        active: true,
      },
      {
        id: 'map-3',
        academicYear: '2026',
        session: '2025-2026',
        department: 'HSC',
        className: 'Eleven',
        shift: 'Day',
        sections: ['A'],
        groups: ['Science', 'Humanities'],
        serial: 3,
        active: true,
      },
    ],
  };
}

export const STANDARD_BOARD_SUBJECTS: Array<{
  code: string;
  name: string;
  shortName: string;
  subjectType: 'Compulsory' | 'Group' | 'Optional (4th)' | 'Practical';
}> = [
  { code: '101', name: 'Bangla 1st', shortName: 'BAN-1', subjectType: 'Compulsory' },
  { code: '102', name: 'Bangla 2nd', shortName: 'BAN-2', subjectType: 'Compulsory' },
  { code: '107', name: 'English 1st', shortName: 'ENG-1', subjectType: 'Compulsory' },
  { code: '108', name: 'English 2nd', shortName: 'ENG-2', subjectType: 'Compulsory' },
  { code: '109', name: 'Mathematics', shortName: 'MATH', subjectType: 'Compulsory' },
  { code: '111', name: 'Religion Studies', shortName: 'REL', subjectType: 'Compulsory' },
  { code: '275', name: 'ICT', shortName: 'ICT', subjectType: 'Compulsory' },
  { code: '150', name: 'BD & Global Studies', shortName: 'BGS', subjectType: 'Compulsory' },
  { code: '127', name: 'Science', shortName: 'SCI', subjectType: 'Compulsory' },
  { code: '136', name: 'Physics', shortName: 'PHY', subjectType: 'Group' },
  { code: '137', name: 'Chemistry', shortName: 'CHE', subjectType: 'Group' },
  { code: '138', name: 'Biology', shortName: 'BIO', subjectType: 'Group' },
  { code: '152', name: 'Finance & Banking', shortName: 'FIN', subjectType: 'Group' },
  { code: '146', name: 'Accounting', shortName: 'ACC', subjectType: 'Group' },
  { code: '143', name: 'Business Entrepreneurship', shortName: 'ENT', subjectType: 'Group' },
  { code: '140', name: 'Civics & Citizenship', shortName: 'CIV', subjectType: 'Group' },
  { code: '153', name: 'History of BD & World Civilization', shortName: 'HIS', subjectType: 'Group' },
  { code: '110', name: 'Geography & Environment', shortName: 'GEO', subjectType: 'Group' },
  { code: '126', name: 'Higher Math', shortName: 'HM', subjectType: 'Optional (4th)' },
  { code: '134', name: 'Agriculture Studies', shortName: 'AGR', subjectType: 'Optional (4th)' },
];

export function createDefaultSubjectsPayload(type: InstituteType): SubjectsPayload {
  if (type === 'Madrasah') {
    return {
      items: [
        { id: 'sub-1', code: '101', name: 'Quran Majid & Tajvid', shortName: 'QUR', department: 'Dakhil', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
        { id: 'sub-2', code: '102', name: 'Hadith Sharif', shortName: 'HAD', department: 'Alim', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
        { id: 'sub-3', code: '103', name: 'Arabic 1st Paper', shortName: 'ARB-1', department: 'Dakhil', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
        { id: 'sub-4', code: '106', name: 'Bangla 1st Paper', shortName: 'BAN-1', department: 'Dakhil', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
      ],
    };
  }

  return {
    items: [
      { id: 'sub-1', code: '101', name: 'Bangla 1st Paper', shortName: 'BAN-1', department: type === 'College' ? 'HSC' : 'School', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
      { id: 'sub-2', code: '107', name: 'English 1st Paper', shortName: 'ENG-1', department: type === 'College' ? 'HSC' : 'School', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
      { id: 'sub-3', code: '275', name: 'Information & Communication Technology', shortName: 'ICT', department: 'HSC', subjectType: 'Compulsory', fullMarks: 100, passMarks: 33, active: true },
      { id: 'sub-4', code: '253', name: 'Principles of Accounting', shortName: 'ACC', department: 'Accounting', subjectType: 'Group', fullMarks: 100, passMarks: 40, active: true },
    ],
  };
}

export function createDefaultCalendarPayload(): CalendarPayload {
  return {
    year: '2026',
    weekends: [5, 6], // Friday & Saturday
    holidays: [
      { id: 'hol-1', date: '2026-02-21', title: 'International Mother Language Day', type: 'Public Holiday' },
      { id: 'hol-2', date: '2026-03-26', title: 'Independence & National Day', type: 'Public Holiday' },
      { id: 'hol-3', date: '2026-04-14', title: 'Pohela Boishakh', type: 'Public Holiday' },
      { id: 'hol-4', date: '2026-12-16', title: 'Victory Day', type: 'Public Holiday' },
    ],
  };
}

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    title: 'Maintenance',
    groups: [
      {
        id: 'grp-master-settings',
        label: 'Master Settings',
        moduleId: 'settings',
        children: [
          { id: 'nav-calendar', label: 'Academic Calendar', screen: 'ms-academic-calendar', moduleId: 'settings' },
          {
            id: 'nav-institute-setup',
            label: 'Institute Setup',
            screen: 'ms-institute-profile',
            moduleId: 'settings',
            children: [
              { id: 'nav-institute-profile', label: 'Basic Setup', screen: 'ms-institute-profile', moduleId: 'settings' },
              { id: 'nav-startup', label: 'Startup', screen: 'ms-startup', moduleId: 'settings' },
            ],
          },
          {
            id: 'nav-class-setup',
            label: 'Class Setup',
            screen: 'ms-class-mapping',
            moduleId: 'settings',
            children: [
              { id: 'nav-class-mapping', label: 'Mapping', screen: 'ms-class-mapping', moduleId: 'settings' },
            ],
          },
          {
            id: 'nav-subject-setup',
            label: 'Subject Setup',
            screen: 'ms-subjects',
            moduleId: 'settings',
            children: [
              { id: 'nav-subjects', label: 'Subjects', screen: 'ms-subjects', moduleId: 'settings' },
              { id: 'nav-subject-configure', label: 'Configure', screen: 'ms-subject-configure', moduleId: 'settings' },
              {
                id: 'nav-fourth-subject',
                label: '4th Subject',
                screen: 'ms-fourth-subject-assign',
                moduleId: 'settings',
                children: [
                  { id: 'nav-fourth-subject-assign', label: 'Assign', screen: 'ms-fourth-subject-assign', moduleId: 'settings' },
                ],
              },
              {
                id: 'nav-irregular-subject',
                label: 'Irregular Subject Assign',
                screen: 'ms-irregular-assign',
                moduleId: 'settings',
                children: [
                  { id: 'nav-irregular-assign', label: 'Assign', screen: 'ms-irregular-assign', moduleId: 'settings' },
                  { id: 'nav-irregular-update', label: 'Update', screen: 'ms-irregular-update', moduleId: 'settings' },
                ],
              },
            ],
          },
          { id: 'nav-general-config', label: 'General Configuration', screen: 'ms-general-config', moduleId: 'settings' },
        ],
      },
    ],
  },
  {
    title: 'Academic Operations',
    groups: [
      {
        id: 'grp-students',
        label: 'Student Management',
        moduleId: 'students',
        children: [
          { id: 'nav-stu-enroll', label: 'Student Enrollment', screen: 'stu-enrollment', moduleId: 'students' },
          { id: 'nav-stu-list', label: 'Directory & Summary', screen: 'stu-directory', moduleId: 'students' },
          { id: 'nav-stu-att', label: 'Take Attendance', screen: 'att-take', moduleId: 'students' },
          { id: 'nav-stu-att-rep', label: 'Attendance Reports', screen: 'att-reports', moduleId: 'students' },
          { id: 'nav-stu-leave', label: 'Leave Management', screen: 'att-leave', moduleId: 'students' },
          { id: 'nav-stu-promo', label: 'Promotion & Pushback', screen: 'stu-promotion', moduleId: 'students' },
        ],
      },
      {
        id: 'grp-hr',
        label: 'Human Resource',
        moduleId: 'hr',
        children: [
          { id: 'nav-hr-enroll', label: 'Staff Directory & Enroll', screen: 'hr-staff', moduleId: 'hr' },
          { id: 'nav-hr-assign', label: 'Subject & Class Teacher', screen: 'hr-assign', moduleId: 'hr' },
          { id: 'nav-hr-att', label: 'Staff Attendance & Leave', screen: 'hr-att', moduleId: 'hr' },
          { id: 'nav-hr-payroll', label: 'Payroll & Payslips', screen: 'hr-payroll', moduleId: 'hr' },
        ],
      },
      {
        id: 'grp-exams',
        label: 'Exam & Result',
        moduleId: 'exams',
        children: [
          { id: 'nav-exam-setup', label: 'Class Test & Semester', screen: 'exam-setup', moduleId: 'exams' },
          { id: 'nav-exam-marks', label: 'Mark Input & Process', screen: 'exam-marks', moduleId: 'exams' },
          { id: 'nav-exam-reports', label: 'Marksheet & Tabulation', screen: 'exam-reports', moduleId: 'exams' },
        ],
      },
    ],
  },
  {
    title: 'Accounts & Utilities',
    groups: [
      {
        id: 'grp-fees',
        label: 'Fees Management',
        moduleId: 'fees',
        children: [
          { id: 'nav-fee-setup', label: 'Fee Mapping & Waiver', screen: 'fee-setup', moduleId: 'fees' },
          { id: 'nav-fee-collect', label: 'Quick Collection', screen: 'fee-collect', moduleId: 'fees' },
        ],
      },
      {
        id: 'grp-accounts',
        label: 'General Accounts',
        moduleId: 'accounts',
        children: [
          { id: 'nav-acc-voucher', label: 'Voucher & Fund Transfer', screen: 'acc-voucher', moduleId: 'accounts' },
          { id: 'nav-acc-reports', label: 'Balance Sheet & Cash Flow', screen: 'acc-reports', moduleId: 'accounts' },
        ],
      },
      {
        id: 'grp-routine',
        label: 'Routine Management',
        moduleId: 'routine',
        children: [
          { id: 'nav-routine-class', label: 'Class & Exam Routine', screen: 'routine-manage', moduleId: 'routine' },
        ],
      },
      {
        id: 'grp-layout',
        label: 'Layout & Certificate',
        moduleId: 'layout',
        children: [
          { id: 'nav-layout-cards', label: 'ID Card, Admit & TC', screen: 'layout-cards', moduleId: 'layout' },
        ],
      },
      {
        id: 'grp-messages',
        label: 'Message & Notification',
        moduleId: 'messages',
        children: [
          { id: 'nav-msg-sms', label: 'Send SMS & Templates', screen: 'msg-sms', moduleId: 'messages' },
        ],
      },
    ],
  },
  {
    title: 'Administration',
    groups: [
      {
        id: 'grp-admin',
        label: 'User & Portal',
        moduleId: 'settings',
        children: [
          { id: 'nav-portal-users', label: 'Portal Users & Roles', screen: 'portal-users', moduleId: 'settings' },
          { id: 'nav-online-adm', label: 'Online Admission', screen: 'adm-online', moduleId: 'admission' },
          { id: 'nav-subscription', label: 'Subscription & Billing', screen: 'help-subscription', moduleId: 'dashboard' },
        ],
      },
    ],
  },
];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsPayload = {
  matrix: {
    teacher: {
      students: 'view',
      attendance: 'edit',
      hr: 'view',
      payroll: 'none',
      exams: 'edit',
      fees: 'none',
      accounts: 'none',
      settings: 'none',
    },
    accountant: {
      students: 'view',
      attendance: 'none',
      hr: 'view',
      payroll: 'edit',
      exams: 'none',
      fees: 'edit',
      accounts: 'edit',
      settings: 'none',
    },
    staff: {
      students: 'view',
      attendance: 'edit',
      hr: 'edit',
      payroll: 'none',
      exams: 'view',
      fees: 'view',
      accounts: 'none',
      settings: 'none',
    },
  },
};

export const DEFAULT_GPA5_RULES: GradeRuleItem[] = [
  { minPct: 80, grade: 'A+', point: 5.0 },
  { minPct: 70, grade: 'A', point: 4.0 },
  { minPct: 60, grade: 'A-', point: 3.5 },
  { minPct: 50, grade: 'B', point: 3.0 },
  { minPct: 40, grade: 'C', point: 2.0 },
  { minPct: 33, grade: 'D', point: 1.0 },
  { minPct: 0, grade: 'F', point: 0.0 },
];

export const DEFAULT_CGPA4_RULES: GradeRuleItem[] = [
  { minPct: 80, grade: 'A+', point: 4.0 },
  { minPct: 75, grade: 'A', point: 3.75 },
  { minPct: 70, grade: 'A-', point: 3.5 },
  { minPct: 65, grade: 'B+', point: 3.25 },
  { minPct: 60, grade: 'B', point: 3.0 },
  { minPct: 55, grade: 'B-', point: 2.75 },
  { minPct: 50, grade: 'C+', point: 2.5 },
  { minPct: 45, grade: 'C', point: 2.25 },
  { minPct: 40, grade: 'D', point: 2.0 },
  { minPct: 0, grade: 'F', point: 0.0 },
];

export function createDefaultExamSetup(type: InstituteType): ExamSetupPayload {
  const defaultDept =
    type === 'Madrasah' ? 'Dakhil' : type === 'College' ? 'HSC' : 'School';
  return {
    gradingScale: 'gpa5',
    gradeRules: DEFAULT_GPA5_RULES.map((r) => ({ ...r })),
    exams: [
      {
        id: 'exm-half-yearly-2026',
        academicYear: '2026',
        department: defaultDept,
        title: 'Half-Yearly Examination 2026',
        examType: 'Half-Yearly',
        startDate: '2026-06-15',
        endDate: '2026-06-30',
        passMode: 'total',
        published: false,
        active: true,
      },
      {
        id: 'exm-ct-01-2026',
        academicYear: '2026',
        department: defaultDept,
        title: '1st Class Test 2026',
        examType: 'Class Test',
        startDate: '2026-03-10',
        endDate: '2026-03-15',
        passMode: 'total',
        published: false,
        active: true,
      },
    ],
  };
}

export function createDefaultFeeConfig(type: InstituteType): FeeConfigPayload {
  const defaultDept =
    type === 'Madrasah' ? 'Dakhil' : type === 'College' ? 'HSC' : 'School';
  const defaultClass =
    type === 'College' ? 'HSC 1st Year' : type === 'Madrasah' ? 'Nine' : 'Six';

  return {
    feeHeads: [
      { id: 'fhead-tuition', name: 'Monthly Tuition Fee', frequency: 'Monthly', active: true },
      { id: 'fhead-session', name: 'Session & Development Fee', frequency: 'One-Time', active: true },
      { id: 'fhead-exam', name: 'Semester Exam Fee', frequency: 'Per-Exam', active: true },
      { id: 'fhead-adm', name: 'Admission Fee', frequency: 'One-Time', active: true },
    ],
    feeMappings: [
      {
        id: 'fmap-1',
        academicYear: '2026',
        department: defaultDept,
        className: defaultClass,
        feeHeadId: 'fhead-tuition',
        feeHeadName: 'Monthly Tuition Fee',
        amount: 600,
        active: true,
      },
      {
        id: 'fmap-2',
        academicYear: '2026',
        department: defaultDept,
        className: defaultClass,
        feeHeadId: 'fhead-exam',
        feeHeadName: 'Semester Exam Fee',
        amount: 350,
        active: true,
      },
    ],
    waivers: [],
  };
}

export function createDefaultAccountsSetup(): AccountsSetupPayload {
  return {
    openingCashBalance: 0,
    openingBankBalance: 0,
    heads: [
      { id: 'ach-fee', code: '401', name: 'Student Tuition & Fee Collection', type: 'Income', active: true },
      { id: 'ach-adm', code: '402', name: 'Admission & Form Sales', type: 'Income', active: true },
      { id: 'ach-grant', code: '403', name: 'Govt. Grant & Donation / Lillah', type: 'Income', active: true },
      { id: 'ach-sal', code: '501', name: 'Staff Salary & Allowances', type: 'Expense', active: true },
      { id: 'ach-util', code: '502', name: 'Electricity, Internet & Utilities', type: 'Expense', active: true },
      { id: 'ach-maint', code: '503', name: 'Campus Maintenance & Stationery', type: 'Expense', active: true },
      { id: 'ach-exam', code: '504', name: 'Examination & Printing Expense', type: 'Expense', active: true },
    ],
  };
}

export function createDefaultRoutineConfig(): RoutineConfigPayload {
  return {
    classSlots: [],
    examSlots: [],
  };
}

export function createDefaultLayoutConfig(): LayoutConfigPayload {
  return {
    motto: 'Knowledge · Discipline · Excellence',
    principalTitle: 'Principal / Head of Institute',
    controllerTitle: 'Controller of Examinations',
    validYearText: 'Valid for Academic Session 2026',
    tcHeaderNote: 'To Whom It May Concern',
  };
}

export function createDefaultSmsConfig(): SmsConfigPayload {
  return {
    templates: [
      {
        id: 'tpl-absent',
        title: 'Daily Absence Alert',
        body: 'Dear Guardian, your ward was marked absent today. Please contact the institute office if needed.',
      },
      {
        id: 'tpl-fee',
        title: 'Monthly Fee Reminder',
        body: 'Dear Guardian, kindly clear your ward monthly tuition fee for the current month at your convenience.',
      },
      {
        id: 'tpl-result',
        title: 'Result Publication Notice',
        body: 'Exam results have been published. Please collect the academic transcript from the office.',
      },
    ],
  };
}

export function createDefaultAdmissionConfig(type: InstituteType): AdmissionConfigPayload {
  const defaultClasses =
    type === 'College'
      ? ['HSC 1st Year', '1st Year']
      : type === 'Madrasah'
      ? ['Six', 'Nine', 'Alim 1st Year']
      : ['Six', 'Nine'];
  return {
    admissionOpen: true,
    academicYear: '2026',
    applicationFee: 300,
    notice: 'Admission intake open for eligible applicants. Submit guardian contact and previous institute details.',
    openClasses: defaultClasses,
  };
}

export function createDefaultPlatformLandingConfig(): Omit<
  import('../types/portal').PlatformLandingConfig,
  'updatedByUid' | 'createdAt' | 'updatedAt'
> {
  return {
    id: 'landing',
    portalTitle: 'Institute Portal',
    portalSubtitle: 'Institute Management Software',
    welcomeBadgeText: 'Welcome To',
    productByLabel: 'A PRODUCT OF',
    companyName: 'Institute Portal',
    copyrightText: '© 2026 Institute Portal · All rights reserved',
    portalLogoDataUrl: '',
    companyLogoDataUrl: '',
    phone: '',
    whatsapp: '',
    email: '',
    facebookUrl: '',
    youtubeUrl: '',
    linkedinUrl: '',
  };
}
