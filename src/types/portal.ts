export type InstituteType = 'School' | 'High School' | 'College' | 'Madrasah' | 'Combined';

export type InstituteStatus = 'active' | 'suspended';

export type MemberRole = 'admin' | 'teacher' | 'accountant' | 'staff';

export type PortalModuleId =
  | 'dashboard'
  | 'students'
  | 'hr'
  | 'exams'
  | 'fees'
  | 'accounts'
  | 'routine'
  | 'layout'
  | 'messages'
  | 'admission'
  | 'settings';

export interface InstituteStats {
  totalStudents: number;
  activeStudents: number;
  maleStudents: number;
  femaleStudents: number;
  otherStudents: number;
  totalStaff: number;
  activeExams: number;
  feeCollectedMonth: number;
  feeDueTotal: number;
}

export interface Institute {
  id: string;
  code: string;
  name: string;
  nameBn?: string;
  district?: string;
  upazila?: string;
  instituteType: InstituteType;
  address: string;
  email: string;
  phone: string;
  principalName: string;
  logoInitials: string;
  logoDataUrl?: string;
  principalPhotoUrl?: string;
  status: InstituteStatus;
  planName: string;
  subscriptionExpiresAt: string;
  studentLimit: number;
  smsBalanceMasking: number;
  smsBalanceNonMasking: number;
  smsRate: number;
  portalUsername: string;
  enabledModules: PortalModuleId[];
  stats: InstituteStats;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InstituteClaim {
  claimId: string;
  instituteId: string;
  instituteName: string;
  username: string;
  role: MemberRole;
  active: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InstituteMember {
  uid: string;
  instituteId: string;
  email: string;
  displayName: string;
  username: string;
  role: MemberRole;
  claimId: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  activeInstituteId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GeneralConfigurationPayload {
  defaultSmsType: string;
  studentAttendanceType: string;
  hrAttendanceType: string;
  allowEditStudentBasicProfile: 'yes' | 'no';
  onlinePaymentMethod: string;
  enableFeesPaymentByWeb: 'yes' | 'no';
  duplicateRollAllow: 'yes' | 'no';
  allowBackdatedCollection: 'yes' | 'no';
  sendReceiptLinkWithPaidSms: 'yes' | 'no';
  realTimePresentSms: 'yes' | 'no';
  autoSmsInCollection: 'yes' | 'no';
  previousUnpaidFeeCheck: 'omit' | 'carry';
  quickCollectionReceiptType: string;
  paymentPortalReceiptType: string;
}

export interface AcademicMasterPayload {
  academicYears: string[];
  sessions: string[];
  departments: string[];
  classes: string[];
  shifts: string[];
  sections: string[];
  groups: string[];
  studentCategories?: string[];
  activeYear: string;
  generalConfig?: GeneralConfigurationPayload;
}

export interface ClassMappingRow {
  id: string;
  academicYear: string;
  session: string;
  department: string;
  className: string;
  shift: string;
  sections: string[];
  groups: string[];
  serial: number;
  active: boolean;
}

export interface ClassMappingsPayload {
  rows: ClassMappingRow[];
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  shortName?: string;
  department: string;
  subjectType: 'Compulsory' | 'Group' | 'Optional (4th)' | 'Practical';
  fullMarks: number;
  passMarks: number;
  active: boolean;
}

export interface PendingNewSubjectItem {
  id: string;
  code: string;
  name: string;
}

export interface SubjectConfigurationRow {
  id: string;
  academicYear: string;
  department: string;
  className: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  subjectType: SubjectItem['subjectType'];
  fullMarks: number;
  passMarks: number;
  serial: number;
  active: boolean;
}

export interface StudentFourthSubjectAssignment {
  id: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  group: string;
  studentId: string;
  studentCode: string;
  roll: string;
  studentName: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
}

export interface StudentIrregularSubjectAssignment {
  id: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  group: string;
  studentId: string;
  studentCode: string;
  roll: string;
  studentName: string;
  subjectIds: string[];
  subjectLabels: string[];
}

export interface SubjectsPayload {
  items: SubjectItem[];
  pendingNewSubjects?: PendingNewSubjectItem[];
  configurations?: SubjectConfigurationRow[];
  fourthSubjectAssignments?: StudentFourthSubjectAssignment[];
  irregularAssignments?: StudentIrregularSubjectAssignment[];
}

export interface CalendarHoliday {
  id: string;
  date: string;
  title: string;
  type: 'Public Holiday' | 'Custom Holiday' | 'Event';
}

export interface CalendarPayload {
  year: string;
  weekends: number[];
  holidays: CalendarHoliday[];
}

export interface StudentRegistryMeta {
  registryId: string;
  academicYear: string;
  department: string;
  className: string;
  count: number;
}

export interface StudentIndexPayload {
  registries: StudentRegistryMeta[];
}

export type StudentGender = 'Male' | 'Female' | 'Other';
export type StudentReligion = 'Islam' | 'Hinduism' | 'Christianity' | 'Buddhism' | 'Other';
export type StudentCategory = 'General' | 'Scholarship' | 'Special' | 'Residential';

export interface StudentRecord {
  id: string;
  studentCode: string;
  roll: string;
  name: string;
  gender: StudentGender;
  religion: StudentReligion;
  category: StudentCategory;
  academicYear: string;
  session: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  group: string;
  guardianName: string;
  guardianPhone: string;
  dateOfBirth: string;
  admissionDate: string;
  status: 'active' | 'inactive';
}

export interface StudentRegistryDoc {
  registryId: string;
  instituteId: string;
  academicYear: string;
  department: string;
  className: string;
  students: StudentRecord[];
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceSummaryCounts {
  present: number;
  absent: number;
  late: number;
  leave: number;
  total: number;
}

export interface AttendanceSheetDoc {
  sheetId: string;
  instituteId: string;
  date: string;
  attendanceMode: 'daily' | 'exam';
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  records: Record<string, AttendanceStatus>;
  summary: AttendanceSummaryCounts;
  markedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceSheetIndexEntry {
  sheetId: string;
  date: string;
  mode: 'daily' | 'exam';
  department: string;
  className: string;
  shift: string;
  section: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  total: number;
}

export interface AttendanceDailyTotal {
  present: number;
  absent: number;
  late: number;
  leave: number;
  totalMarked: number;
}

export interface AttendanceSummaryDoc {
  monthId: string;
  instituteId: string;
  dailyTotals: Record<string, AttendanceDailyTotal>;
  sheetIndex: Record<string, AttendanceSheetIndexEntry>;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaveTypeItem {
  id: string;
  name: string;
  maxDays: number;
}

export interface LeaveApplication {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  department: string;
  className: string;
  section: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'approved' | 'pending' | 'rejected';
}

export interface LeaveRecordDoc {
  yearId: string;
  instituteId: string;
  leaveTypes: LeaveTypeItem[];
  applications: LeaveApplication[];
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type StaffCategory = 'Teacher' | 'Admin Staff' | 'Accountant' | 'Support Staff';
export type StaffGender = 'Male' | 'Female' | 'Other';

export interface StaffMemberRecord {
  id: string;
  employeeCode: string;
  name: string;
  roleCategory: StaffCategory;
  designation: string;
  department: string;
  phone: string;
  email: string;
  gender: StaffGender;
  joiningDate: string;
  qualification: string;
  basicSalary: number;
  allowances: number;
  photoDataUrl?: string;
  status: 'active' | 'inactive';
}

export interface HrDirectoryPayload {
  staff: StaffMemberRecord[];
}

export interface ClassTeacherAssignment {
  id: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
}

export interface SubjectTeacherAssignment {
  id: string;
  academicYear: string;
  department: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
}

export interface HrAssignmentsPayload {
  classTeachers: ClassTeacherAssignment[];
  subjectTeachers: SubjectTeacherAssignment[];
}

export interface StaffAttendanceDoc {
  sheetId: string;
  instituteId: string;
  date: string;
  records: Record<string, AttendanceStatus>;
  summary: AttendanceSummaryCounts;
  markedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffLeaveApplication {
  id: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
  designation: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'approved' | 'pending' | 'rejected';
}

export interface StaffLeaveRecordDoc {
  yearId: string;
  instituteId: string;
  leaveTypes: LeaveTypeItem[];
  applications: StaffLeaveApplication[];
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PayrollEntry {
  staffId: string;
  employeeCode: string;
  name: string;
  designation: string;
  roleCategory: StaffCategory;
  basicSalary: number;
  allowances: number;
  bonus: number;
  deductions: number;
  netPay: number;
  status: 'paid' | 'pending';
  paidDate: string;
  paymentMethod: 'Cash' | 'Bank' | 'Mobile Banking';
  note: string;
}

export interface PayrollSheetDoc {
  monthId: string;
  instituteId: string;
  monthLabel: string;
  entries: PayrollEntry[];
  totalNetPay: number;
  totalPaid: number;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PermissionModuleKey =
  | 'students'
  | 'attendance'
  | 'hr'
  | 'payroll'
  | 'exams'
  | 'fees'
  | 'accounts'
  | 'settings';

export type PermissionLevel = 'none' | 'view' | 'edit';

export type RolePermissionMatrix = Record<
  'teacher' | 'accountant' | 'staff',
  Record<PermissionModuleKey, PermissionLevel>
>;

export interface RolePermissionsPayload {
  matrix: RolePermissionMatrix;
}

export type GradingScale = 'gpa5' | 'cgpa4';

export interface GradeRuleItem {
  minPct: number;
  grade: string;
  point: number;
}

export type ExamType = 'Class Test' | 'Half-Yearly' | 'Annual / Final' | 'Pre-Test' | 'In-Course';

export interface ExamTermRecord {
  id: string;
  academicYear: string;
  department: string;
  title: string;
  examType: ExamType;
  startDate: string;
  endDate: string;
  passMode: 'total' | 'component';
  published: boolean;
  active: boolean;
}

export interface ExamSetupPayload {
  gradingScale: GradingScale;
  gradeRules: GradeRuleItem[];
  exams: ExamTermRecord[];
}

export interface ExamStudentMarkEntry {
  written: number;
  mcq: number;
  practical: number;
  absent: boolean;
  total: number;
  percentage: number;
  grade: string;
  gpa: number;
  passed: boolean;
}

export interface ExamMarkSheetDoc {
  markSheetId: string;
  instituteId: string;
  examId: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  subjectType: 'Compulsory' | 'Group' | 'Optional (4th)' | 'Practical';
  fullMarks: number;
  passMarks: number;
  writtenMax: number;
  mcqMax: number;
  practicalMax: number;
  entries: Record<string, ExamStudentMarkEntry>;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExamResultSubjectCol {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  subjectType: 'Compulsory' | 'Group' | 'Optional (4th)' | 'Practical';
  fullMarks: number;
  passMarks: number;
}

export interface ExamStudentSubjectBreakdown {
  written: number;
  mcq: number;
  practical: number;
  total: number;
  fullMarks: number;
  grade: string;
  gpa: number;
  absent: boolean;
  passed: boolean;
}

export interface ExamStudentTabulationRow {
  studentId: string;
  studentCode: string;
  roll: string;
  name: string;
  group: string;
  subjects: Record<string, ExamStudentSubjectBreakdown>;
  totalObtained: number;
  totalFull: number;
  gpa: number;
  letterGrade: string;
  passed: boolean;
  meritPosition: number;
}

export interface ExamResultSummary {
  totalAppeared: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  highestTotal: number;
}

export interface ExamResultDoc {
  resultId: string;
  instituteId: string;
  examId: string;
  examTitle: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  gradingScale: GradingScale;
  subjectColumns: ExamResultSubjectCol[];
  rows: ExamStudentTabulationRow[];
  summary: ExamResultSummary;
  published: boolean;
  processedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FeeFrequency = 'Monthly' | 'One-Time' | 'Per-Exam';

export interface FeeHeadItem {
  id: string;
  name: string;
  frequency: FeeFrequency;
  active: boolean;
}

export interface FeeClassMappingItem {
  id: string;
  academicYear: string;
  department: string;
  className: string;
  feeHeadId: string;
  feeHeadName: string;
  amount: number;
  active: boolean;
}

export interface StudentFeeWaiverItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  department: string;
  className: string;
  feeHeadId: string;
  feeHeadName: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  reason: string;
  active: boolean;
}

export interface FeeConfigPayload {
  feeHeads: FeeHeadItem[];
  feeMappings: FeeClassMappingItem[];
  waivers: StudentFeeWaiverItem[];
}

export interface FeeReceiptLineItem {
  feeHeadId: string;
  feeHeadName: string;
  baseAmount: number;
  waiverAmount: number;
  netAmount: number;
  paidAmount: number;
}

export type FeePaymentMethod = 'Cash' | 'Bank' | 'Mobile Banking';

export interface FeeReceiptRecord {
  id: string;
  receiptNo: string;
  date: string;
  monthKey: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  roll: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  items: FeeReceiptLineItem[];
  totalBase: number;
  totalWaiver: number;
  totalPaid: number;
  paymentMethod: FeePaymentMethod;
  note: string;
  collectedByUid: string;
}

export interface FeeLedgerDoc {
  ledgerId: string;
  instituteId: string;
  academicYear: string;
  department: string;
  className: string;
  receipts: FeeReceiptRecord[];
  totalCollectedYear: number;
  monthTotals: Record<string, number>;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AccountHeadType = 'Income' | 'Expense';

export interface AccountHeadItem {
  id: string;
  code: string;
  name: string;
  type: AccountHeadType;
  active: boolean;
}

export interface AccountsSetupPayload {
  heads: AccountHeadItem[];
  openingCashBalance: number;
  openingBankBalance: number;
}

export type VoucherType = 'Income' | 'Expense' | 'Fund Transfer';
export type AccountPaymentMode = 'Cash' | 'Bank' | 'Mobile Banking';

export interface AccountVoucherRecord {
  id: string;
  voucherNo: string;
  date: string;
  voucherType: VoucherType;
  accountHeadId: string;
  accountHeadName: string;
  paymentMode: AccountPaymentMode;
  toMode: string;
  amount: number;
  description: string;
  reference: string;
  createdByUid: string;
}

export interface AccountLedgerDoc {
  monthId: string;
  instituteId: string;
  monthLabel: string;
  vouchers: AccountVoucherRecord[];
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClassRoutineSlot {
  id: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  section: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  roomNo: string;
}

export interface ExamRoutineSlot {
  id: string;
  examId: string;
  examTitle: string;
  academicYear: string;
  department: string;
  className: string;
  date: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  roomNo: string;
  invigilatorName: string;
}

export interface RoutineConfigPayload {
  classSlots: ClassRoutineSlot[];
  examSlots: ExamRoutineSlot[];
}

export interface LayoutConfigPayload {
  motto: string;
  principalTitle: string;
  controllerTitle: string;
  validYearText: string;
  tcHeaderNote: string;
}

export interface SmsTemplateItem {
  id: string;
  title: string;
  body: string;
}

export interface SmsConfigPayload {
  templates: SmsTemplateItem[];
}

export interface SmsLogEntry {
  id: string;
  date: string;
  channel: 'masking' | 'non-masking';
  audienceLabel: string;
  recipientCount: number;
  smsParts: number;
  creditsUsed: number;
  message: string;
  recipientsPreview: string[];
  status: 'Queued';
  sentByUid: string;
}

export interface SmsLogDoc {
  yearId: string;
  instituteId: string;
  logs: SmsLogEntry[];
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdmissionConfigPayload {
  admissionOpen: boolean;
  academicYear: string;
  applicationFee: number;
  notice: string;
  openClasses: string[];
}

export interface AdmissionApplication {
  id: string;
  trackingId: string;
  appliedDate: string;
  academicYear: string;
  department: string;
  className: string;
  shift: string;
  group: string;
  studentName: string;
  gender: StudentGender;
  religion: StudentReligion;
  dateOfBirth: string;
  guardianName: string;
  guardianPhone: string;
  previousSchool: string;
  address: string;
  status: 'pending' | 'approved' | 'enrolled' | 'rejected';
  enrolledStudentCode: string;
}

export interface AdmissionRecordDoc {
  yearId: string;
  instituteId: string;
  applications: AdmissionApplication[];
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AcademicConfigDoc<T> {
  instituteId: string;
  configType:
    | 'master'
    | 'mappings'
    | 'subjects'
    | 'calendar'
    | 'studentIndex'
    | 'hrDirectory'
    | 'hrAssignments'
    | 'rolePermissions'
    | 'examSetup'
    | 'feeConfig'
    | 'accountsSetup'
    | 'routineConfig'
    | 'layoutConfig'
    | 'smsConfig'
    | 'admissionConfig';
  payload: T;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ScreenId =
  | 'home'
  | 'dashboard'
  | 'ms-class-mapping'
  | 'ms-academic-calendar'
  | 'ms-institute-profile'
  | 'ms-startup'
  | 'ms-subjects'
  | 'ms-subject-configure'
  | 'ms-fourth-subject-assign'
  | 'ms-irregular-assign'
  | 'ms-irregular-update'
  | 'ms-general-config'
  | 'stu-enrollment'
  | 'stu-directory'
  | 'stu-promotion'
  | 'att-take'
  | 'att-reports'
  | 'att-leave'
  | 'hr-staff'
  | 'hr-assign'
  | 'hr-att'
  | 'hr-payroll'
  | 'exam-setup'
  | 'exam-marks'
  | 'exam-reports'
  | 'fee-setup'
  | 'fee-collect'
  | 'acc-voucher'
  | 'acc-reports'
  | 'routine-manage'
  | 'layout-cards'
  | 'msg-sms'
  | 'adm-online'
  | 'portal-users'
  | 'view-profile'
  | 'help-subscription'
  | 'coming-soon';

export interface SidebarNavItem {
  id: string;
  label: string;
  screen: ScreenId;
  moduleId: PortalModuleId;
  phaseLabel?: string;
  children?: SidebarNavItem[];
}

export interface SidebarNavGroup {
  id: string;
  label: string;
  moduleId: PortalModuleId;
  children: SidebarNavItem[];
}

export interface SidebarSection {
  title: string;
  groups: SidebarNavGroup[];
}

export interface PlatformLandingConfig {
  id: 'landing';
  portalTitle: string;
  portalSubtitle: string;
  welcomeBadgeText: string;
  productByLabel: string;
  companyName: string;
  copyrightText: string;
  portalLogoDataUrl: string;
  companyLogoDataUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  facebookUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminCredentialVault {
  instituteId: string;
  portalUsername: string;
  portalPassword: string;
  updatedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
