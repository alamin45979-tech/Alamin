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
    title: 'Student Management',
    groups: [
      {
        id: 'grp-student-info',
        label: 'Student Info',
        moduleId: 'students',
        children: [
          {
            id: 'nav-stu-reg',
            label: 'Registration',
            screen: 'stu-enrollment',
            moduleId: 'students',
            children: [
              { id: 'nav-stu-enroll', label: 'Enrollment Form', screen: 'stu-enrollment', moduleId: 'students' },
              { id: 'nav-stu-excel', label: 'Excel Form', screen: 'stu-excel', moduleId: 'students' },
            ],
          },
          {
            id: 'nav-stu-update',
            label: 'Update',
            screen: 'stu-update-basic',
            moduleId: 'students',
            children: [
              { id: 'nav-stu-update-basic', label: 'Basic Info', screen: 'stu-update-basic', moduleId: 'students' },
              { id: 'nav-stu-update-academic', label: 'Academic Info', screen: 'stu-update-academic', moduleId: 'students' },
              { id: 'nav-stu-update-id', label: 'Student ID', screen: 'stu-update-id', moduleId: 'students' },
              { id: 'nav-stu-update-other', label: 'Other Info', screen: 'stu-update-other', moduleId: 'students' },
              { id: 'nav-stu-update-status', label: 'Status', screen: 'stu-update-status', moduleId: 'students' },
            ],
          },
          {
            id: 'nav-stu-promo-folder',
            label: 'Promotion',
            screen: 'stu-promo-merit',
            moduleId: 'students',
            children: [
              { id: 'nav-stu-promo-merit', label: 'With Merit', screen: 'stu-promo-merit', moduleId: 'students' },
              { id: 'nav-stu-promo-without', label: 'Without Merit', screen: 'stu-promo-without', moduleId: 'students' },
              { id: 'nav-stu-promo-pushback', label: 'Promotion Pushback', screen: 'stu-promo-pushback', moduleId: 'students' },
            ],
          },
          {
            id: 'nav-stu-report-folder',
            label: 'Report',
            screen: 'stu-rep-list',
            moduleId: 'students',
            children: [
              {
                id: 'nav-stu-report-summary',
                label: 'Summary',
                screen: 'stu-rep-total',
                moduleId: 'students',
                children: [
                  { id: 'nav-stu-rep-total', label: 'Total Student', screen: 'stu-rep-total', moduleId: 'students' },
                  { id: 'nav-stu-rep-gender', label: 'Gender Info', screen: 'stu-rep-gender', moduleId: 'students' },
                  { id: 'nav-stu-rep-religion', label: 'Religion Info', screen: 'stu-rep-religion', moduleId: 'students' },
                ],
              },
              {
                id: 'nav-stu-report-details',
                label: 'Details',
                screen: 'stu-rep-list',
                moduleId: 'students',
                children: [
                  { id: 'nav-stu-list', label: 'Student List', screen: 'stu-rep-list', moduleId: 'students' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'grp-student-attendance',
        label: 'Student Attendance',
        moduleId: 'students',
        children: [
          {
            id: 'nav-att-settings',
            label: 'Settings',
            screen: 'att-time-day',
            moduleId: 'students',
            children: [
              {
                id: 'nav-att-time-folder',
                label: 'Attendance Time Setup',
                screen: 'att-time-day',
                moduleId: 'students',
                children: [
                  { id: 'nav-att-time-day', label: 'Day Wise', screen: 'att-time-day', moduleId: 'students' },
                ],
              },
              { id: 'nav-att-id-map', label: 'ID Mapping', screen: 'att-id-map', moduleId: 'students' },
            ],
          },
          {
            id: 'nav-att-take-folder',
            label: 'Take Attendance',
            screen: 'att-take',
            moduleId: 'students',
            children: [
              { id: 'nav-stu-att', label: 'Day Wise', screen: 'att-take', moduleId: 'students' },
              { id: 'nav-att-take-exam', label: 'Exam Attendance', screen: 'att-take-exam', moduleId: 'students' },
            ],
          },
          {
            id: 'nav-att-leave-folder',
            label: 'Leave Manage',
            screen: 'att-leave',
            moduleId: 'students',
            children: [
              { id: 'nav-att-leave-type', label: 'Leave Type', screen: 'att-leave-type', moduleId: 'students' },
              { id: 'nav-stu-leave', label: 'Leave Manage', screen: 'att-leave', moduleId: 'students' },
            ],
          },
          {
            id: 'nav-att-report-folder',
            label: 'Report',
            screen: 'att-rep-section',
            moduleId: 'students',
            children: [
              {
                id: 'nav-att-rep-blank',
                label: 'Blank Sheets',
                screen: 'att-blank-daily',
                moduleId: 'students',
                children: [
                  { id: 'nav-att-blank-daily', label: 'Attendance blank sheet', screen: 'att-blank-daily', moduleId: 'students' },
                  { id: 'nav-att-blank-exam', label: 'Exam attendance blank sheet', screen: 'att-blank-exam', moduleId: 'students' },
                ],
              },
              {
                id: 'nav-att-rep-details',
                label: 'Details Info.',
                screen: 'att-rep-student',
                moduleId: 'students',
                children: [
                  { id: 'nav-att-rep-student', label: 'Student Wise', screen: 'att-rep-student', moduleId: 'students' },
                  { id: 'nav-att-rep-section', label: 'Section Wise', screen: 'att-rep-section', moduleId: 'students' },
                  { id: 'nav-att-rep-sheet', label: 'Attendance Sheet', screen: 'att-rep-sheet', moduleId: 'students' },
                  { id: 'nav-att-rep-leave', label: 'Leave Info.', screen: 'att-rep-leave', moduleId: 'students' },
                ],
              },
              {
                id: 'nav-att-rep-device',
                label: 'Device Report',
                screen: 'att-device-log',
                moduleId: 'students',
                children: [
                  { id: 'nav-att-device-log', label: 'Device Data Log', screen: 'att-device-log', moduleId: 'students' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'HR Management',
    groups: [
      {
        id: 'grp-hr',
        label: 'Human Resource',
        moduleId: 'hr',
        children: [
          { id: 'nav-hr-settings', label: 'Settings', screen: 'hr-settings', moduleId: 'hr' },
          {
            id: 'nav-hr-reg',
            label: 'Registration',
            screen: 'hr-enrollment-form',
            moduleId: 'hr',
            children: [
              { id: 'nav-hr-enroll', label: 'Enrollment Form', screen: 'hr-enrollment-form', moduleId: 'hr' },
              { id: 'nav-hr-excel', label: 'Excel Form', screen: 'hr-excel-form', moduleId: 'hr' },
            ],
          },
          {
            id: 'nav-hr-update',
            label: 'Update',
            screen: 'hr-profile',
            moduleId: 'hr',
            children: [
              { id: 'nav-hr-profile', label: 'HR Profile', screen: 'hr-profile', moduleId: 'hr' },
              { id: 'nav-hr-status', label: 'Status', screen: 'hr-status', moduleId: 'hr' },
            ],
          },
          {
            id: 'nav-hr-assign-folder',
            label: 'Assign',
            screen: 'hr-subject-teacher',
            moduleId: 'hr',
            children: [
              { id: 'nav-hr-subject-teacher', label: 'Subject Teacher', screen: 'hr-subject-teacher', moduleId: 'hr' },
              { id: 'nav-hr-account-mapping', label: 'Account Mapping', screen: 'hr-account-mapping', moduleId: 'hr' },
              { id: 'nav-hr-class-teacher', label: 'Class Teacher', screen: 'hr-class-teacher', moduleId: 'hr' },
            ],
          },
          {
            id: 'nav-hr-report-folder',
            label: 'Report',
            screen: 'hr-teacher-list',
            moduleId: 'hr',
            children: [
              { id: 'nav-hr-assigned-subjects', label: 'Assigned Subjects', screen: 'hr-assigned-subjects', moduleId: 'hr' },
              { id: 'nav-hr-teacher-list', label: 'Teacher List', screen: 'hr-teacher-list', moduleId: 'hr' },
            ],
          },
          { id: 'nav-hr-payroll', label: 'Payroll & Payslips', screen: 'hr-payroll', moduleId: 'hr' },
        ],
      },
      {
        id: 'grp-hr-attendance',
        label: 'HR Attendance',
        moduleId: 'hr',
        children: [
          {
            id: 'nav-hr-att-settings',
            label: 'Settings',
            screen: 'hr-att-type',
            moduleId: 'hr',
            children: [
              { id: 'nav-hr-att-type', label: 'Attendance Type', screen: 'hr-att-type', moduleId: 'hr' },
              { id: 'nav-hr-att-time', label: 'Time Setup', screen: 'hr-att-time-setup', moduleId: 'hr' },
              { id: 'nav-hr-att-id-map', label: 'ID Mapping', screen: 'hr-att-id-mapping', moduleId: 'hr' },
            ],
          },
          { id: 'nav-hr-take-att', label: 'Take Attendance', screen: 'hr-take-attendance', moduleId: 'hr' },
          {
            id: 'nav-hr-leave-folder',
            label: 'Leave Manage',
            screen: 'hr-leave-manage',
            moduleId: 'hr',
            children: [
              { id: 'nav-hr-leave-type', label: 'Leave Type', screen: 'hr-leave-type', moduleId: 'hr' },
              { id: 'nav-hr-leave-manage', label: 'Leave Manage', screen: 'hr-leave-manage', moduleId: 'hr' },
            ],
          },
          {
            id: 'nav-hr-att-report-folder',
            label: 'Report',
            screen: 'hr-att-record',
            moduleId: 'hr',
            children: [
              {
                id: 'nav-hr-att-details',
                label: 'Details Info',
                screen: 'hr-att-record',
                moduleId: 'hr',
                children: [
                  { id: 'nav-hr-att-record', label: 'Attendance record', screen: 'hr-att-record', moduleId: 'hr' },
                  { id: 'nav-hr-leave-info', label: 'Leave Info', screen: 'hr-leave-info', moduleId: 'hr' },
                ],
              },
              {
                id: 'nav-hr-att-device',
                label: 'Device Report',
                screen: 'hr-device-log',
                moduleId: 'hr',
                children: [
                  { id: 'nav-hr-device-log', label: 'Device Data Log', screen: 'hr-device-log', moduleId: 'hr' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Exam Management',
    groups: [
      {
        id: 'grp-class-test',
        label: 'Class Test',
        moduleId: 'exams',
        children: [
          {
            id: 'nav-ct-setting',
            label: 'Setting',
            screen: 'ct-create',
            moduleId: 'exams',
            children: [
              { id: 'nav-ct-create', label: 'Create', screen: 'ct-create', moduleId: 'exams' },
              { id: 'nav-ct-assign', label: 'Assign', screen: 'ct-assign', moduleId: 'exams' },
            ],
          },
          {
            id: 'nav-ct-mark-entry',
            label: 'Mark Entry',
            screen: 'ct-mark-section',
            moduleId: 'exams',
            children: [
              { id: 'nav-ct-mark-section', label: 'Section Wise', screen: 'ct-mark-section', moduleId: 'exams' },
            ],
          },
          {
            id: 'nav-ct-report',
            label: 'Report',
            screen: 'ct-list-section',
            moduleId: 'exams',
            children: [
              {
                id: 'nav-ct-mark-list',
                label: 'Mark List',
                screen: 'ct-list-section',
                moduleId: 'exams',
                children: [
                  { id: 'nav-ct-list-section', label: 'Section Wise', screen: 'ct-list-section', moduleId: 'exams' },
                ],
              },
              { id: 'nav-ct-tabulation', label: 'Tabulation Sheet', screen: 'ct-tabulation', moduleId: 'exams' },
              {
                id: 'nav-ct-marksheet',
                label: 'Mark Sheet',
                screen: 'ct-marksheet-section',
                moduleId: 'exams',
                children: [
                  { id: 'nav-ct-marksheet-section', label: 'Section Wise', screen: 'ct-marksheet-section', moduleId: 'exams' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'grp-semester-exam',
        label: 'Semester Exam',
        moduleId: 'exams',
        children: [
          {
            id: 'nav-sem-setting',
            label: 'Exam Setting',
            screen: 'sem-exam-create',
            moduleId: 'exams',
            children: [
              {
                id: 'nav-sem-startup',
                label: 'Exam Startup',
                screen: 'sem-exam-create',
                moduleId: 'exams',
                children: [
                  { id: 'nav-sem-exam-create', label: 'Exam Create', screen: 'sem-exam-create', moduleId: 'exams' },
                  { id: 'nav-sem-exam-assign', label: 'Exam Assign', screen: 'sem-exam-assign', moduleId: 'exams' },
                  { id: 'nav-sem-exam-code', label: 'Exam Code', screen: 'sem-exam-code', moduleId: 'exams' },
                  { id: 'nav-sem-exam-grade', label: 'Exam Grade', screen: 'sem-exam-grade', moduleId: 'exams' },
                  { id: 'nav-sem-ct-mapping', label: 'Class Test Mapping', screen: 'sem-ct-mapping', moduleId: 'exams' },
                ],
              },
              { id: 'nav-sem-exam-configure', label: 'Exam Configure', screen: 'sem-exam-configure', moduleId: 'exams' },
              { id: 'nav-sem-mark-configure', label: 'Mark Configure', screen: 'sem-mark-configure', moduleId: 'exams' },
              {
                id: 'nav-sem-additional',
                label: 'Additional Assessment',
                screen: 'sem-add-attendance',
                moduleId: 'exams',
                children: [
                  { id: 'nav-sem-add-attendance', label: 'Attendance', screen: 'sem-add-attendance', moduleId: 'exams' },
                  { id: 'nav-sem-add-cocurricular', label: 'Co-Curricular Activities', screen: 'sem-add-cocurricular', moduleId: 'exams' },
                ],
              },
              { id: 'nav-sem-exam-date', label: 'Exam Date Configure', screen: 'sem-exam-date', moduleId: 'exams' },
              { id: 'nav-sem-manual-att', label: 'Manual Attendance Count', screen: 'sem-manual-att', moduleId: 'exams' },
              { id: 'nav-sem-grace-mark', label: 'Grace Mark Config', screen: 'sem-grace-mark', moduleId: 'exams' },
            ],
          },
          { id: 'nav-sem-mark-input', label: 'Mark Input', screen: 'sem-mark-input', moduleId: 'exams' },
          {
            id: 'nav-sem-process',
            label: 'Process',
            screen: 'sem-mark-process',
            moduleId: 'exams',
            children: [
              { id: 'nav-sem-mark-process', label: 'Mark Process', screen: 'sem-mark-process', moduleId: 'exams' },
              { id: 'nav-sem-result-process', label: 'Result Process', screen: 'sem-result-process', moduleId: 'exams' },
              { id: 'nav-sem-merit-process', label: 'Merit Process', screen: 'sem-merit-process', moduleId: 'exams' },
            ],
          },
          {
            id: 'nav-sem-reports',
            label: 'Reports',
            screen: 'sem-rep-merit-list',
            moduleId: 'exams',
            children: [
              {
                id: 'nav-sem-rep-blank',
                label: 'Blank Sheet',
                screen: 'sem-rep-blank-markinput',
                moduleId: 'exams',
                children: [
                  { id: 'nav-sem-rep-blank-markinput', label: 'Mark Input', screen: 'sem-rep-blank-markinput', moduleId: 'exams' },
                ],
              },
              {
                id: 'nav-sem-rep-summary',
                label: 'Summary',
                screen: 'sem-rep-passfail',
                moduleId: 'exams',
                children: [
                  { id: 'nav-sem-rep-unassigned', label: 'Unassigned Marks', screen: 'sem-rep-unassigned', moduleId: 'exams' },
                  { id: 'nav-sem-rep-passfail', label: 'Pass/Fail Info', screen: 'sem-rep-passfail', moduleId: 'exams' },
                  { id: 'nav-sem-rep-grading', label: 'Grading Info', screen: 'sem-rep-grading', moduleId: 'exams' },
                ],
              },
              {
                id: 'nav-sem-rep-details',
                label: 'Details',
                screen: 'sem-rep-merit-list',
                moduleId: 'exams',
                children: [
                  { id: 'nav-sem-rep-merit-list', label: 'Merit List', screen: 'sem-rep-merit-list', moduleId: 'exams' },
                  { id: 'nav-sem-rep-result-info', label: 'Result Info', screen: 'sem-rep-result-info', moduleId: 'exams' },
                  { id: 'nav-sem-rep-fail-list', label: 'Fail List', screen: 'sem-rep-fail-list', moduleId: 'exams' },
                ],
              },
              {
                id: 'nav-sem-rep-layout',
                label: 'Exam Layout',
                screen: 'sem-rep-tabulation',
                moduleId: 'exams',
                children: [
                  { id: 'nav-sem-rep-tabulation', label: 'Tabulation Sheet', screen: 'sem-rep-tabulation', moduleId: 'exams' },
                  { id: 'nav-sem-rep-marksheet', label: 'Mark Sheet', screen: 'sem-rep-marksheet', moduleId: 'exams' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'grp-combined-result',
        label: 'Combined Result',
        moduleId: 'exams',
        children: [
          {
            id: 'nav-comb-setting',
            label: 'Setting',
            screen: 'comb-create',
            moduleId: 'exams',
            children: [
              { id: 'nav-comb-create', label: 'Create Name', screen: 'comb-create', moduleId: 'exams' },
              { id: 'nav-comb-assign', label: 'Assign Exam', screen: 'comb-assign', moduleId: 'exams' },
              { id: 'nav-comb-config', label: 'Configuration', screen: 'comb-config', moduleId: 'exams' },
            ],
          },
          {
            id: 'nav-comb-process',
            label: 'Process',
            screen: 'comb-result-process',
            moduleId: 'exams',
            children: [
              { id: 'nav-comb-result-process', label: 'Result Process', screen: 'comb-result-process', moduleId: 'exams' },
              { id: 'nav-comb-merit-process', label: 'Merit Process', screen: 'comb-merit-process', moduleId: 'exams' },
            ],
          },
          {
            id: 'nav-comb-report',
            label: 'Report',
            screen: 'comb-rep-merit-list',
            moduleId: 'exams',
            children: [
              {
                id: 'nav-comb-rep-details',
                label: 'Details',
                screen: 'comb-rep-merit-list',
                moduleId: 'exams',
                children: [
                  { id: 'nav-comb-rep-merit-list', label: 'Merit List', screen: 'comb-rep-merit-list', moduleId: 'exams' },
                  { id: 'nav-comb-rep-fail-list', label: 'Fail List', screen: 'comb-rep-fail-list', moduleId: 'exams' },
                ],
              },
              {
                id: 'nav-comb-rep-layout',
                label: 'Exam Layout',
                screen: 'comb-rep-tabulation',
                moduleId: 'exams',
                children: [
                  { id: 'nav-comb-rep-tabulation', label: 'Tabulation Sheet', screen: 'comb-rep-tabulation', moduleId: 'exams' },
                  { id: 'nav-comb-rep-marksheet', label: 'Mark Sheet', screen: 'comb-rep-marksheet', moduleId: 'exams' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Account Management',
    groups: [
      {
        id: 'grp-fees',
        label: 'Fees Management',
        moduleId: 'fees',
        children: [
          {
            id: 'nav-fee-settings',
            label: 'Settings',
            screen: 'fee-startup',
            moduleId: 'fees',
            children: [
              { id: 'nav-fee-startup', label: 'Fee Startup', screen: 'fee-startup', moduleId: 'fees' },
              { id: 'nav-fee-mapping', label: 'Fee Mapping', screen: 'fee-mapping', moduleId: 'fees' },
              { id: 'nav-fee-amount-setup', label: 'Amount Setup', screen: 'fee-amount-setup', moduleId: 'fees' },
              { id: 'nav-fee-date-setup', label: 'Date Setup', screen: 'fee-date-setup', moduleId: 'fees' },
              {
                id: 'nav-fee-remove',
                label: 'Fee Remove',
                screen: 'fee-remove-head',
                moduleId: 'fees',
                children: [
                  { id: 'nav-fee-remove-head', label: 'Fee Head', screen: 'fee-remove-head', moduleId: 'fees' },
                  { id: 'nav-fee-remove-subhead', label: 'Fee SubHead', screen: 'fee-remove-subhead', moduleId: 'fees' },
                ],
              },
            ],
          },
          {
            id: 'nav-fee-waiver-folder',
            label: 'Waiver',
            screen: 'fee-waiver',
            moduleId: 'fees',
            children: [
              { id: 'nav-fee-waiver', label: 'Fee Waiver', screen: 'fee-waiver', moduleId: 'fees' },
            ],
          },
          {
            id: 'nav-fee-collection-folder',
            label: 'Fee Collection',
            screen: 'fee-quick-collect',
            moduleId: 'fees',
            children: [
              { id: 'nav-fee-quick-collect', label: 'Quick Collection', screen: 'fee-quick-collect', moduleId: 'fees' },
            ],
          },
          {
            id: 'nav-fee-report-folder',
            label: 'Report',
            screen: 'fee-rep-ratio',
            moduleId: 'fees',
            children: [
              {
                id: 'nav-fee-rep-summary',
                label: 'Summary',
                screen: 'fee-rep-ratio',
                moduleId: 'fees',
                children: [
                  { id: 'nav-fee-rep-ratio', label: 'Payment Ratio', screen: 'fee-rep-ratio', moduleId: 'fees' },
                  { id: 'nav-fee-rep-headwise', label: 'Head Wise Report', screen: 'fee-rep-headwise', moduleId: 'fees' },
                ],
              },
              {
                id: 'nav-fee-rep-details',
                label: 'Details',
                screen: 'fee-rep-portfolio',
                moduleId: 'fees',
                children: [
                  { id: 'nav-fee-rep-portfolio', label: 'Fees Portfolio', screen: 'fee-rep-portfolio', moduleId: 'fees' },
                  { id: 'nav-fee-rep-paid', label: 'Paid Info', screen: 'fee-rep-paid', moduleId: 'fees' },
                  { id: 'nav-fee-rep-unpaid', label: 'Unpaid Info', screen: 'fee-rep-unpaid', moduleId: 'fees' },
                  { id: 'nav-fee-rep-waiver', label: 'Waiver Info', screen: 'fee-rep-waiver', moduleId: 'fees' },
                  { id: 'nav-fee-rep-remove', label: 'Fee Remove Info', screen: 'fee-rep-remove', moduleId: 'fees' },
                ],
              },
              {
                id: 'nav-fee-rep-online-folder',
                label: 'Online Payment',
                screen: 'fee-rep-online',
                moduleId: 'fees',
                children: [
                  { id: 'nav-fee-rep-online', label: 'Details', screen: 'fee-rep-online', moduleId: 'fees' },
                ],
              },
            ],
          },
          {
            id: 'nav-fee-delete-folder',
            label: 'Delete',
            screen: 'fee-delete-collection',
            moduleId: 'fees',
            children: [
              { id: 'nav-fee-delete-collection', label: 'Fee Collection', screen: 'fee-delete-collection', moduleId: 'fees' },
            ],
          },
        ],
      },
      {
        id: 'grp-open-payment',
        label: 'Open Payment',
        moduleId: 'fees',
        children: [
          {
            id: 'nav-op-settings',
            label: 'Settings',
            screen: 'op-link-manage',
            moduleId: 'fees',
            children: [
              { id: 'nav-op-link-manage', label: 'Link Manage', screen: 'op-link-manage', moduleId: 'fees' },
              { id: 'nav-op-fee-config', label: 'Fee Configure', screen: 'op-fee-config', moduleId: 'fees' },
            ],
          },
          {
            id: 'nav-op-report',
            label: 'Report',
            screen: 'op-rep-transaction',
            moduleId: 'fees',
            children: [
              { id: 'nav-op-rep-transaction', label: 'Transaction', screen: 'op-rep-transaction', moduleId: 'fees' },
            ],
          },
        ],
      },
      {
        id: 'grp-accounts',
        label: 'General Accounts',
        moduleId: 'accounts',
        children: [
          {
            id: 'nav-acc-voucher-entry',
            label: 'Voucher Entry',
            screen: 'acc-v-payment',
            moduleId: 'accounts',
            children: [
              { id: 'nav-acc-v-payment', label: 'Payment', screen: 'acc-v-payment', moduleId: 'accounts' },
              { id: 'nav-acc-v-receipt', label: 'Receipt', screen: 'acc-v-receipt', moduleId: 'accounts' },
              { id: 'nav-acc-v-contra', label: 'Contra', screen: 'acc-v-contra', moduleId: 'accounts' },
              { id: 'nav-acc-v-journal', label: 'Journal', screen: 'acc-v-journal', moduleId: 'accounts' },
              { id: 'nav-acc-v-transfer', label: 'Fund Transfer', screen: 'acc-v-transfer', moduleId: 'accounts' },
              { id: 'nav-acc-v-delete', label: 'Voucher Delete', screen: 'acc-v-delete', moduleId: 'accounts' },
            ],
          },
          {
            id: 'nav-acc-core-reports',
            label: 'Core Reports',
            screen: 'acc-rep-balance',
            moduleId: 'accounts',
            children: [
              { id: 'nav-acc-rep-balance', label: 'Balance Sheet', screen: 'acc-rep-balance', moduleId: 'accounts' },
              { id: 'nav-acc-rep-trial', label: 'Trial Balance', screen: 'acc-rep-trial', moduleId: 'accounts' },
              { id: 'nav-acc-rep-income', label: 'Income Statement', screen: 'acc-rep-income', moduleId: 'accounts' },
              { id: 'nav-acc-rep-book', label: 'Account Book', screen: 'acc-rep-book', moduleId: 'accounts' },
              { id: 'nav-acc-rep-cashflow', label: 'Cash Flow Statement', screen: 'acc-rep-cashflow', moduleId: 'accounts' },
            ],
          },
          {
            id: 'nav-acc-tx-reports',
            label: 'Transaction Reports',
            screen: 'acc-tx-voucher',
            moduleId: 'accounts',
            children: [
              { id: 'nav-acc-tx-voucher', label: 'Voucher Wise', screen: 'acc-tx-voucher', moduleId: 'accounts' },
              { id: 'nav-acc-tx-user', label: 'User Wise', screen: 'acc-tx-user', moduleId: 'accounts' },
              { id: 'nav-acc-tx-transfer', label: 'Fund Transfer', screen: 'acc-tx-transfer', moduleId: 'accounts' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Routine Management',
    groups: [
      {
        id: 'grp-routine',
        label: 'Routine',
        moduleId: 'routine',
        children: [
          {
            id: 'nav-rt-create',
            label: 'Create Routine',
            screen: 'rt-create-class',
            moduleId: 'routine',
            children: [
              { id: 'nav-rt-create-class', label: 'Class Routine', screen: 'rt-create-class', moduleId: 'routine' },
              { id: 'nav-rt-create-exam', label: 'Exam Routine', screen: 'rt-create-exam', moduleId: 'routine' },
            ],
          },
          {
            id: 'nav-rt-report',
            label: 'Report',
            screen: 'rt-rep-student',
            moduleId: 'routine',
            children: [
              {
                id: 'nav-rt-rep-class-folder',
                label: 'Class Routine',
                screen: 'rt-rep-student',
                moduleId: 'routine',
                children: [
                  { id: 'nav-rt-rep-student', label: 'Student Routine', screen: 'rt-rep-student', moduleId: 'routine' },
                  { id: 'nav-rt-rep-hr', label: 'HR Routine', screen: 'rt-rep-hr', moduleId: 'routine' },
                ],
              },
              {
                id: 'nav-rt-rep-exam-folder',
                label: 'Exam Routine',
                screen: 'rt-rep-exam',
                moduleId: 'routine',
                children: [
                  { id: 'nav-rt-rep-exam', label: 'Exam Routine', screen: 'rt-rep-exam', moduleId: 'routine' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Layout Management',
    groups: [
      {
        id: 'grp-layout',
        label: 'Layout & Certificate',
        moduleId: 'layout',
        children: [
          { id: 'nav-ly-template-config', label: 'Template Config', screen: 'ly-template-config', moduleId: 'layout' },
          {
            id: 'nav-ly-generate',
            label: 'Generate Template',
            screen: 'ly-student-id',
            moduleId: 'layout',
            children: [
              { id: 'nav-ly-student-id', label: 'Student ID Card', screen: 'ly-student-id', moduleId: 'layout' },
              { id: 'nav-ly-hr-id', label: 'HR ID Card', screen: 'ly-hr-id', moduleId: 'layout' },
              { id: 'nav-ly-admit-card', label: 'Admit Card', screen: 'ly-admit-card', moduleId: 'layout' },
              { id: 'nav-ly-seat-card', label: 'Seat Card', screen: 'ly-seat-card', moduleId: 'layout' },
              { id: 'nav-ly-tc', label: 'Transfer Certificate', screen: 'ly-tc', moduleId: 'layout' },
              { id: 'nav-ly-testimonial', label: 'Testimonial', screen: 'ly-testimonial', moduleId: 'layout' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Message & Notification',
    groups: [
      {
        id: 'grp-messages',
        label: 'Message',
        moduleId: 'messages',
        children: [
          {
            id: 'nav-msg-create',
            label: 'Create',
            screen: 'msg-tpl-general',
            moduleId: 'messages',
            children: [
              { id: 'nav-msg-tpl-general', label: 'General Template', screen: 'msg-tpl-general', moduleId: 'messages' },
              { id: 'nav-msg-tpl-custom', label: 'Custom Template', screen: 'msg-tpl-custom', moduleId: 'messages' },
              { id: 'nav-msg-phonebook', label: 'Phone Book', screen: 'msg-phonebook', moduleId: 'messages' },
              { id: 'nav-msg-purchase-sms', label: 'Purchase SMS', screen: 'msg-purchase-sms', moduleId: 'messages' },
            ],
          },
          {
            id: 'nav-msg-send',
            label: 'Send SMS',
            screen: 'msg-send-notification',
            moduleId: 'messages',
            children: [
              { id: 'nav-msg-send-notification', label: 'Notification Wise', screen: 'msg-send-notification', moduleId: 'messages' },
              { id: 'nav-msg-send-person', label: 'Person Wise', screen: 'msg-send-person', moduleId: 'messages' },
            ],
          },
          {
            id: 'nav-msg-report',
            label: 'Report',
            screen: 'msg-rep-sent',
            moduleId: 'messages',
            children: [
              { id: 'nav-msg-rep-sent', label: 'Send SMS', screen: 'msg-rep-sent', moduleId: 'messages' },
              { id: 'nav-msg-rep-purchase', label: 'Purchase SMS', screen: 'msg-rep-purchase', moduleId: 'messages' },
            ],
          },
        ],
      },
    ],
  },
  {
    title: 'Administration',
    groups: [
      {
        id: 'grp-user-management',
        label: 'User Management',
        moduleId: 'settings',
        children: [
          {
            id: 'nav-um-role-folder',
            label: 'Role & Permission',
            screen: 'um-create-role',
            moduleId: 'settings',
            children: [
              { id: 'nav-um-create-role', label: 'Create Role', screen: 'um-create-role', moduleId: 'settings' },
              { id: 'nav-um-create-user', label: 'Create User', screen: 'um-create-user', moduleId: 'settings' },
            ],
          },
          { id: 'nav-um-auto-enroll', label: 'Auto Enroll', screen: 'um-auto-enroll', moduleId: 'settings' },
        ],
      },
      {
        id: 'grp-online-admission',
        label: 'Online Admission',
        moduleId: 'admission',
        children: [
          {
            id: 'nav-adm-setting',
            label: 'Setting',
            screen: 'adm-config',
            moduleId: 'admission',
            children: [
              { id: 'nav-adm-link-manage', label: 'Link Manage', screen: 'adm-link-manage', moduleId: 'admission' },
              { id: 'nav-adm-subject-mapping', label: 'Subject Mapping', screen: 'adm-subject-mapping', moduleId: 'admission' },
              { id: 'nav-adm-fee-config', label: 'Fee Config', screen: 'adm-fee-config', moduleId: 'admission' },
              { id: 'nav-adm-config', label: 'Admission Config', screen: 'adm-config', moduleId: 'admission' },
            ],
          },
          {
            id: 'nav-adm-process',
            label: 'Process',
            screen: 'adm-admit-student',
            moduleId: 'admission',
            children: [
              { id: 'nav-adm-admit-student', label: 'Admit Student', screen: 'adm-admit-student', moduleId: 'admission' },
              { id: 'nav-adm-exam-marks', label: 'Admission Exam Marks', screen: 'adm-exam-marks', moduleId: 'admission' },
            ],
          },
          {
            id: 'nav-adm-report',
            label: 'Report',
            screen: 'adm-rep-fund',
            moduleId: 'admission',
            children: [
              { id: 'nav-adm-rep-fund', label: 'Fund Wise Report', screen: 'adm-rep-fund', moduleId: 'admission' },
              {
                id: 'nav-adm-rep-applicant',
                label: 'Applicant',
                screen: 'adm-rep-applicant-info',
                moduleId: 'admission',
                children: [
                  { id: 'nav-adm-rep-applicant-info', label: 'Applicant Info', screen: 'adm-rep-applicant-info', moduleId: 'admission' },
                  { id: 'nav-adm-rep-register', label: 'Admission Register', screen: 'adm-rep-register', moduleId: 'admission' },
                ],
              },
              {
                id: 'nav-adm-rep-payment',
                label: 'Payment Info',
                screen: 'adm-rep-collection',
                moduleId: 'admission',
                children: [
                  { id: 'nav-adm-rep-collection', label: 'Collection Info', screen: 'adm-rep-collection', moduleId: 'admission' },
                ],
              },
              {
                id: 'nav-adm-rep-subject-folder',
                label: 'Subject',
                screen: 'adm-rep-subject',
                moduleId: 'admission',
                children: [
                  { id: 'nav-adm-rep-subject', label: 'Subject Details', screen: 'adm-rep-subject', moduleId: 'admission' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'grp-help-mate',
        label: 'Help Mate',
        moduleId: 'dashboard',
        children: [
          { id: 'nav-help-support', label: 'Support Portal', screen: 'help-support', moduleId: 'dashboard' },
          { id: 'nav-subscription', label: 'Subscription Info', screen: 'help-subscription', moduleId: 'dashboard' },
          { id: 'nav-help-billing', label: 'Billing Info', screen: 'help-billing', moduleId: 'dashboard' },
          { id: 'nav-help-token', label: 'Token Submit', screen: 'help-token', moduleId: 'dashboard' },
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
