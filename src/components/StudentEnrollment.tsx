import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Plus, Save, Trash2, Upload, UserPlus } from 'lucide-react';
import { enrollStudentsBatch } from '../services/studentService';
import type {
  AcademicMasterPayload,
  Institute,
  InstituteStats,
  StudentCategory,
  StudentGender,
  StudentRecord,
  StudentReligion,
} from '../types/portal';

interface StudentEnrollmentProps {
  institute: Institute;
  currentUid: string;
  masterConfig: AcademicMasterPayload;
  existingStudentsCount: number;
  initialTab?: 'manual' | 'csv';
  onEnrolled: (allStudents: StudentRecord[], nextStats: InstituteStats) => void;
}

interface DraftStudentRow {
  tempId: string;
  studentCode: string;
  roll: string;
  name: string;
  gender: StudentGender;
  religion: StudentReligion;
  guardianName: string;
  guardianPhone: string;
  dateOfBirth: string;
}

function createEmptyRow(index: number): DraftStudentRow {
  return {
    tempId: `draft_${Date.now()}_${index}`,
    studentCode: '',
    roll: String(index + 1),
    name: '',
    gender: 'Male',
    religion: 'Islam',
    guardianName: '',
    guardianPhone: '',
    dateOfBirth: '',
  };
}

