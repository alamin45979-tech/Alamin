import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  Plus,
  Printer,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import {
  getAttendanceMonthSummary,
  getAttendanceSheet,
  getLeaveRecord,
  makeMonthId,
  makeSheetId,
  saveAttendanceSheet,
  saveLeaveRecord,
} from '../services/studentService';
import type {
  AcademicMasterPayload,
  AttendanceSheetIndexEntry,
  AttendanceStatus,
  AttendanceSummaryDoc,
  Institute,
  LeaveApplication,
  LeaveTypeItem,
  StudentRecord,
} from '../types/portal';

interface AttendanceManagerProps {
  mode: 'att-take' | 'att-reports' | 'att-leave';
  institute: Institute;
  currentUid: string;
  masterConfig: AcademicMasterPayload;
  students: StudentRecord[];
  initialAttMode?: 'daily' | 'exam';
  initialLeaveTab?: 'applications' | 'types';
  onAttendanceSaved: (date: string) => Promise<void> | void;
  onGoEnroll: () => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentMonthString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export const AttendanceManager: React.FC<AttendanceManagerProps> = ({
  mode,
  institute,
  currentUid,
  masterConfig,
  students,
  initialAttMode,
  initialLeaveTab,
  onAttendanceSaved,
  onGoEnroll,
}) => {
  const defaultYear = masterConfig.activeYear || masterConfig.academicYears[0] || '2026';

  // Take Attendance state
  const [attMode, setAttMode] = useState<'daily' | 'exam'>(initialAttMode || 'daily');
  const [attDate, setAttDate] = useState<string>(getTodayDateString);
  const [academicYear, setAcademicYear] = useState<string>(defaultYear);
  const [department, setDepartment] = useState<string>(masterConfig.departments[0] || 'School');
  const [className, setClassName] = useState<string>(masterConfig.classes[0] || 'Six');
  const [shift, setShift] = useState<string>(masterConfig.shifts[0] || 'Day');
  const [section, setSection] = useState<string>(masterConfig.sections[0] || 'A');

  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const [approvedLeaveStudentIds, setApprovedLeaveStudentIds] = useState<Set<string>>(new Set());
  const [sheetExists, setSheetExists] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);

  // Reports state
  const [reportMonth, setReportMonth] = useState<string>(getCurrentMonthString);
  const [reportDeptFilter, setReportDeptFilter] = useState<string>('ALL');
  const [reportModeFilter, setReportModeFilter] = useState<'ALL' | 'daily' | 'exam'>('ALL');
  const [monthSummary, setMonthSummary] = useState<AttendanceSummaryDoc | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // Leave state
  const [leaveYear, setLeaveYear] = useState<string>(defaultYear);
  const [leaveSubTab, setLeaveSubTab] = useState<'applications' | 'types'>(
    initialLeaveTab || 'applications'
  );

  useEffect(() => {
    if (initialAttMode) setAttMode(initialAttMode);
  }, [initialAttMode]);

  useEffect(() => {
    if (initialLeaveTab) setLeaveSubTab(initialLeaveTab);
  }, [initialLeaveTab]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeItem[]>([]);
  const [applications, setApplications] = useState<LeaveApplication[]>([]);
  const [loadingLeave, setLoadingLeave] = useState(false);
  const [savingLeave, setSavingLeave] = useState(false);

  // New leave application form
  const [leaveStudentId, setLeaveStudentId] = useState('');
  const [leaveTypeName, setLeaveTypeName] = useState('');
  const [leaveFromDate, setLeaveFromDate] = useState(getTodayDateString);
  const [leaveToDate, setLeaveToDate] = useState(getTodayDateString);
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveInitialStatus, setLeaveInitialStatus] = useState<'approved' | 'pending'>('approved');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<'ALL' | 'approved' | 'pending' | 'rejected'>('ALL');

