import React from 'react';
import {
  Award,
  Banknote,
  Calendar,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  GraduationCap,
  Landmark,
  Layers,
  Mail,
  Send,
  Sliders,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import type {
  AcademicMasterPayload,
  AttendanceDailyTotal,
  CalendarPayload,
  ClassMappingsPayload,
  Institute,
  ScreenId,
  SubjectsPayload,
} from '../types/portal';

interface InstituteDashboardProps {
  institute: Institute;
  masterConfig: AcademicMasterPayload | null;
  mappingsConfig: ClassMappingsPayload | null;
  subjectsConfig: SubjectsPayload | null;
  calendarConfig: CalendarPayload | null;
  todayAttendance?: AttendanceDailyTotal | null;
  onNavigate: (screen: ScreenId) => void;
}

export const InstituteDashboard: React.FC<InstituteDashboardProps> = ({
  institute,
  masterConfig,
  mappingsConfig,
  subjectsConfig,
  calendarConfig,
  todayAttendance,
  onNavigate,
}) => {
  const { tx } = useLanguage();
  const stats = institute.stats;
  const totalMappings = mappingsConfig?.rows.length || 0;
  const totalDepartments = masterConfig?.departments.length || 0;
  const totalSubjects = subjectsConfig?.items.length || 0;
  const totalHolidays = calendarConfig?.holidays.length || 0;
  const weekendsCount = (calendarConfig?.weekends.length || 2) * 52;
  const workingDays = Math.max(0, 365 - weekendsCount - totalHolidays);

  const malePct = stats.totalStudents > 0 ? Math.round((stats.maleStudents / stats.totalStudents) * 100) : 0;
  const femalePct = stats.totalStudents > 0 ? Math.round((stats.femaleStudents / stats.totalStudents) * 100) : 0;

  const attTotal = todayAttendance?.totalMarked || 0;
  const attPresent = todayAttendance?.present || 0;
  const attLate = todayAttendance?.late || 0;
  const attAbsent = todayAttendance?.absent || 0;
  const attLeave = todayAttendance?.leave || 0;
  const attRate = attTotal > 0 ? Math.round(((attPresent + attLate) / attTotal) * 100) : 0;
  const notMarked = Math.max(0, stats.activeStudents - attTotal);

  return (
    <div className="space-y-6">
      {/* Dashboard Overview Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#0f8f7f] flex flex-wrap items-center gap-2">
            <span>{tx('Operational Analytics', 'কার্যক্রম ও পরিসংখ্যান')}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono-num">
              {tx('ID:', 'কোড:')} {institute.code}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {tx('Active Year', 'চলতি বছর')}{' '}
              <strong className="font-mono-num">{masterConfig?.activeYear || '2026'}</strong>
            </span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 mt-1">
            {institute.name} — {tx('Dashboard', 'ড্যাশবোর্ড')}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>{tx('View Home & Calendar', 'হোম ও ক্যালেন্ডার দেখুন')}</span>
        </button>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {tx('Total Students', 'মোট শিক্ষার্থী')}
            </span>
            <GraduationCap className="w-4 h-4 text-[#0f8f7f]" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.totalStudents}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {tx('Active:', 'সক্রিয়:')} {stats.activeStudents} · {tx('Limit:', 'সীমা:')}{' '}
            {institute.studentLimit}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {tx('Total Staff', 'মোট শিক্ষক ও স্টাফ')}
            </span>
            <Users className="w-4 h-4 text-[#1e3a8a]" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.totalStaff}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {tx('Teachers & administration', 'শিক্ষক ও অফিস প্রশাসন')}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {tx('Fee Collection (Month)', 'চলতি মাসে ফি আদায়')}
            </span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            ৳{stats.feeCollectedMonth.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {tx('Due:', 'বকেয়া:')} ৳{stats.feeDueTotal.toLocaleString()}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {tx('Academic & Exams', 'একাডেমিক ও পরীক্ষা')}
            </span>
            <Layers className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.activeExams} {tx('Active', 'চলমান')}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {totalMappings} {tx('classes', 'শ্রেণি')} · {totalDepartments} {tx('wings', 'বিভাগ')} ·{' '}
            {totalSubjects} {tx('subjects', 'বিষয়')}
          </div>
        </div>
      </div>

      {/* Charts & Calendar Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Academic Structure Breakdown */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {tx('Academic Structure', 'একাডেমিক কাঠামো')}
              </h2>
              <p className="text-xs text-slate-500">
                {tx('Configured departments & class wings', 'সেট করা বিভাগ ও শ্রেণি')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ms-class-mapping')}
              className="text-xs font-semibold text-[#0f8f7f] hover:underline whitespace-nowrap"
            >
              {tx('Configure', 'সেটআপ')}
            </button>
          </div>

          <div className="space-y-2.5">
            {(masterConfig?.departments || []).slice(0, 6).map((dept) => {
              const count = (mappingsConfig?.rows || []).filter((r) => r.department === dept).length;
              return (
                <div
                  key={dept}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-b-0"
                >
                  <span className="font-medium text-slate-800">{dept}</span>
                  <span className="font-mono-num text-slate-500">
                    {count} {tx('mapped classes', 'টি শ্রেণি')}
                  </span>
                </div>
              );
            })}
            {(masterConfig?.departments.length || 0) > 6 && (
              <div className="text-xs text-slate-500">
                + {(masterConfig?.departments.length || 0) - 6}{' '}
                {tx('more departments in Master Settings', 'আরও বিভাগ মাস্টার সেটিংসে আছে')}
              </div>
            )}
          </div>
        </div>

        {/* Gender & Attendance Snapshot */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {tx("Today's Attendance & Gender", 'আজকের হাজিরা ও শিক্ষার্থী অনুপাত')}
              </h2>
              <p className="text-xs text-slate-500">
                {tx('Live student presence & distribution', 'আজকের উপস্থিতি ও ছাত্র-ছাত্রী সংখ্যা')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('att-take')}
              className="text-xs font-semibold text-[#0f8f7f] hover:underline whitespace-nowrap"
            >
              {tx('Mark Today', 'হাজিরা নিন')}
            </button>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                {tx("Today's Attendance Rate", 'আজকের উপস্থিতির হার')}
              </span>
              <span className="font-mono-num font-bold text-[#0f8f7f]">
                {attTotal > 0 ? `${attRate}%` : tx('Not Marked', 'নেওয়া হয়নি')}
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#0f8f7f]" style={{ width: `${attRate}%` }} />
            </div>
            <div className="grid grid-cols-4 gap-1 text-[11px] pt-1 text-slate-600 tabular-nums">
              <span>
                {tx('P:', 'উঃ')}{' '}
                <strong className="text-emerald-700">{attPresent}</strong>
              </span>
              <span>
                {tx('A:', 'অনুঃ')}{' '}
                <strong className="text-rose-700">{attAbsent}</strong>
              </span>
              <span>
                {tx('L/Lv:', 'দে/ছুঃ')}{' '}
                <strong className="text-amber-700">{attLate + attLeave}</strong>
              </span>
              <span>
                {tx('Unmarked:', 'বাকি:')}{' '}
                <strong className="text-slate-800">{notMarked}</strong>
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  {tx('Male', 'ছাত্র')} ({stats.maleStudents})
                </span>
                <span className="font-mono-num text-slate-800">{malePct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#1e3a8a]" style={{ width: `${malePct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  {tx('Female', 'ছাত্রী')} ({stats.femaleStudents})
                </span>
                <span className="font-mono-num text-slate-800">{femalePct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#0f8f7f]" style={{ width: `${femalePct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Academic Calendar Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {tx('Academic Calendar', 'একাডেমিক ক্যালেন্ডার')}
              </h2>
              <p className="text-xs text-slate-500">
                {tx('Year', 'বছর')} {calendarConfig?.year || '2026'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ms-academic-calendar')}
              className="text-xs font-semibold text-[#0f8f7f] hover:underline whitespace-nowrap"
            >
              {tx('Manage', 'পরিচালনা')}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-lg font-bold text-slate-900 tabular-nums">{workingDays}</div>
              <div className="text-[11px] text-slate-500">{tx('Working Days', 'কর্মদিবস')}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-lg font-bold text-slate-900 tabular-nums">{weekendsCount}</div>
              <div className="text-[11px] text-slate-500">{tx('Weekends', 'সাপ্তাহিক ছুটি')}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="text-lg font-bold text-slate-900 tabular-nums">{totalHolidays}</div>
              <div className="text-[11px] text-slate-500">{tx('Holidays', 'অন্যান্য ছুটি')}</div>
            </div>
          </div>

          <div className="space-y-2">
            {(calendarConfig?.holidays || []).slice(0, 3).map((h) => (
              <div key={h.id} className="flex items-center justify-between text-xs">
                <span className="text-slate-700 truncate pr-2">{h.title}</span>
                <span className="font-mono-num text-slate-500 shrink-0">{h.date}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-3">
          {tx('Quick Actions & Portal Modules', 'দ্রুত শর্টকাট ও মডিউলসমূহ')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('stu-enrollment')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <UserPlus className="w-4 h-4 text-[#0f8f7f] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Student Enrollment', 'শিক্ষার্থী ভর্তি')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Manual batch entry & CSV bulk import', 'নতুন ভর্তি ও CSV ফাইল আপলোড')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('stu-directory')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <GraduationCap className="w-4 h-4 text-[#1e3a8a] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Student Directory', 'শিক্ষার্থী তালিকা')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Search, edit profiles & demographic summary', 'তথ্য খুঁজুন, সংশোধন ও সারসংক্ষেপ')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('att-take')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <ClipboardCheck className="w-4 h-4 text-emerald-600 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Student Attendance', 'শিক্ষার্থী হাজিরা')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Daily & exam sheets with approved leave sync', 'দৈনিক ও পরীক্ষার হাজিরা খাতা')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('hr-staff')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <UserCheck className="w-4 h-4 text-[#0f8f7f] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Staff & Teachers', 'শিক্ষক ও স্টাফ')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Enroll faculty, salaries & teacher mapping', 'শিক্ষক নিয়োগ, বেতন ও দায়িত্ব বণ্টন')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('hr-payroll')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Banknote className="w-4 h-4 text-emerald-600 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Payroll & Payslips', 'বেতন ও পে-স্লিপ')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Monthly salary sheet & printable slips', 'মাসিক বেতন শীট ও স্লিপ প্রিন্ট')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exam-setup')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Award className="w-4 h-4 text-[#0f8f7f] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Exam & Grading Scale', 'পরীক্ষা ও গ্রেডিং')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Class tests, semesters & GPA 5 / CGPA 4', 'ক্লাস টেস্ট, পরীক্ষা ও গ্রেডিং নিয়ম')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exam-marks')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Sliders className="w-4 h-4 text-[#1e3a8a] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Mark Input & Process', 'নম্বর ইনপুট ও প্রসেস')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Written, MCQ, practical & merit ranking', 'লিখিত, নৈর্ব্যক্তিক ও মেধাক্রম তৈরি')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exam-reports')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-violet-600 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Tabulation & Marksheet', 'মার্কশিট ও টেবুলেশন')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Class tabulation & printable transcripts', 'ফলাফল শীট ও মার্কশিট প্রিন্ট')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('fee-setup')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Wallet className="w-4 h-4 text-[#0f8f7f] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Fee Mapping & Waiver', 'ফি সেটআপ ও ছাড়')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Fee heads, class rates & concessions', 'ফি খাত, শ্রেণি হার ও এতিম/বিশেষ ছাড়')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('fee-collect')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <CreditCard className="w-4 h-4 text-emerald-600 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Quick Fee Collection', 'দ্রুত ফি আদায়')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Collect tuition & print money receipts', 'বেতন সংগ্রহ ও টাকার রসিদ প্রিন্ট')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('acc-voucher')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Landmark className="w-4 h-4 text-[#1e3a8a] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Vouchers & Transfers', 'ভাউচার ও লেনদেন')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Income, expense & fee/payroll sync', 'আয়, ব্যয় ও হিসাব সমন্বয়')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('acc-reports')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Banknote className="w-4 h-4 text-emerald-700 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Balance Sheet & Cash Flow', 'ব্যালেন্স শীট ও ক্যাশ ফ্লো')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Monthly cash flow & financial position', 'মাসিক জমা-খরচ ও আর্থিক বিবরণী')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('routine-manage')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Calendar className="w-4 h-4 text-[#0f8f7f] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Class & Exam Routine', 'ক্লাস ও পরীক্ষার রুটিন')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Weekly timetables & printable exam dates', 'সাপ্তাহিক ক্লাস ও পরীক্ষার সময়সূচি')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('layout-cards')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <FileCheck2 className="w-4 h-4 text-[#1e3a8a] mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('ID Card, Admit & TC', 'আইডি কার্ড, প্রবেশপত্র ও টিসি')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Printable ID cards, admit cards & certificates', 'কার্ড ও সনদপত্র প্রিন্ট')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('msg-sms')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <Send className="w-4 h-4 text-emerald-600 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Send SMS & Templates', 'এসএমএস ও টেমপ্লেট')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Bulk messaging, templates & credit logs', 'অভিভাবকদের এসএমএস ও ক্রেডিট লগ')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('adm-online')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#0f8f7f] hover:bg-teal-50/30 transition-colors"
          >
            <FilePlus2 className="w-4 h-4 text-violet-600 mb-2" />
            <div className="text-sm font-semibold text-slate-900">
              {tx('Online Admission', 'অনলাইন ভর্তি')}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tx('Applicant desk, slips & 1-click enrollment', 'আবেদন গ্রহণ ও ১-ক্লিকে ভর্তি')}
            </div>
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5" />
            <span>
              {tx('Subscription Plan:', 'সাবস্ক্রিপশন প্যাকেজ:')}{' '}
              <strong className="text-slate-700">{institute.planName}</strong> ·{' '}
              {tx('Expires', 'মেয়াদ')}{' '}
              <strong className="font-mono-num text-slate-700">{institute.subscriptionExpiresAt}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('help-subscription')}
            className="font-semibold text-[#0f8f7f] hover:underline"
          >
            {tx('View Subscription Details', 'প্যাকেজের বিস্তারিত দেখুন')}
          </button>
        </div>
      </div>
    </div>
  );
};
