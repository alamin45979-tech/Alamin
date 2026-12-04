import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { DEFAULT_ROLE_PERMISSIONS } from '../lib/defaults';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AttendanceStatus,
  AttendanceSummaryCounts,
  HrAssignmentsPayload,
  HrDirectoryPayload,
  Institute,
  InstituteStats,
  LeaveTypeItem,
  PayrollEntry,
  PayrollSheetDoc,
  RolePermissionsPayload,
  StaffAttendanceDoc,
  StaffLeaveApplication,
  StaffLeaveRecordDoc,
  StaffMemberRecord,
} from '../types/portal';
import { getAcademicConfig, saveAcademicConfig } from './portalService';

function toSafeSlug(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'default';
}

export function makeStaffSheetId(date: string): string {
  return `staff_att_${toSafeSlug(date)}`.slice(0, 64);
}

export function makePayrollMonthId(monthStr: string): string {
  return monthStr.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 16) || '2026_01';
}

export async function getHrDirectory(instituteId: string): Promise<HrDirectoryPayload> {
  const existing = await getAcademicConfig<HrDirectoryPayload>(instituteId, 'hrDirectory');
  return existing || { staff: [] };
}

export async function saveHrDirectory(
  institute: Institute,
  uid: string,
  staff: StaffMemberRecord[]
): Promise<{ directory: HrDirectoryPayload; nextStats: InstituteStats }> {
  const existing = await getHrDirectory(institute.id);
  const payload: HrDirectoryPayload = { ...existing, staff };
  await saveAcademicConfig(institute.id, 'hrDirectory', uid, payload);

  const activeStaffCount = staff.filter((s) => s.status === 'active').length;
  const nextStats: InstituteStats = {
    ...institute.stats,
    totalStaff: activeStaffCount,
  };

  const instPath = `institutes/${institute.id}`;
  try {
    await updateDoc(doc(db, 'institutes', institute.id), {
      stats: nextStats,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, instPath);
  }

  return { directory: payload, nextStats };
}

export async function saveHrDirectoryMeta(
  instituteId: string,
  uid: string,
  patch: Partial<Omit<HrDirectoryPayload, 'staff'>>
): Promise<HrDirectoryPayload> {
  const existing = await getHrDirectory(instituteId);
  const next: HrDirectoryPayload = {
    ...existing,
    ...patch,
  };
  await saveAcademicConfig(instituteId, 'hrDirectory', uid, next);
  return next;
}

export async function getHrAssignments(instituteId: string): Promise<HrAssignmentsPayload> {
  const existing = await getAcademicConfig<HrAssignmentsPayload>(instituteId, 'hrAssignments');
  return existing || { classTeachers: [], subjectTeachers: [] };
}

export async function saveHrAssignments(
  instituteId: string,
  uid: string,
  payload: HrAssignmentsPayload
): Promise<HrAssignmentsPayload> {
  await saveAcademicConfig(instituteId, 'hrAssignments', uid, payload);
  return payload;
}

export async function getRolePermissions(instituteId: string): Promise<RolePermissionsPayload> {
  const existing = await getAcademicConfig<RolePermissionsPayload>(instituteId, 'rolePermissions');
  if (!existing?.matrix) {
    return DEFAULT_ROLE_PERMISSIONS;
  }
  return {
    matrix: {
      teacher: { ...DEFAULT_ROLE_PERMISSIONS.matrix.teacher, ...(existing.matrix.teacher || {}) },
      accountant: { ...DEFAULT_ROLE_PERMISSIONS.matrix.accountant, ...(existing.matrix.accountant || {}) },
      staff: { ...DEFAULT_ROLE_PERMISSIONS.matrix.staff, ...(existing.matrix.staff || {}) },
    },
  };
}

export async function saveRolePermissions(
  instituteId: string,
  uid: string,
  payload: RolePermissionsPayload
): Promise<RolePermissionsPayload> {
  await saveAcademicConfig(instituteId, 'rolePermissions', uid, payload);
  return payload;
}

export async function getStaffAttendanceSheet(
  instituteId: string,
  date: string
): Promise<StaffAttendanceDoc | null> {
  const sheetId = makeStaffSheetId(date);
  const path = `institutes/${instituteId}/staffAttendance/${sheetId}`;
  try {
    const snap = await getDoc(doc(db, 'institutes', instituteId, 'staffAttendance', sheetId));
    return snap.exists() ? (snap.data() as StaffAttendanceDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadStaffAttendanceSheetsForMonth(
  instituteId: string,
  monthStr: string,
  dateFrom?: string,
  dateTo?: string
): Promise<StaffAttendanceDoc[]> {
  const [y, m] = monthStr.split('-').map((n) => Number.parseInt(n, 10));
  if (!y || !m) return [];
  const totalDays = new Date(y, m, 0).getDate();
  const dates: string[] = [];
  for (let d = 1; d <= totalDays; d++) {
    const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (dateFrom && ds < dateFrom) continue;
    if (dateTo && ds > dateTo) continue;
    dates.push(ds);
  }
  const results = await Promise.all(
    dates.map((ds) => getStaffAttendanceSheet(instituteId, ds).catch(() => null))
  );
  return results
    .filter((item): item is StaffAttendanceDoc => item !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function saveStaffAttendanceSheet(
  instituteId: string,
  uid: string,
  date: string,
  records: Record<string, AttendanceStatus>
): Promise<AttendanceSummaryCounts> {
  const sheetId = makeStaffSheetId(date);
  const path = `institutes/${instituteId}/staffAttendance/${sheetId}`;
  const ref = doc(db, 'institutes', instituteId, 'staffAttendance', sheetId);

  const summary: AttendanceSummaryCounts = {
    present: 0,
    absent: 0,
    late: 0,
    leave: 0,
    total: 0,
  };
  Object.values(records).forEach((st) => {
    summary.total += 1;
    summary[st] += 1;
  });

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        sheetId,
        instituteId,
        date,
        records,
        summary,
        markedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        records,
        summary,
        markedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    }
    return summary;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const DEFAULT_STAFF_LEAVE_TYPES: LeaveTypeItem[] = [
  { id: 'slt-casual', name: 'Casual Leave (CL)', maxDays: 14 },
  { id: 'slt-medical', name: 'Medical Leave', maxDays: 15 },
  { id: 'slt-earned', name: 'Earned / Official Duty', maxDays: 10 },
];

export async function getStaffLeaveRecord(
  instituteId: string,
  yearId: string
): Promise<StaffLeaveRecordDoc> {
  const safeYear = toSafeSlug(yearId);
  const path = `institutes/${instituteId}/staffLeaveRecords/${safeYear}`;
  try {
    const snap = await getDoc(doc(db, 'institutes', instituteId, 'staffLeaveRecords', safeYear));
    if (snap.exists()) {
      return snap.data() as StaffLeaveRecordDoc;
    }
    return {
      yearId: safeYear,
      instituteId,
      leaveTypes: DEFAULT_STAFF_LEAVE_TYPES,
      applications: [],
      updatedByUid: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStaffLeaveRecord(
  instituteId: string,
  yearId: string,
  uid: string,
  leaveTypes: LeaveTypeItem[],
  applications: StaffLeaveApplication[]
): Promise<void> {
  const safeYear = toSafeSlug(yearId);
  const path = `institutes/${instituteId}/staffLeaveRecords/${safeYear}`;
  const ref = doc(db, 'institutes', instituteId, 'staffLeaveRecords', safeYear);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        yearId: safeYear,
        instituteId,
        leaveTypes,
        applications,
        updatedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        leaveTypes,
        applications,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getPayrollSheet(
  instituteId: string,
  monthLabel: string
): Promise<PayrollSheetDoc | null> {
  const monthId = makePayrollMonthId(monthLabel);
  const path = `institutes/${instituteId}/payrollSheets/${monthId}`;
  try {
    const snap = await getDoc(doc(db, 'institutes', instituteId, 'payrollSheets', monthId));
    return snap.exists() ? (snap.data() as PayrollSheetDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePayrollSheet(
  instituteId: string,
  uid: string,
  monthLabel: string,
  entries: PayrollEntry[]
): Promise<PayrollSheetDoc> {
  const monthId = makePayrollMonthId(monthLabel);
  const path = `institutes/${instituteId}/payrollSheets/${monthId}`;
  const ref = doc(db, 'institutes', instituteId, 'payrollSheets', monthId);

  const normalizedEntries = entries.map((e) => {
    const netPay = Math.max(0, Math.round(e.basicSalary + e.allowances + e.bonus - e.deductions));
    return { ...e, netPay };
  });

  const totalNetPay = normalizedEntries.reduce((acc, e) => acc + e.netPay, 0);
  const totalPaid = normalizedEntries
    .filter((e) => e.status === 'paid')
    .reduce((acc, e) => acc + e.netPay, 0);

  try {
    const snap = await getDoc(ref);
    const saved: PayrollSheetDoc = {
      monthId,
      instituteId,
      monthLabel,
      entries: normalizedEntries,
      totalNetPay,
      totalPaid,
      updatedByUid: uid,
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        ...saved,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        entries: normalizedEntries,
        totalNetPay,
        totalPaid,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    }
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