export const StudentEnrollment: React.FC<StudentEnrollmentProps> = ({
  institute,
  currentUid,
  masterConfig,
  existingStudentsCount,
  initialTab,
  onEnrolled,
}) => {
  const [tab, setTab] = useState<'manual' | 'csv'>(initialTab || 'manual');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [academicYear, setAcademicYear] = useState(
    masterConfig.activeYear || masterConfig.academicYears[0] || '2026'
  );
  const [session, setSession] = useState(masterConfig.sessions[0] || 'N/A');
  const [department, setDepartment] = useState(masterConfig.departments[0] || 'School');
  const [className, setClassName] = useState(masterConfig.classes[0] || 'Six');
  const [shift, setShift] = useState(masterConfig.shifts[0] || 'Day');
  const [section, setSection] = useState(masterConfig.sections[0] || 'A');
  const [group, setGroup] = useState(masterConfig.groups[0] || 'Common');
  const [category, setCategory] = useState<StudentCategory>('General');
  const [idMode, setIdMode] = useState<'auto' | 'custom'>('auto');

  const [rows, setRows] = useState<DraftStudentRow[]>([createEmptyRow(0)]);
  const [csvRows, setCsvRows] = useState<DraftStudentRow[]>([]);
  const [csvFileName, setCsvFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const remainingQuota = Math.max(0, institute.studentLimit - existingStudentsCount);

  const makeAutoStudentCode = (idx: number) => {
    const yr = academicYear.replace(/[^0-9]/g, '').slice(-2) || '26';
    const seq = String(existingStudentsCount + idx + 1).padStart(4, '0');
    return `${institute.code}-${yr}${seq}`;
  };

  const updateRow = (tempId: string, patch: Partial<DraftStudentRow>) => {
    setRows((prev) => prev.map((r) => (r.tempId === tempId ? { ...r, ...patch } : r)));
  };

  const addDraftRow = () => {
    setRows((prev) => [...prev, createEmptyRow(prev.length)]);
  };

  const removeDraftRow = (tempId: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  const buildRecordsFromDrafts = (drafts: DraftStudentRow[]): StudentRecord[] => {
    const today = new Date().toISOString().slice(0, 10);
    return drafts.map((d, idx) => ({
      id: `stu_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      studentCode:
        idMode === 'custom' && d.studentCode.trim()
          ? d.studentCode.trim()
          : makeAutoStudentCode(idx),
      roll: d.roll.trim() || String(idx + 1),
      name: d.name.trim(),
      gender: d.gender,
      religion: d.religion,
      category,
      academicYear,
      session,
      department,
      className,
      shift,
      section,
      group,
      guardianName: d.guardianName.trim(),
      guardianPhone: d.guardianPhone.trim(),
      dateOfBirth: d.dateOfBirth,
      admissionDate: today,
      status: 'active',
    }));
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const validDrafts = rows.filter((r) => r.name.trim().length >= 2);
    if (validDrafts.length === 0) {
      setFeedback({ type: 'error', text: 'Enter at least one student with a valid name.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const records = buildRecordsFromDrafts(validDrafts);
      const { allStudents, nextStats } = await enrollStudentsBatch(institute, currentUid, records);
      onEnrolled(allStudents, nextStats);
      setRows([createEmptyRow(0)]);
      setFeedback({
        type: 'success',
        text: `Successfully enrolled ${records.length} student(s) into ${department} · ${className} (${section}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to enroll students.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = () => {
    const header = 'Roll,Name,Gender,Religion,GuardianName,GuardianPhone,StudentID,DateOfBirth\n';
    const sample =
      '1,Abdullah Al Mamun,Male,Islam,Md. Rafiqul Islam,01711000111,,2012-03-14\n' +
      '2,Nusrat Jahan,Female,Islam,Md. Kamal Uddin,01811000222,,2012-07-21\n';
    const blob = new Blob([header + sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `student_enrollment_template_${institute.code}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const parseCsvText = (text: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setFeedback({ type: 'error', text: 'CSV must contain a header row and at least one student row.' });
      return;
    }
    const parsed: DraftStudentRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const [roll, name, genderRaw, religionRaw, guardianName, guardianPhone, customId, dob] = cols;
      if (!name) continue;
      const gender: StudentGender =
        genderRaw === 'Female' || genderRaw === 'Other' ? genderRaw : 'Male';
      const religion: StudentReligion =
        religionRaw === 'Hinduism' ||
        religionRaw === 'Christianity' ||
        religionRaw === 'Buddhism' ||
        religionRaw === 'Other'
          ? religionRaw
          : 'Islam';
      parsed.push({
        tempId: `csv_${i}_${Date.now()}`,
        roll: roll || String(i),
        name,
        gender,
        religion,
        guardianName: guardianName || '',
        guardianPhone: guardianPhone || '',
        studentCode: customId || '',
        dateOfBirth: dob || '',
      });
    }
    setCsvRows(parsed);
    setFeedback(null);
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        parseCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleImportCsv = async () => {
    if (csvRows.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      const records = buildRecordsFromDrafts(csvRows);
      const { allStudents, nextStats } = await enrollStudentsBatch(institute, currentUid, records);
      onEnrolled(allStudents, nextStats);
      setCsvRows([]);
      setCsvFileName('');
      setFeedback({
        type: 'success',
        text: `Imported ${records.length} student(s) from CSV into ${department} · ${className}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to import CSV.',
      });
    } finally {
      setSaving(false);
    }
  };

  const quotaPct = useMemo(() => {
    if (!institute.studentLimit) return 0;
    return Math.min(100, Math.round((existingStudentsCount / institute.studentLimit) * 100));
  }, [existingStudentsCount, institute.studentLimit]);

  return (
    <div className="space-y-6">
      {/* Header & Quota Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-slate-900">Student Enrollment</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Admit individual students or import bulk rosters via CSV under configured academic combinations.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-slate-500">Seat Usage</div>
            <div className="text-sm font-bold font-mono-num text-slate-900">
              {existingStudentsCount} / {institute.studentLimit} ({remainingQuota} left)
            </div>
          </div>
          <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${quotaPct >= 90 ? 'bg-amber-500' : 'bg-[#2563eb]'}`}
              style={{ width: `${quotaPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('manual')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            tab === 'manual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Manual Entry</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('csv')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            tab === 'csv' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Bulk CSV Import</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Academic Selection Filter Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-xs font-bold text-slate-700 mb-3">Target Academic Placement</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Academic Year</label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.academicYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Session</label>
            <select
              value={session}
              onChange={(e) => setSession(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.sessions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Class / Year</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Shift</label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.shifts.map((sh) => (
                <option key={sh} value={sh}>
                  {sh}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.sections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Group</label>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.groups.map((grp) => (
                <option key={grp} value={grp}>
                  {grp}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as StudentCategory)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="General">General</option>
              <option value="Scholarship">Scholarship</option>
              <option value="Special">Special</option>
              <option value="Residential">Residential</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">ID Generation</label>
            <select
              value={idMode}
              onChange={(e) => setIdMode(e.target.value as 'auto' | 'custom')}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="auto">Auto ID</option>
              <option value="custom">Custom ID</option>
            </select>
          </div>
        </div>
      </div>

      {tab === 'manual' ? (
        <form onSubmit={handleSaveManual} className="space-y-4">
          <div className="space-y-3">
            {rows.map((row, idx) => (
              <div
                key={row.tempId}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Student Count {idx + 1}
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDraftRow(row.tempId)}
                      className="text-xs text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Student Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={row.name}
                      onChange={(e) => updateRow(row.tempId, { name: e.target.value })}
                      placeholder="Full name"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Class Roll *
                    </label>
                    <input
                      type="text"
                      required
                      value={row.roll}
                      onChange={(e) => updateRow(row.tempId, { roll: e.target.value })}
                      className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {idMode === 'custom' ? 'Custom Student ID *' : 'Auto Student ID'}
                    </label>
                    <input
                      type="text"
                      disabled={idMode === 'auto'}
                      required={idMode === 'custom'}
                      value={idMode === 'auto' ? makeAutoStudentCode(idx) : row.studentCode}
                      onChange={(e) => updateRow(row.tempId, { studentCode: e.target.value })}
                      placeholder="e.g. 2026001"
                      className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">Gender</label>
                      <select
                        value={row.gender}
                        onChange={(e) =>
                          updateRow(row.tempId, { gender: e.target.value as StudentGender })
                        }
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">Religion</label>
                      <select
                        value={row.religion}
                        onChange={(e) =>
                          updateRow(row.tempId, { religion: e.target.value as StudentReligion })
                        }
                        className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Islam">Islam</option>
                        <option value="Hinduism">Hinduism</option>
                        <option value="Christianity">Christianity</option>
                        <option value="Buddhism">Buddhism</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Guardian Name
                    </label>
                    <input
                      type="text"
                      value={row.guardianName}
                      onChange={(e) => updateRow(row.tempId, { guardianName: e.target.value })}
                      placeholder="Father / Mother / Guardian"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Guardian Mobile
                    </label>
                    <input
                      type="text"
                      value={row.guardianPhone}
                      onChange={(e) => updateRow(row.tempId, { guardianPhone: e.target.value })}
                      placeholder="017..."
                      className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={row.dateOfBirth}
                      onChange={(e) => updateRow(row.tempId, { dateOfBirth: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={addDraftRow}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Student</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 rounded-lg"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : `Save Enrolled (${rows.length})`}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Upload Student Roster (CSV)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Download the CSV template, fill student rows in Excel or Google Sheets, and upload.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1e3a8a] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV Template</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{csvFileName ? `Selected: ${csvFileName}` : 'Choose CSV File'}</span>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleCsvFileChange}
                className="hidden"
              />
            </label>
            {csvRows.length > 0 && (
              <span className="text-xs font-medium text-emerald-700">
                {csvRows.length} student row(s) ready for import
              </span>
            )}
          </div>

          {csvRows.length > 0 && (
            <>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2 px-3">Roll</th>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Gender</th>
                      <th className="py-2 px-3">Religion</th>
                      <th className="py-2 px-3">Guardian</th>
                      <th className="py-2 px-3">Mobile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {csvRows.slice(0, 25).map((r) => (
                      <tr key={r.tempId}>
                        <td className="py-2 px-3 font-mono-num">{r.roll}</td>
                        <td className="py-2 px-3 font-medium text-slate-900">{r.name}</td>
                        <td className="py-2 px-3">{r.gender}</td>
                        <td className="py-2 px-3">{r.religion}</td>
                        <td className="py-2 px-3">{r.guardianName || '—'}</td>
                        <td className="py-2 px-3 font-mono-num">{r.guardianPhone || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleImportCsv}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 rounded-lg"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Importing...' : `Import ${csvRows.length} Students`}</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
