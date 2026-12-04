import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { getExamResult, makeResultId, togglePublishExamResult } from '../services/examService';
import type {
  AcademicMasterPayload,
  ClassMappingsPayload,
  ExamResultDoc,
  ExamSetupPayload,
  ExamStudentTabulationRow,
  Institute,
} from '../types/portal';

interface ExamReportsManagerProps {
  institute: Institute;
  currentUid: string;
  canEdit: boolean;
  masterConfig: AcademicMasterPayload;
  mappingsConfig: ClassMappingsPayload | null;
  examSetup: ExamSetupPayload;
  onGoMarks: () => void;
  examTypeFilter?: 'Class Test' | 'semester' | 'all';
  defaultFocus?: 'tabulation' | 'marksheet';
}

export const ExamReportsManager: React.FC<ExamReportsManagerProps> = ({
  institute,
  currentUid,
  canEdit,
  masterConfig,
  mappingsConfig,
  examSetup,
  onGoMarks,
  examTypeFilter = 'all',
}) => {
  const examOptions = useMemo(() => {
    const pool = examSetup.exams;
    if (examTypeFilter === 'Class Test') {
      const filtered = pool.filter((e) => e.examType === 'Class Test');
      return filtered.length > 0 ? filtered : pool;
    }
    if (examTypeFilter === 'semester') {
      const filtered = pool.filter((e) => e.examType !== 'Class Test');
      return filtered.length > 0 ? filtered : pool;
    }
    return pool;
  }, [examSetup.exams, examTypeFilter]);

  const [selectedExamId, setSelectedExamId] = useState<string>(examOptions[0]?.id || '');

  useEffect(() => {
    if (examOptions.length > 0 && !examOptions.some((e) => e.id === selectedExamId)) {
      setSelectedExamId(examOptions[0].id);
    }
  }, [examOptions, selectedExamId]);

  const selectedExam = useMemo(
    () => examOptions.find((e) => e.id === selectedExamId) || examOptions[0] || null,
    [examOptions, selectedExamId]
  );

  const [department, setDepartment] = useState<string>(
    selectedExam && selectedExam.department !== 'All'
      ? selectedExam.department
      : masterConfig.departments[0] || 'School'
  );
  const [className, setClassName] = useState<string>(masterConfig.classes[0] || 'Six');
  const [shift, setShift] = useState<string>(masterConfig.shifts[0] || 'Day');
  const [section, setSection] = useState<string>(masterConfig.sections[0] || 'A');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (selectedExam && selectedExam.department !== 'All') {
      setDepartment(selectedExam.department);
    }
  }, [selectedExam]);

  const classOptions = useMemo(() => {
    const mapped = (mappingsConfig?.rows || [])
      .filter((r) => r.active && r.department === department)
      .map((r) => r.className);
    const unique = Array.from(new Set(mapped));
    return unique.length > 0 ? unique : masterConfig.classes;
  }, [mappingsConfig, department, masterConfig.classes]);

  useEffect(() => {
    if (classOptions.length > 0 && !classOptions.includes(className)) {
      setClassName(classOptions[0]);
    }
  }, [classOptions, className]);

  const [resultDoc, setResultDoc] = useState<ExamResultDoc | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatingPublish, setUpdatingPublish] = useState(false);
  const [selectedStudentRow, setSelectedStudentRow] = useState<ExamStudentTabulationRow | null>(
    null
  );
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedExam) {
      setResultDoc(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setFeedback(null);

    const resultId = makeResultId(selectedExam.id, className, shift, section);
    getExamResult(institute.id, resultId)
      .then((res) => {
        if (!cancelled) {
          setResultDoc(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load processed result.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [institute.id, selectedExam, className, shift, section]);

  const filteredRows = useMemo(() => {
    if (!resultDoc) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return resultDoc.rows;
    return resultDoc.rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        r.roll.toLowerCase().includes(q)
    );
  }, [resultDoc, searchQuery]);

  const handleTogglePublish = async () => {
    if (!canEdit || !resultDoc) return;
    setUpdatingPublish(true);
    setFeedback(null);
    try {
      const nextPublished = !resultDoc.published;
      await togglePublishExamResult(institute.id, currentUid, resultDoc.resultId, nextPublished);
      setResultDoc({ ...resultDoc, published: nextPublished });
      setFeedback({
        type: 'success',
        text: nextPublished
          ? 'Result status marked as Published.'
          : 'Result reverted to Draft / Unpublished.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update publish state.',
      });
    } finally {
      setUpdatingPublish(false);
    }
  };

  const exportTabulationCsv = () => {
    if (!resultDoc) return;
    const subjectHeaders = resultDoc.subjectColumns.map(
      (c) => `${c.subjectCode} ${c.subjectName} (${c.fullMarks})`
    );
    const headers = [
      'Roll',
      'Student ID',
      'Student Name',
      'Group',
      ...subjectHeaders,
      'Total Obtained',
      'Full Marks',
      resultDoc.gradingScale === 'cgpa4' ? 'CGPA' : 'GPA',
      'Grade',
      'Merit Position',
      'Status',
    ];

    const csvRows = resultDoc.rows.map((r) => {
      const subjValues = resultDoc.subjectColumns.map((col) => {
        const sub = r.subjects[col.subjectId];
        if (!sub) return '-';
        if (sub.absent) return 'AB (0)';
        return `${sub.total} (${sub.grade})`;
      });
      return [
        r.roll,
        r.studentCode,
        r.name,
        r.group,
        ...subjValues,
        String(r.totalObtained),
        String(r.totalFull),
        r.gpa.toFixed(2),
        r.letterGrade,
        r.meritPosition > 0 ? String(r.meritPosition) : '-',
        r.passed ? 'Passed' : 'Failed',
      ]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(',');
    });

    const csv = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${institute.code}_tabulation_${className}_${section}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const scaleLabel = resultDoc?.gradingScale === 'cgpa4' ? 'CGPA (4.00)' : 'GPA (5.00)';

  return (
    <div className="space-y-5">
      {/* Main Tabulation View (Hidden in print if individual transcript modal is open) */}
      <div className={selectedStudentRow ? 'print:hidden space-y-5' : 'space-y-5'}>
        {feedback && (
          <div
            className={`print:hidden px-4 py-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Header */}
        <div className="print:hidden bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-bold text-slate-900">Tabulation Sheet &amp; Marksheets</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Review processed class-section tabulation, export CSV, publish results, and print student transcripts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {resultDoc && (
              <>
                <button
                  type="button"
                  onClick={exportTabulationCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Tabulation</span>
                </button>
                {canEdit && (
                  <button
                    type="button"
                    disabled={updatingPublish}
                    onClick={handleTogglePublish}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 ${
                      resultDoc.published
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
                    }`}
                  >
                    {resultDoc.published ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Published (Click to Unpublish)</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Publish Result</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Filter Controls */}
        <div className="print:hidden bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Examination Term
            </label>
            <select
              value={selectedExam?.id || ''}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-medium"
            >
              {examOptions.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.academicYear})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Department / Wing
            </label>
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
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Class</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {classOptions.map((c) => (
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
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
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
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {masterConfig.sections.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Loading processed tabulation sheet...
          </div>
        ) : !resultDoc ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
            <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-sm font-bold text-slate-900">No Processed Result Yet</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Subject marks for{' '}
              <strong>
                {department} · {className} · {shift} · Section {section}
              </strong>{' '}
              have not been aggregated for this exam yet.
            </p>
            <button
              type="button"
              onClick={onGoMarks}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
            >
              Go to Mark Input &amp; Process
            </button>
          </div>
        ) : (
          <>
            {/* Print-Only Header */}
            <div className="hidden print:block text-center pb-4 border-b border-slate-300 mb-4">
              <div className="text-lg font-bold text-slate-900">{institute.name}</div>
              <div className="text-xs text-slate-600">{institute.address}</div>
              <div className="text-sm font-bold text-slate-900 mt-2">
                Tabulation Sheet — {resultDoc.examTitle}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {resultDoc.department} · Class {resultDoc.className} · {resultDoc.shift} Shift ·
                Section {resultDoc.section} · Year {resultDoc.academicYear}
              </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-medium text-slate-500">Appeared</div>
                <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                  {resultDoc.summary.totalAppeared}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-medium text-slate-500">Passed</div>
                <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                  {resultDoc.summary.passedCount}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-medium text-slate-500">Failed</div>
                <div className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                  {resultDoc.summary.failedCount}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-medium text-slate-500">Pass Rate</div>
                <div className="text-xl font-bold text-[#2563eb] mt-1 tabular-nums">
                  {resultDoc.summary.passRate}%
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-medium text-slate-500">Highest Total</div>
                <div className="text-xl font-bold text-[#1e3a8a] mt-1 tabular-nums">
                  {resultDoc.summary.highestTotal}
                </div>
              </div>
            </div>

            {/* Tabulation Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="print:hidden px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <Award className="w-4 h-4 text-[#2563eb]" />
                  <span className="font-bold text-slate-900">{resultDoc.examTitle}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{scaleLabel}</span>
                  <span className="text-slate-400">·</span>
                  <span
                    className={`font-semibold ${
                      resultDoc.published ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {resultDoc.published ? 'Published' : 'Draft'}
                  </span>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search roll, ID, or name..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563eb]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-3">Roll</th>
                      <th className="py-2.5 px-3">Student</th>
                      {resultDoc.subjectColumns.map((col) => (
                        <th key={col.subjectId} className="py-2.5 px-3 text-center whitespace-nowrap">
                          <div>{col.subjectCode}</div>
                          <div className="text-[10px] font-normal text-slate-500 max-w-[96px] truncate mx-auto">
                            {col.subjectName}
                          </div>
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-3 text-right">
                        {resultDoc.gradingScale === 'cgpa4' ? 'CGPA' : 'GPA'}
                      </th>
                      <th className="py-2.5 px-3 text-center">Grade</th>
                      <th className="py-2.5 px-3 text-center">Merit</th>
                      <th className="py-2.5 px-3 text-center">Result</th>
                      <th className="print:hidden py-2.5 px-3 text-right">Transcript</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.map((row) => (
                      <tr key={row.studentId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900">
                          {row.roll}
                        </td>
                        <td className="py-2.5 px-3 min-w-[160px]">
                          <div className="font-semibold text-slate-900">{row.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono-num">
                            {row.studentCode} · {row.group}
                          </div>
                        </td>
                        {resultDoc.subjectColumns.map((col) => {
                          const sub = row.subjects[col.subjectId];
                          return (
                            <td
                              key={col.subjectId}
                              className="py-2.5 px-3 text-center font-mono-num whitespace-nowrap"
                            >
                              {!sub ? (
                                <span className="text-slate-300">—</span>
                              ) : sub.absent ? (
                                <span className="text-rose-700 font-semibold">AB</span>
                              ) : (
                                <span
                                  className={
                                    sub.passed ? 'text-slate-800' : 'text-rose-700 font-semibold'
                                  }
                                >
                                  {sub.total}{' '}
                                  <span className="text-[10px] text-slate-500">({sub.grade})</span>
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-3 text-right font-mono-num font-bold text-slate-900">
                          {row.totalObtained}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#1e3a8a]">
                          {row.gpa.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                          {row.letterGrade}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono-num font-semibold text-slate-700">
                          {row.meritPosition > 0 ? `#${row.meritPosition}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`font-semibold ${
                              row.passed ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {row.passed ? 'Pass' : 'Fail'}
                          </span>
                        </td>
                        <td className="print:hidden py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedStudentRow(row)}
                            className="inline-flex items-center gap-1 text-[#2563eb] hover:underline font-semibold whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Marksheet</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Printable Individual Academic Transcript / Marksheet Modal */}
      {selectedStudentRow && resultDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 print:static print:bg-white flex items-center justify-center p-4 print:p-0 overflow-y-auto">
          <div className="bg-white border border-slate-200 print:border-slate-300 rounded-2xl print:rounded-none max-w-3xl w-full shadow-lg print:shadow-none overflow-hidden my-auto">
            <div className="print:hidden px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900">Academic Transcript / Marksheet</div>
              <button
                type="button"
                onClick={() => setSelectedStudentRow(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5 text-xs">
              {/* Institute Letterhead */}
              <div className="text-center border-b border-slate-200 pb-4">
                <div className="text-lg font-bold text-slate-900">{institute.name}</div>
                <div className="text-slate-500 mt-0.5">
                  {institute.address} {institute.code ? `· EIIN / Code: ${institute.code}` : ''}
                </div>
                <div className="text-sm font-bold text-[#2563eb] mt-2 uppercase tracking-wide">
                  Academic Transcript — {resultDoc.examTitle}
                </div>
              </div>

              {/* Student Metadata */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <div className="text-[10px] text-slate-500">Student Name</div>
                  <div className="font-bold text-slate-900 mt-0.5">{selectedStudentRow.name}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Roll &amp; Student ID</div>
                  <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                    {selectedStudentRow.roll} · {selectedStudentRow.studentCode}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Class / Wing</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {resultDoc.department} · {resultDoc.className} ({resultDoc.section})
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Group / Shift / Year</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {selectedStudentRow.group} · {resultDoc.shift} · {resultDoc.academicYear}
                  </div>
                </div>
              </div>

              {/* Subject-wise Marks Breakdown */}
              <table className="w-full border border-slate-200 border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-2 px-3 text-left">Code</th>
                    <th className="py-2 px-3 text-left">Subject Name</th>
                    <th className="py-2 px-3 text-right">Full</th>
                    <th className="py-2 px-3 text-right">Written</th>
                    <th className="py-2 px-3 text-right">MCQ</th>
                    <th className="py-2 px-3 text-right">Practical</th>
                    <th className="py-2 px-3 text-right">Total</th>
                    <th className="py-2 px-3 text-center">Grade</th>
                    <th className="py-2 px-3 text-right">GP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {resultDoc.subjectColumns.map((col) => {
                    const sub = selectedStudentRow.subjects[col.subjectId];
                    if (!sub) return null;
                    return (
                      <tr key={col.subjectId}>
                        <td className="py-2 px-3 font-mono-num text-slate-600">{col.subjectCode}</td>
                        <td className="py-2 px-3 font-medium text-slate-900">
                          {col.subjectName}
                          {col.subjectType === 'Optional (4th)' && (
                            <span className="text-[10px] text-slate-500 ml-1.5">(4th Subject)</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num text-slate-600">
                          {col.fullMarks}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num">
                          {sub.absent ? 'AB' : sub.written}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num">
                          {sub.absent ? 'AB' : sub.mcq}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num">
                          {sub.absent ? 'AB' : sub.practical}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num font-bold text-slate-900">
                          {sub.total}
                        </td>
                        <td
                          className={`py-2 px-3 text-center font-bold ${
                            sub.passed ? 'text-slate-900' : 'text-rose-700'
                          }`}
                        >
                          {sub.grade}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-num font-semibold">
                          {sub.gpa.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Final GPA & Merit Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-[10px] text-slate-500">Total Marks Obtained</div>
                  <div className="text-sm font-bold font-mono-num text-slate-900 mt-0.5">
                    {selectedStudentRow.totalObtained} / {selectedStudentRow.totalFull}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-[10px] text-slate-500">
                    {resultDoc.gradingScale === 'cgpa4' ? 'Final CGPA' : 'Final GPA'}
                  </div>
                  <div className="text-sm font-bold font-mono-num text-[#1e3a8a] mt-0.5">
                    {selectedStudentRow.gpa.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-[10px] text-slate-500">Overall Grade</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {selectedStudentRow.letterGrade}
                  </div>
                </div>
                <div className="p-3 border border-slate-200 rounded-lg">
                  <div className="text-[10px] text-slate-500">Merit &amp; Status</div>
                  <div
                    className={`text-sm font-bold mt-0.5 ${
                      selectedStudentRow.passed ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {selectedStudentRow.passed
                      ? `Passed (Rank #${selectedStudentRow.meritPosition})`
                      : 'Failed'}
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-6 pt-10 text-center text-[11px] text-slate-600">
                <div className="border-t border-slate-300 pt-2">Class Teacher</div>
                <div className="border-t border-slate-300 pt-2">Controller of Examinations</div>
                <div className="border-t border-slate-300 pt-2">Principal / Head of Institute</div>
              </div>

              <div className="print:hidden flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedStudentRow(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Marksheet</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