  // New leave type form
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeMaxDays, setNewTypeMaxDays] = useState('10');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const activeStudents = useMemo(
    () =>
      students
        .filter((s) => s.status === 'active')
        .sort((a, b) => {
          const rA = Number(a.roll);
          const rB = Number(b.roll);
          if (!Number.isNaN(rA) && !Number.isNaN(rB) && rA !== rB) return rA - rB;
          return a.name.localeCompare(b.name);
        }),
    [students]
  );

  const matchingStudents = useMemo(() => {
    return activeStudents.filter(
      (s) =>
        s.academicYear === academicYear &&
        s.department === department &&
        s.className === className &&
        s.shift === shift &&
        s.section === section
    );
  }, [activeStudents, academicYear, department, className, shift, section]);

  // Load Attendance Sheet & Approved Leaves for selected combination
  useEffect(() => {
    if (mode !== 'att-take') return;
    let cancelled = false;

    async function loadSheetAndLeaves() {
      setLoadingSheet(true);
      setFeedback(null);
      try {
        const sheetId = makeSheetId(
          attDate,
          attMode,
          academicYear,
          department,
          className,
          shift,
          section
        );
        const [sheetDoc, leaveDoc] = await Promise.all([
          getAttendanceSheet(institute.id, sheetId),
          getLeaveRecord(institute.id, academicYear),
        ]);
        if (cancelled) return;

        const onLeaveSet = new Set<string>();
        for (const app of leaveDoc.applications) {
          if (app.status === 'approved' && app.fromDate <= attDate && attDate <= app.toDate) {
            onLeaveSet.add(app.studentId);
          }
        }
        setApprovedLeaveStudentIds(onLeaveSet);

        const nextRecords: Record<string, AttendanceStatus> = {};
        if (sheetDoc) {
          setSheetExists(true);
          for (const st of matchingStudents) {
            nextRecords[st.id] =
              sheetDoc.records[st.id] || (onLeaveSet.has(st.id) ? 'leave' : 'present');
          }
        } else {
          setSheetExists(false);
          for (const st of matchingStudents) {
            nextRecords[st.id] = onLeaveSet.has(st.id) ? 'leave' : 'present';
          }
        }
        setRecords(nextRecords);
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load attendance sheet.',
          });
        }
      } finally {
        if (!cancelled) setLoadingSheet(false);
      }
    }

    void loadSheetAndLeaves();
    return () => {
      cancelled = true;
    };
  }, [
    mode,
    institute.id,
    attDate,
    attMode,
    academicYear,
    department,
    className,
    shift,
    section,
    matchingStudents,
  ]);

  // Load Monthly Summary Report
  useEffect(() => {
    if (mode !== 'att-reports') return;
    let cancelled = false;
    async function loadReport() {
      setLoadingReport(true);
      setFeedback(null);
      try {
        const mId = makeMonthId(`${reportMonth}-01`);
        const docData = await getAttendanceMonthSummary(institute.id, mId);
        if (!cancelled) setMonthSummary(docData);
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load monthly attendance summary.',
          });
        }
      } finally {
        if (!cancelled) setLoadingReport(false);
      }
    }
    void loadReport();
    return () => {
      cancelled = true;
    };
  }, [mode, institute.id, reportMonth]);

  // Load Leave Record
  useEffect(() => {
    if (mode !== 'att-leave') return;
    let cancelled = false;
    async function loadLeaves() {
      setLoadingLeave(true);
      setFeedback(null);
      try {
        const docData = await getLeaveRecord(institute.id, leaveYear);
        if (!cancelled) {
          setLeaveTypes(docData.leaveTypes);
          setApplications(docData.applications);
          if (docData.leaveTypes.length > 0 && !leaveTypeName) {
            setLeaveTypeName(docData.leaveTypes[0].name);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load leave records.',
          });
        }
      } finally {
        if (!cancelled) setLoadingLeave(false);
      }
    }
    void loadLeaves();
    return () => {
      cancelled = true;
    };
  }, [mode, institute.id, leaveYear, leaveTypeName]);

  const sheetCounts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;
    for (const st of matchingStudents) {
      const status = records[st.id] || 'present';
      if (status === 'present') present += 1;
      else if (status === 'absent') absent += 1;
      else if (status === 'late') late += 1;
      else leave += 1;
    }
    const total = matchingStudents.length;
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { present, absent, late, leave, total, pct };
  }, [matchingStudents, records]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of matchingStudents) {
      next[st.id] = approvedLeaveStudentIds.has(st.id) && status === 'present' ? 'leave' : status;
    }
    setRecords(next);
  };

  const handleSaveSheet = async () => {
    if (matchingStudents.length === 0) return;
    setSavingSheet(true);
    setFeedback(null);
    try {
      const cleanRecords: Record<string, AttendanceStatus> = {};
      for (const st of matchingStudents) {
        cleanRecords[st.id] = records[st.id] || 'present';
      }
      await saveAttendanceSheet(institute.id, currentUid, {
        date: attDate,
        attendanceMode: attMode,
        academicYear,
        department,
        className,
        shift,
        section,
        records: cleanRecords,
      });
      setSheetExists(true);
      await onAttendanceSaved(attDate);
      setFeedback({
        type: 'success',
        text: `Attendance saved for ${className} (${section}) on ${attDate}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save attendance sheet.',
      });
    } finally {
      setSavingSheet(false);
    }
  };

  const reportEntries = useMemo(() => {
    const list = Object.values(monthSummary?.sheetIndex || {}) as AttendanceSheetIndexEntry[];
    return list
      .filter((entry) => {
        if (reportDeptFilter !== 'ALL' && entry.department !== reportDeptFilter) return false;
        if (reportModeFilter !== 'ALL' && entry.mode !== reportModeFilter) return false;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.className.localeCompare(b.className)));
  }, [monthSummary, reportDeptFilter, reportModeFilter]);

  const reportTotals = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;
    let total = 0;
    for (const item of reportEntries) {
      present += item.present;
      absent += item.absent;
      late += item.late;
      leave += item.leave;
      total += item.total;
    }
    const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { sheets: reportEntries.length, present, absent, late, leave, total, pct };
  }, [reportEntries]);

  const handleExportReportCsv = () => {
    const headers = ['Date', 'Mode', 'Department', 'Class', 'Shift', 'Section', 'Present', 'Absent', 'Late', 'Leave', 'Total', 'Present%'];
    const rowsCsv = reportEntries.map((e) => {
      const pct = e.total > 0 ? Math.round(((e.present + e.late) / e.total) * 100) : 0;
      return [
        e.date,
        e.mode,
        e.department,
        e.className,
        e.shift,
        e.section,
        String(e.present),
        String(e.absent),
        String(e.late),
        String(e.leave),
        String(e.total),
        `${pct}%`,
      ]
        .map((val) => `"${val.replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rowsCsv].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${institute.code}_attendance_${reportMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitLeaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = activeStudents.find((s) => s.id === leaveStudentId);
    if (!stu) {
      setFeedback({ type: 'error', text: 'Please select a student first.' });
      return;
    }
    if (!leaveFromDate || !leaveToDate || leaveToDate < leaveFromDate) {
      setFeedback({ type: 'error', text: 'To Date must be on or after From Date.' });
      return;
    }
    setSavingLeave(true);
    setFeedback(null);
    try {
      const newApp: LeaveApplication = {
        id: `lv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        studentId: stu.id,
        studentName: stu.name,
        studentCode: stu.studentCode,
        department: stu.department,
        className: stu.className,
        section: stu.section,
        leaveType: leaveTypeName || leaveTypes[0]?.name || 'Sick Leave',
        fromDate: leaveFromDate,
        toDate: leaveToDate,
        reason: leaveReason.trim() || 'Leave request',
        status: leaveInitialStatus,
      };
      const nextApps = [newApp, ...applications];
      await saveLeaveRecord(institute.id, leaveYear, currentUid, leaveTypes, nextApps);
      setApplications(nextApps);
      setLeaveReason('');
      setFeedback({ type: 'success', text: `Leave application saved for ${stu.name}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save leave application.',
      });
    } finally {
      setSavingLeave(false);
    }
  };

  const handleUpdateLeaveStatus = async (
    appId: string,
    status: 'approved' | 'pending' | 'rejected'
  ) => {
    setSavingLeave(true);
    setFeedback(null);
    try {
      const nextApps = applications.map((a) => (a.id === appId ? { ...a, status } : a));
      await saveLeaveRecord(institute.id, leaveYear, currentUid, leaveTypes, nextApps);
      setApplications(nextApps);
      setFeedback({ type: 'success', text: `Leave application marked as ${status}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update leave status.',
      });
    } finally {
      setSavingLeave(false);
    }
  };

  const handleDeleteLeaveApp = async (appId: string) => {
    setSavingLeave(true);
    setFeedback(null);
    try {
      const nextApps = applications.filter((a) => a.id !== appId);
      await saveLeaveRecord(institute.id, leaveYear, currentUid, leaveTypes, nextApps);
      setApplications(nextApps);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete application.',
      });
    } finally {
      setSavingLeave(false);
    }
  };

  const handleAddLeaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTypeName.trim();
    const maxDays = Math.max(1, Number(newTypeMaxDays) || 10);
    if (!trimmed) return;
    setSavingLeave(true);
    setFeedback(null);
    try {
      const nextTypes: LeaveTypeItem[] = [
        ...leaveTypes,
        { id: `lt_${Date.now()}`, name: trimmed, maxDays },
      ];
      await saveLeaveRecord(institute.id, leaveYear, currentUid, nextTypes, applications);
      setLeaveTypes(nextTypes);
      setNewTypeName('');
      setFeedback({ type: 'success', text: `Leave type "${trimmed}" added.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to add leave type.',
      });
    } finally {
      setSavingLeave(false);
    }
  };

  const handleDeleteLeaveType = async (id: string) => {
    if (leaveTypes.length <= 1) {
      setFeedback({ type: 'error', text: 'At least one leave type must remain configured.' });
      return;
    }
    setSavingLeave(true);
    setFeedback(null);
    try {
      const nextTypes = leaveTypes.filter((t) => t.id !== id);
      await saveLeaveRecord(institute.id, leaveYear, currentUid, nextTypes, applications);
      setLeaveTypes(nextTypes);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove leave type.',
      });
    } finally {
      setSavingLeave(false);
    }
  };

  const filteredApplications = useMemo(() => {
    if (leaveStatusFilter === 'ALL') return applications;
    return applications.filter((a) => a.status === leaveStatusFilter);
  }, [applications, leaveStatusFilter]);

  if (mode === 'att-take') {
    return (
      <div className="space-y-5">
        {feedback && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-bold text-slate-900">Student Attendance Sheet</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Mark daily or exam attendance by class & section. Approved leaves are pre-marked automatically.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
              <button
                type="button"
                onClick={() => setAttMode('daily')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  attMode === 'daily'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily Attendance
              </button>
              <button
                type="button"
                onClick={() => setAttMode('exam')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  attMode === 'exam'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Exam Attendance
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {masterConfig.academicYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {masterConfig.departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Class / Program</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {masterConfig.classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Shift</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {masterConfig.shifts.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Section</label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {masterConfig.sections.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="text-slate-500">
                Total: <strong className="text-slate-900 tabular-nums">{sheetCounts.total}</strong>
              </span>
              <span className="text-emerald-700">
                Present: <strong className="tabular-nums">{sheetCounts.present}</strong>
              </span>
              <span className="text-rose-700">
                Absent: <strong className="tabular-nums">{sheetCounts.absent}</strong>
              </span>
              <span className="text-amber-700">
                Late: <strong className="tabular-nums">{sheetCounts.late}</strong>
              </span>
              <span className="text-indigo-700">
                Leave: <strong className="tabular-nums">{sheetCounts.leave}</strong>
              </span>
              <span className="text-slate-700">
                Rate: <strong className="font-mono-num">{sheetCounts.pct}%</strong>
              </span>
              <span className="text-[11px] text-slate-500">
                {sheetExists ? 'Saved sheet loaded' : 'New draft sheet'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => markAll('present')}
                disabled={matchingStudents.length === 0}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={() => markAll('absent')}
                disabled={matchingStudents.length === 0}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                Mark All Absent
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={matchingStudents.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Sheet</span>
              </button>
              <button
                type="button"
                onClick={handleSaveSheet}
                disabled={savingSheet || loadingSheet || matchingStudents.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingSheet ? 'Saving...' : 'Save Attendance'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loadingSheet ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading attendance sheet...</div>
          ) : matchingStudents.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <Users className="w-7 h-7 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-800">
                No active students found for {department} · {className} · {shift} · Section {section} ({academicYear})
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Enroll students in this academic combination or switch the filters above to take attendance.
              </p>
              <button
                type="button"
                onClick={onGoEnroll}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Enroll Students</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4 w-20">Roll</th>
                    <th className="py-2.5 px-4 w-36">Student ID</th>
                    <th className="py-2.5 px-4">Student Name</th>
                    <th className="py-2.5 px-4">Guardian Phone</th>
                    <th className="py-2.5 px-4 text-right">Attendance Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {matchingStudents.map((stu) => {
                    const currentStatus = records[stu.id] || 'present';
                    const hasApprovedLeave = approvedLeaveStudentIds.has(stu.id);
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4 font-mono-num font-semibold text-slate-800">
                          {stu.roll}
                        </td>
                        <td className="py-2.5 px-4 font-mono-num text-slate-600">{stu.studentCode}</td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{stu.name}</div>
                          {hasApprovedLeave && (
                            <div className="text-[11px] text-indigo-700 font-medium">
                              Approved Leave on {attDate}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono-num text-slate-600">
                          {stu.guardianPhone || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            {(
                              [
                                { key: 'present', label: 'Present', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
                                { key: 'absent', label: 'Absent', activeCls: 'bg-rose-600 text-white border-rose-600' },
                                { key: 'late', label: 'Late', activeCls: 'bg-amber-500 text-white border-amber-500' },
                                { key: 'leave', label: 'Leave', activeCls: 'bg-indigo-600 text-white border-indigo-600' },
                              ] as const
                            ).map((btn) => {
                              const active = currentStatus === btn.key;
                              return (
                                <button
                                  key={btn.key}
                                  type="button"
                                  onClick={() => setStudentStatus(stu.id, btn.key)}
                                  className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors ${
                                    active
                                      ? btn.activeCls
                                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                                  }`}
                                >
                                  {btn.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'att-reports') {
    return (
      <div className="space-y-5">
        {feedback && (
          <div className="px-4 py-3 rounded-xl border bg-rose-50 border-rose-200 text-rose-800 text-xs">
            {feedback.text}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-base font-bold text-slate-900">Monthly Attendance Reports</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Review daily and exam attendance logs across departments and classes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportReportCsv}
                disabled={reportEntries.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Month</label>
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Department</label>
              <select
                value={reportDeptFilter}
                onChange={(e) => setReportDeptFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Departments</option>
                {masterConfig.departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Attendance Mode</label>
              <select
                value={reportModeFilter}
                onChange={(e) => setReportModeFilter(e.target.value as 'ALL' | 'daily' | 'exam')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Modes</option>
                <option value="daily">Daily</option>
                <option value="exam">Exam</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Sheets Recorded</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{reportTotals.sheets}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {reportTotals.total} student markings
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Attendance Rate</div>
            <div className="text-2xl font-bold text-[#2563eb] mt-1 tabular-nums">{reportTotals.pct}%</div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              Present {reportTotals.present} · Late {reportTotals.late}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Absences Logged</div>
            <div className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">{reportTotals.absent}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Unexcused absences</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">Approved Leaves</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1 tabular-nums">{reportTotals.leave}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Marked on leave</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loadingReport ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading monthly report...</div>
          ) : reportEntries.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No attendance sheets recorded for <strong className="font-mono-num">{reportMonth}</strong> with
              the selected filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Mode</th>
                    <th className="py-2.5 px-4">Department</th>
                    <th className="py-2.5 px-4">Class · Shift · Section</th>
                    <th className="py-2.5 px-4 text-right">Present</th>
                    <th className="py-2.5 px-4 text-right">Absent</th>
                    <th className="py-2.5 px-4 text-right">Late</th>
                    <th className="py-2.5 px-4 text-right">Leave</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportEntries.map((row) => {
                    const rate = row.total > 0 ? Math.round(((row.present + row.late) / row.total) * 100) : 0;
                    return (
                      <tr key={row.sheetId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4 font-mono-num font-semibold text-slate-900">{row.date}</td>
                        <td className="py-2.5 px-4 capitalize text-slate-700">{row.mode}</td>
                        <td className="py-2.5 px-4 text-slate-700">{row.department}</td>
                        <td className="py-2.5 px-4 text-slate-800 font-medium">
                          {row.className} · {row.shift} · {row.section}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-emerald-700 font-semibold">
                          {row.present}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-rose-700">{row.absent}</td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-amber-700">{row.late}</td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-indigo-700">{row.leave}</td>
                        <td className="py-2.5 px-4 text-right font-mono-num text-slate-900 font-semibold">
                          {row.total}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num font-bold text-slate-900">
                          {rate}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // att-leave mode
  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-slate-900">Student Leave Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure leave types and manage student leave requests. Approved leaves automatically pre-fill attendance sheets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={leaveYear}
            onChange={(e) => setLeaveYear(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
          >
            {masterConfig.academicYears.map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setLeaveSubTab('applications')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                leaveSubTab === 'applications'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Applications ({applications.length})
            </button>
            <button
              type="button"
              onClick={() => setLeaveSubTab('types')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                leaveSubTab === 'types'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Leave Types ({leaveTypes.length})
            </button>
          </div>
        </div>
      </div>

      {loadingLeave ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
          Loading leave records...
        </div>
      ) : leaveSubTab === 'applications' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleSubmitLeaveApp}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 h-fit"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileCheck2 className="w-4 h-4 text-[#2563eb]" />
              <span>New Leave Application</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Student</label>
              <select
                value={leaveStudentId}
                onChange={(e) => setLeaveStudentId(e.target.value)}
                required
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Select active student...</option>
                {activeStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className} - {s.section}, Roll {s.roll})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Leave Type</label>
                <select
                  value={leaveTypeName}
                  onChange={(e) => setLeaveTypeName(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {leaveTypes.map((lt) => (
                    <option key={lt.id} value={lt.name}>
                      {lt.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Initial Status</label>
                <select
                  value={leaveInitialStatus}
                  onChange={(e) => setLeaveInitialStatus(e.target.value as 'approved' | 'pending')}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="approved">Approved</option>
                  <option value="pending">Pending Review</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">From Date</label>
                <input
                  type="date"
                  value={leaveFromDate}
                  onChange={(e) => setLeaveFromDate(e.target.value)}
                  required
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">To Date</label>
                <input
                  type="date"
                  value={leaveToDate}
                  onChange={(e) => setLeaveToDate(e.target.value)}
                  required
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reason / Note</label>
              <textarea
                rows={2}
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Guardian request, medical note, or family event..."
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingLeave || activeStudents.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingLeave ? 'Saving...' : 'Submit Leave Application'}</span>
            </button>
          </form>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <CalendarCheck className="w-4 h-4 text-[#2563eb]" />
                <span>Leave Applications ({filteredApplications.length})</span>
              </div>
              <select
                value={leaveStatusFilter}
                onChange={(e) =>
                  setLeaveStatusFilter(e.target.value as 'ALL' | 'approved' | 'pending' | 'rejected')
                }
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Status</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {filteredApplications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No leave applications recorded for Year {leaveYear}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">Student</th>
                      <th className="py-2.5 px-4">Type & Dates</th>
                      <th className="py-2.5 px-4">Reason</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredApplications.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900">{app.studentName}</div>
                          <div className="text-[11px] text-slate-500 font-mono-num">
                            {app.studentCode} · {app.className} ({app.section})
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-800">{app.leaveType}</div>
                          <div className="text-[11px] text-slate-500 font-mono-num">
                            {app.fromDate} → {app.toDate}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 max-w-xs truncate">{app.reason}</td>
                        <td className="py-2.5 px-4 capitalize font-semibold">
                          <span
                            className={
                              app.status === 'approved'
                                ? 'text-emerald-700'
                                : app.status === 'rejected'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                            }
                          >
                            {app.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                          {app.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={savingLeave}
                              onClick={() => handleUpdateLeaveStatus(app.id, 'approved')}
                              className="text-emerald-700 hover:underline font-semibold"
                            >
                              Approve
                            </button>
                          )}
                          {app.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={savingLeave}
                              onClick={() => handleUpdateLeaveStatus(app.id, 'rejected')}
                              className="text-amber-700 hover:underline font-semibold"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={savingLeave}
                            onClick={() => handleDeleteLeaveApp(app.id)}
                            className="text-rose-600 hover:text-rose-800 inline-flex items-center align-middle"
                            aria-label="Delete application"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleAddLeaveType}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 h-fit"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ClipboardList className="w-4 h-4 text-[#2563eb]" />
              <span>Add Leave Category</span>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Leave Type Name
              </label>
              <input
                type="text"
                value={newTypeName}
                onChange={(e) => setNewTypeName(e.target.value)}
                placeholder="e.g., Medical Leave, Study Tour"
                required
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Max Allowed Days / Year
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={newTypeMaxDays}
                onChange={(e) => setNewTypeMaxDays(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
              />
            </div>
            <button
              type="submit"
              disabled={savingLeave}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Leave Type</span>
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900">
              Configured Leave Types ({leaveTypes.length})
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Type Name</th>
                  <th className="py-2.5 px-4 text-right">Max Days</th>
                  <th className="py-2.5 px-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {leaveTypes.map((lt) => (
                  <tr key={lt.id}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{lt.name}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">{lt.maxDays}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={savingLeave}
                        onClick={() => handleDeleteLeaveType(lt.id)}
                        className="text-rose-600 hover:text-rose-800 inline-flex items-center"
                        aria-label={`Remove ${lt.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
