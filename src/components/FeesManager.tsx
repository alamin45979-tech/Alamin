import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Download,
  Layers,
  Plus,
  Printer,
  Receipt,
  Save,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  computeWaiverAmount,
  deleteFeeReceipt,
  getCurrentMonthKey,
  getFeeLedger,
  recordFeeReceipt,
  saveFeeConfig,
  syncInstituteFeeStats,
} from '../services/financeService';
import type {
  AcademicMasterPayload,
  ClassMappingsPayload,
  FeeClassMappingItem,
  FeeConfigPayload,
  FeeFrequency,
  FeeHeadItem,
  FeeLedgerDoc,
  FeePaymentMethod,
  FeeReceiptLineItem,
  FeeReceiptRecord,
  Institute,
  InstituteStats,
  StudentFeeWaiverItem,
  StudentRecord,
} from '../types/portal';

interface FeesManagerProps {
  mode: 'fee-setup' | 'fee-collect';
  institute: Institute;
  currentUid: string;
  canEdit: boolean;
  masterConfig: AcademicMasterPayload;
  mappingsConfig: ClassMappingsPayload | null;
  feeConfig: FeeConfigPayload;
  students: StudentRecord[];
  onFeeConfigUpdated: (nextConfig: FeeConfigPayload, nextStats: InstituteStats) => void;
  onInstituteStatsUpdated: (nextStats: InstituteStats) => void;
  onGoCollect: () => void;
  onGoSetup: () => void;
  onGoEnroll: () => void;
  initialSetupTab?: 'mappings' | 'heads' | 'waivers';
  initialCollectTab?: 'roster' | 'receipts';
}

function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export const FeesManager: React.FC<FeesManagerProps> = ({
  mode,
  institute,
  currentUid,
  canEdit,
  masterConfig,
  mappingsConfig,
  feeConfig,
  students,
  onFeeConfigUpdated,
  onInstituteStatsUpdated,
  onGoCollect,
  onGoSetup,
  onGoEnroll,
  initialSetupTab,
  initialCollectTab,
}) => {
  const defaultYear = masterConfig.activeYear || masterConfig.academicYears[0] || '2026';

  // Setup state
  const [setupTab, setSetupTab] = useState<'mappings' | 'heads' | 'waivers'>(
    initialSetupTab || 'mappings'
  );
  const [newHeadName, setNewHeadName] = useState('');
  const [newHeadFreq, setNewHeadFreq] = useState<FeeFrequency>('Monthly');

  const [mapYear, setMapYear] = useState(defaultYear);
  const [mapDept, setMapDept] = useState(masterConfig.departments[0] || 'School');
  const [mapClass, setMapClass] = useState(masterConfig.classes[0] || 'Six');
  const [mapHeadId, setMapHeadId] = useState(feeConfig.feeHeads[0]?.id || '');
  const [mapAmount, setMapAmount] = useState('500');

  const [waiverSearch, setWaiverSearch] = useState('');
  const [waiverStudentId, setWaiverStudentId] = useState('');
  const [waiverHeadId, setWaiverHeadId] = useState(feeConfig.feeHeads[0]?.id || '');
  const [waiverType, setWaiverType] = useState<'percent' | 'fixed'>('percent');
  const [waiverValue, setWaiverValue] = useState('50');
  const [waiverReason, setWaiverReason] = useState('Merit Scholarship');

  // Collect state
  const [collectTab, setCollectTab] = useState<'roster' | 'receipts'>(
    initialCollectTab || 'roster'
  );

  useEffect(() => {
    if (initialSetupTab) setSetupTab(initialSetupTab);
  }, [initialSetupTab]);

  useEffect(() => {
    if (initialCollectTab) setCollectTab(initialCollectTab);
  }, [initialCollectTab]);
  const [colYear, setColYear] = useState(defaultYear);
  const [colDept, setColDept] = useState(masterConfig.departments[0] || 'School');
  const [colClass, setColClass] = useState(masterConfig.classes[0] || 'Six');
  const [colShift, setColShift] = useState(masterConfig.shifts[0] || 'Day');
  const [colSection, setColSection] = useState(masterConfig.sections[0] || 'A');
  const [colMonth, setColMonth] = useState<string>(getCurrentMonthKey);
  const [colSearch, setColSearch] = useState('');

  const [ledger, setLedger] = useState<FeeLedgerDoc | null>(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Payment Modal State
  const [payingStudent, setPayingStudent] = useState<StudentRecord | null>(null);
  const [payDrafts, setPayDrafts] = useState<Record<string, string>>({});
  const [payDate, setPayDate] = useState(getTodayStr);
  const [payMethod, setPayMethod] = useState<FeePaymentMethod>('Cash');
  const [payNote, setPayNote] = useState('');
  const [printableReceipt, setPrintableReceipt] = useState<FeeReceiptRecord | null>(null);

  const [confirmVoidReceiptId, setConfirmVoidReceiptId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const mapClassOptions = useMemo(() => {
    const mapped = (mappingsConfig?.rows || [])
      .filter((r) => r.active && r.department === mapDept)
      .map((r) => r.className);
    const unique = Array.from(new Set(mapped));
    return unique.length > 0 ? unique : masterConfig.classes;
  }, [mappingsConfig, mapDept, masterConfig.classes]);

  useEffect(() => {
    if (mapClassOptions.length > 0 && !mapClassOptions.includes(mapClass)) {
      setMapClass(mapClassOptions[0]);
    }
  }, [mapClassOptions, mapClass]);

  const colClassOptions = useMemo(() => {
    const mapped = (mappingsConfig?.rows || [])
      .filter((r) => r.active && r.department === colDept)
      .map((r) => r.className);
    const unique = Array.from(new Set(mapped));
    return unique.length > 0 ? unique : masterConfig.classes;
  }, [mappingsConfig, colDept, masterConfig.classes]);

  useEffect(() => {
    if (colClassOptions.length > 0 && !colClassOptions.includes(colClass)) {
      setColClass(colClassOptions[0]);
    }
  }, [colClassOptions, colClass]);

  // Load class ledger in fee-collect mode
  useEffect(() => {
    if (mode !== 'fee-collect') return;
    let cancelled = false;
    setLoadingLedger(true);
    setFeedback(null);

    getFeeLedger(institute.id, colYear, colDept, colClass)
      .then((docData) => {
        if (!cancelled) setLedger(docData);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load class fee ledger.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingLedger(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, institute.id, colYear, colDept, colClass]);

  const persistFeeConfig = async (nextConfig: FeeConfigPayload, msg: string) => {
    if (!canEdit) return;
    setSaving(true);
    setFeedback(null);
    try {
      const mergedConfig: FeeConfigPayload = {
        ...feeConfig,
        ...nextConfig,
      };
      await saveFeeConfig(institute.id, currentUid, mergedConfig);
      const nextStats = await syncInstituteFeeStats(institute, students, mergedConfig);
      onFeeConfigUpdated(mergedConfig, nextStats);
      setFeedback({ type: 'success', text: msg });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save fee configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  // Setup Handlers
  const handleAddFeeHead = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newHeadName.trim();
    if (!name || !canEdit) return;
    const newItem: FeeHeadItem = {
      id: `fhead-${Date.now().toString(36)}`,
      name,
      frequency: newHeadFreq,
      active: true,
    };
    const nextConfig: FeeConfigPayload = {
      ...feeConfig,
      feeHeads: [...feeConfig.feeHeads, newItem],
    };
    setNewHeadName('');
    await persistFeeConfig(nextConfig, `Added fee head "${name}".`);
  };

  const handleToggleHeadActive = async (id: string) => {
    const nextConfig: FeeConfigPayload = {
      ...feeConfig,
      feeHeads: feeConfig.feeHeads.map((h) => (h.id === id ? { ...h, active: !h.active } : h)),
    };
    await persistFeeConfig(nextConfig, 'Fee head status updated.');
  };

  const handleAddMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const head = feeConfig.feeHeads.find((h) => h.id === mapHeadId);
    const amt = Math.max(0, Number(mapAmount) || 0);
    if (!head || amt <= 0) {
      setFeedback({ type: 'error', text: 'Select a fee head and enter an amount above 0.' });
      return;
    }

    const existsIdx = feeConfig.feeMappings.findIndex(
      (m) =>
        m.academicYear === mapYear &&
        m.department === mapDept &&
        m.className === mapClass &&
        m.feeHeadId === head.id
    );

    let nextMappings: FeeClassMappingItem[];
    if (existsIdx >= 0) {
      nextMappings = feeConfig.feeMappings.map((m, idx) =>
        idx === existsIdx ? { ...m, amount: amt, feeHeadName: head.name, active: true } : m
      );
    } else {
      const row: FeeClassMappingItem = {
        id: `fmap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        academicYear: mapYear,
        department: mapDept,
        className: mapClass,
        feeHeadId: head.id,
        feeHeadName: head.name,
        amount: amt,
        active: true,
      };
      nextMappings = [row, ...feeConfig.feeMappings];
    }

    await persistFeeConfig(
      { ...feeConfig, feeMappings: nextMappings },
      `Saved ${head.name} (৳${amt}) for ${mapDept} · ${mapClass}.`
    );
  };

  const handleDeleteMapping = async (id: string) => {
    const nextConfig: FeeConfigPayload = {
      ...feeConfig,
      feeMappings: feeConfig.feeMappings.filter((m) => m.id !== id),
    };
    await persistFeeConfig(nextConfig, 'Removed class fee mapping.');
  };

  const activeStudentsForWaiver = useMemo(() => {
    const q = waiverSearch.trim().toLowerCase();
    return students
      .filter((s) => s.status === 'active')
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.roll.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [students, waiverSearch]);

  const handleAddWaiver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const stu = students.find((s) => s.id === waiverStudentId);
    const head = feeConfig.feeHeads.find((h) => h.id === waiverHeadId);
    const val = Math.max(0, Number(waiverValue) || 0);
    if (!stu || !head || val <= 0) {
      setFeedback({ type: 'error', text: 'Select a student, fee head, and valid discount.' });
      return;
    }

    const waiver: StudentFeeWaiverItem = {
      id: `wv-${Date.now().toString(36)}`,
      studentId: stu.id,
      studentCode: stu.studentCode,
      studentName: stu.name,
      department: stu.department,
      className: stu.className,
      feeHeadId: head.id,
      feeHeadName: head.name,
      discountType: waiverType,
      discountValue: val,
      reason: waiverReason.trim() || 'Concession',
      active: true,
    };
    await persistFeeConfig(
      { ...feeConfig, waivers: [waiver, ...feeConfig.waivers] },
      `Assigned waiver to ${stu.name} (${stu.studentCode}).`
    );
  };

  const handleDeleteWaiver = async (id: string) => {
    await persistFeeConfig(
      { ...feeConfig, waivers: feeConfig.waivers.filter((w) => w.id !== id) },
      'Student fee waiver removed.'
    );
  };

  // Collection Helpers
  const classFeeMappings = useMemo(
    () =>
      feeConfig.feeMappings.filter(
        (m) =>
          m.active &&
          m.academicYear === colYear &&
          m.department === colDept &&
          m.className === colClass
      ),
    [feeConfig.feeMappings, colYear, colDept, colClass]
  );

  const headFreqMap = useMemo(() => {
    const map = new Map<string, FeeFrequency>();
    for (const h of feeConfig.feeHeads) map.set(h.id, h.frequency);
    return map;
  }, [feeConfig.feeHeads]);

  const matchingStudents = useMemo(() => {
    const q = colSearch.trim().toLowerCase();
    return students
      .filter(
        (s) =>
          s.status === 'active' &&
          s.academicYear === colYear &&
          s.department === colDept &&
          s.className === colClass &&
          s.shift === colShift &&
          s.section === colSection
      )
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.roll.toLowerCase().includes(q)
      )
      .sort((a, b) => (Number(a.roll) || 999999) - (Number(b.roll) || 999999));
  }, [students, colYear, colDept, colClass, colShift, colSection, colSearch]);

  const studentFeeSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        expectedNet: number;
        paid: number;
        due: number;
        breakdown: Array<{
          feeHeadId: string;
          feeHeadName: string;
          base: number;
          waiver: number;
          net: number;
          alreadyPaid: number;
          remaining: number;
        }>;
      }
    >();

    const receipts = ledger?.receipts || [];
    for (const stu of matchingStudents) {
      const stuReceipts = receipts.filter((r) => r.studentId === stu.id);
      const monthPaid: Record<string, number> = {};
      const yearPaid: Record<string, number> = {};
      for (const r of stuReceipts) {
        for (const it of r.items || []) {
          yearPaid[it.feeHeadId] = (yearPaid[it.feeHeadId] || 0) + Number(it.paidAmount || 0);
          if (r.monthKey === colMonth) {
            monthPaid[it.feeHeadId] = (monthPaid[it.feeHeadId] || 0) + Number(it.paidAmount || 0);
          }
        }
      }

      let expectedNet = 0;
      let paid = 0;
      let due = 0;
      const breakdown = classFeeMappings.map((m) => {
        const waiver = computeWaiverAmount(m.amount, stu.id, m.feeHeadId, feeConfig);
        const net = Math.max(0, m.amount - waiver);
        const freq = headFreqMap.get(m.feeHeadId) || 'Monthly';
        const alreadyPaid =
          freq === 'Monthly' ? monthPaid[m.feeHeadId] || 0 : yearPaid[m.feeHeadId] || 0;
        const remaining = Math.max(0, net - alreadyPaid);
        expectedNet += net;
        paid += alreadyPaid;
        due += remaining;
        return {
          feeHeadId: m.feeHeadId,
          feeHeadName: m.feeHeadName,
          base: m.amount,
          waiver,
          net,
          alreadyPaid,
          remaining,
        };
      });

      map.set(stu.id, { expectedNet, paid, due, breakdown });
    }
    return map;
  }, [matchingStudents, ledger, classFeeMappings, feeConfig, headFreqMap, colMonth]);

  const openPaymentModal = (stu: StudentRecord) => {
    const info = studentFeeSummary.get(stu.id);
    const nextDrafts: Record<string, string> = {};
    for (const item of info?.breakdown || []) {
      nextDrafts[item.feeHeadId] = String(item.remaining);
    }
    setPayDrafts(nextDrafts);
    setPayNote('');
    setPayMethod('Cash');
    setPayDate(getTodayStr());
    setPayingStudent(stu);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !payingStudent) return;
    const info = studentFeeSummary.get(payingStudent.id);
    if (!info) return;

    const lineItems: FeeReceiptLineItem[] = [];
    let totalBase = 0;
    let totalWaiver = 0;
    let totalPaid = 0;

    for (const b of info.breakdown) {
      const amt = Math.max(0, Math.round(Number(payDrafts[b.feeHeadId]) || 0));
      if (amt <= 0) continue;
      lineItems.push({
        feeHeadId: b.feeHeadId,
        feeHeadName: b.feeHeadName,
        baseAmount: b.base,
        waiverAmount: b.waiver,
        netAmount: b.net,
        paidAmount: amt,
      });
      totalBase += b.base;
      totalWaiver += b.waiver;
      totalPaid += amt;
    }

    if (lineItems.length === 0 || totalPaid <= 0) {
      setFeedback({ type: 'error', text: 'Enter at least one fee amount greater than ৳0.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const receiptNo = `RCP-${colMonth.replace('-', '')}-${String(
        (ledger?.receipts.length || 0) + 1
      ).padStart(4, '0')}`;
      const receipt: FeeReceiptRecord = {
        id: `rcp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        receiptNo,
        date: payDate,
        monthKey: colMonth,
        studentId: payingStudent.id,
        studentCode: payingStudent.studentCode,
        studentName: payingStudent.name,
        roll: payingStudent.roll,
        department: payingStudent.department,
        className: payingStudent.className,
        shift: payingStudent.shift,
        section: payingStudent.section,
        items: lineItems,
        totalBase,
        totalWaiver,
        totalPaid,
        paymentMethod: payMethod,
        note: payNote.trim(),
        collectedByUid: currentUid,
      };

      const res = await recordFeeReceipt({
        institute,
        uid: currentUid,
        academicYear: colYear,
        department: colDept,
        className: colClass,
        receipt,
        students,
        feeConfig,
      });

      setLedger(res.ledger);
      onInstituteStatsUpdated(res.nextStats);
      setPayingStudent(null);
      setPrintableReceipt(receipt);
      setFeedback({
        type: 'success',
        text: `Collected ৳${totalPaid.toLocaleString()} from ${payingStudent.name} (${receiptNo}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save fee receipt.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleVoidReceipt = async (receiptId: string) => {
    if (!canEdit || !ledger) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await deleteFeeReceipt({
        institute,
        uid: currentUid,
        ledger,
        receiptId,
        students,
        feeConfig,
      });
      setLedger(res.ledger);
      onInstituteStatsUpdated(res.nextStats);
      setConfirmVoidReceiptId(null);
      setFeedback({ type: 'success', text: 'Receipt voided and institute fee stats updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to void receipt.',
      });
    } finally {
      setSaving(false);
    }
  };

  const exportReceiptsCsv = () => {
    const list = ledger?.receipts || [];
    const headers = [
      'Receipt No',
      'Date',
      'Month',
      'Student ID',
      'Roll',
      'Student Name',
      'Section',
      'Method',
      'Waiver',
      'Paid Amount',
    ];
    const rows = list.map((r) =>
      [
        r.receiptNo,
        r.date,
        r.monthKey,
        r.studentCode,
        r.roll,
        r.studentName,
        r.section,
        r.paymentMethod,
        String(r.totalWaiver),
        String(r.totalPaid),
      ]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${institute.code}_fee_receipts_${colClass}_${colYear}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // -------------------------------------------------------------------------
  // MODE 1: FEE MAPPING & WAIVER SETUP
  // -------------------------------------------------------------------------
  if (mode === 'fee-setup') {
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

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-bold text-slate-900">Fee Mapping &amp; Student Waivers</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Define fee heads, assign class-wise amounts across School, College &amp; Madrasah wings, and grant waivers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setSetupTab('mappings')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  setupTab === 'mappings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Class Mapping ({feeConfig.feeMappings.length})
              </button>
              <button
                type="button"
                onClick={() => setSetupTab('heads')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  setupTab === 'heads' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Fee Heads ({feeConfig.feeHeads.length})
              </button>
              <button
                type="button"
                onClick={() => setSetupTab('waivers')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  setupTab === 'waivers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Waivers ({feeConfig.waivers.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onGoCollect}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
            >
              Quick Collection
            </button>
          </div>
        </div>

        {setupTab === 'mappings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {canEdit && (
              <form
                onSubmit={handleAddMapping}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 self-start"
              >
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#2563eb]" />
                  <h2 className="text-sm font-bold text-slate-900">Assign Class Fee</h2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Academic Year
                    </label>
                    <select
                      value={mapYear}
                      onChange={(e) => setMapYear(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
                    >
                      {masterConfig.academicYears.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Department / Wing
                    </label>
                    <select
                      value={mapDept}
                      onChange={(e) => setMapDept(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {masterConfig.departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Class
                  </label>
                  <select
                    value={mapClass}
                    onChange={(e) => setMapClass(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {mapClassOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Fee Head
                  </label>
                  <select
                    value={mapHeadId}
                    onChange={(e) => setMapHeadId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {feeConfig.feeHeads
                      .filter((h) => h.active)
                      .map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.frequency})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Amount (৳ BDT)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={mapAmount}
                    onChange={(e) => setMapAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Fee Mapping'}</span>
                </button>
              </form>
            )}

            <div
              className={`${
                canEdit ? 'lg:col-span-8' : 'lg:col-span-12'
              } bg-white border border-slate-200 rounded-xl overflow-hidden`}
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Class-Wise Fee Schedule</h2>
                <span className="text-xs text-slate-500 font-mono-num">
                  {feeConfig.feeMappings.length} rules
                </span>
              </div>

              {feeConfig.feeMappings.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No fee mappings configured yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-2.5 px-4">Year</th>
                        <th className="py-2.5 px-3">Department</th>
                        <th className="py-2.5 px-3">Class</th>
                        <th className="py-2.5 px-3">Fee Head</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        {canEdit && <th className="py-2.5 px-4 text-right">Remove</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {feeConfig.feeMappings.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono-num font-semibold text-slate-700">
                            {m.academicYear}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{m.department}</td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">{m.className}</td>
                          <td className="py-2.5 px-3 text-slate-800">{m.feeHeadName}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#2563eb]">
                            ৳{m.amount.toLocaleString()}
                          </td>
                          {canEdit && (
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteMapping(m.id)}
                                className="p-1 text-slate-400 hover:text-rose-600"
                                title="Delete mapping"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {setupTab === 'heads' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {canEdit && (
              <form
                onSubmit={handleAddFeeHead}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 self-start"
              >
                <h2 className="text-sm font-bold text-slate-900">Create Fee Head</h2>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Fee Head Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newHeadName}
                    onChange={(e) => setNewHeadName(e.target.value)}
                    placeholder="e.g. Lab Fee / Madrasah Lillah Fund"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Billing Frequency
                  </label>
                  <select
                    value={newHeadFreq}
                    onChange={(e) => setNewHeadFreq(e.target.value as FeeFrequency)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="One-Time">One-Time (Yearly)</option>
                    <option value="Per-Exam">Per-Exam</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Fee Head</span>
                </button>
              </form>
            )}

            <div
              className={`${
                canEdit ? 'lg:col-span-8' : 'lg:col-span-12'
              } bg-white border border-slate-200 rounded-xl overflow-hidden`}
            >
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Fee Head Name</th>
                    <th className="py-3 px-3">Frequency</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {feeConfig.feeHeads.map((h) => (
                    <tr key={h.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{h.name}</td>
                      <td className="py-3 px-3 text-slate-600">{h.frequency}</td>
                      <td className="py-3 px-4 text-right">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => handleToggleHeadActive(h.id)}
                            className={`font-semibold hover:underline ${
                              h.active ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {h.active ? 'Active' : 'Inactive'}
                          </button>
                        ) : (
                          <span>{h.active ? 'Active' : 'Inactive'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {setupTab === 'waivers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {canEdit && (
              <form
                onSubmit={handleAddWaiver}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 self-start"
              >
                <div className="flex items-center gap-2">
                  <BadgePercent className="w-4 h-4 text-[#2563eb]" />
                  <h2 className="text-sm font-bold text-slate-900">Grant Scholarship / Waiver</h2>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Search Student
                  </label>
                  <input
                    type="text"
                    value={waiverSearch}
                    onChange={(e) => setWaiverSearch(e.target.value)}
                    placeholder="Filter by name, ID, or roll..."
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg mb-2"
                  />
                  <select
                    required
                    value={waiverStudentId}
                    onChange={(e) => setWaiverStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Select Student...</option>
                    {activeStudentsForWaiver.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.studentCode} · Roll {s.roll} · {s.name} ({s.department} - {s.className})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Fee Head
                    </label>
                    <select
                      value={waiverHeadId}
                      onChange={(e) => setWaiverHeadId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {feeConfig.feeHeads.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Discount Type
                    </label>
                    <select
                      value={waiverType}
                      onChange={(e) => setWaiverType(e.target.value as 'percent' | 'fixed')}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="percent">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (৳)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={waiverValue}
                      onChange={(e) => setWaiverValue(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Reason
                    </label>
                    <input
                      type="text"
                      value={waiverReason}
                      onChange={(e) => setWaiverReason(e.target.value)}
                      placeholder="Sibling / Merit / Lillah"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign Fee Waiver</span>
                </button>
              </form>
            )}

            <div
              className={`${
                canEdit ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-white border border-slate-200 rounded-xl overflow-hidden`}
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Active Student Waivers</h2>
                <span className="text-xs text-slate-500 font-mono-num">
                  {feeConfig.waivers.length} waivers
                </span>
              </div>

              {feeConfig.waivers.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No student waivers assigned yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-2.5 px-4">Student</th>
                        <th className="py-2.5 px-3">Fee Head</th>
                        <th className="py-2.5 px-3">Discount</th>
                        <th className="py-2.5 px-3">Reason</th>
                        {canEdit && <th className="py-2.5 px-4 text-right">Remove</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {feeConfig.waivers.map((w) => (
                        <tr key={w.id}>
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-slate-900">{w.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-mono-num">
                              {w.studentCode} · {w.department} · {w.className}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-800">{w.feeHeadName}</td>
                          <td className="py-2.5 px-3 font-mono-num font-bold text-emerald-700">
                            {w.discountType === 'percent'
                              ? `${w.discountValue}%`
                              : `৳${w.discountValue}`}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{w.reason}</td>
                          {canEdit && (
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteWaiver(w.id)}
                                className="p-1 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MODE 2: QUICK FEE COLLECTION & PRINTABLE MONEY RECEIPTS
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-5">
      <div className={printableReceipt ? 'print:hidden space-y-5' : 'space-y-5'}>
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

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-bold text-slate-900">Quick Fee Collection &amp; Receipts</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Collect tuition, session &amp; exam fees with automatic waivers and instant printable money receipts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setCollectTab('roster')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  collectTab === 'roster' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Student Fee Roster
              </button>
              <button
                type="button"
                onClick={() => setCollectTab('receipts')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  collectTab === 'receipts' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Receipts ({ledger?.receipts.length || 0})
              </button>
            </div>
            <button
              type="button"
              onClick={onGoSetup}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Fee Mapping
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Year</label>
            <select
              value={colYear}
              onChange={(e) => setColYear(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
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
              value={colDept}
              onChange={(e) => setColDept(e.target.value)}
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
              value={colClass}
              onChange={(e) => setColClass(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {colClassOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Shift</label>
            <select
              value={colShift}
              onChange={(e) => setColShift(e.target.value)}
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
              value={colSection}
              onChange={(e) => setColSection(e.target.value)}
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
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Billing Month
            </label>
            <input
              type="month"
              value={colMonth}
              onChange={(e) => setColMonth(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num bg-white"
            />
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] text-slate-500">Class Collected ({colMonth})</div>
            <div className="text-xl font-bold text-[#2563eb] mt-1 tabular-nums">
              ৳{(ledger?.monthTotals?.[colMonth] || 0).toLocaleString()}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] text-slate-500">Class Total ({colYear})</div>
            <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
              ৳{(ledger?.totalCollectedYear || 0).toLocaleString()}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] text-slate-500">Institute Collected (This Month)</div>
            <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
              ৳{institute.stats.feeCollectedMonth.toLocaleString()}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] text-slate-500">Institute Total Due</div>
            <div className="text-xl font-bold text-amber-700 mt-1 tabular-nums">
              ৳{institute.stats.feeDueTotal.toLocaleString()}
            </div>
          </div>
        </div>

        {collectTab === 'roster' ? (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-900">
                {colDept} · {colClass} · Section {colSection} ({matchingStudents.length} students)
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={colSearch}
                  onChange={(e) => setColSearch(e.target.value)}
                  placeholder="Search student name, roll, or ID..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {loadingLedger ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading fee ledger...</div>
            ) : matchingStudents.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Layers className="w-7 h-7 text-slate-400 mx-auto" />
                <div className="text-xs text-slate-600">
                  No active students in {colDept} · {colClass} · {colShift} · Section {colSection}.
                </div>
                <button
                  type="button"
                  onClick={onGoEnroll}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] rounded-lg"
                >
                  Enroll Students
                </button>
              </div>
            ) : classFeeMappings.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Wallet className="w-7 h-7 text-slate-400 mx-auto" />
                <div className="text-xs text-slate-600">
                  No fee structure mapped for <strong>{colYear} · {colDept} · {colClass}</strong> yet.
                </div>
                <button
                  type="button"
                  onClick={onGoSetup}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] rounded-lg"
                >
                  Configure Fee Mapping
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">Roll</th>
                      <th className="py-2.5 px-3">Student ID</th>
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3 text-right">Net Payable</th>
                      <th className="py-2.5 px-3 text-right">Paid</th>
                      <th className="py-2.5 px-3 text-right">Due</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {matchingStudents.map((stu) => {
                      const info = studentFeeSummary.get(stu.id);
                      const due = info?.due || 0;
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono-num font-bold text-slate-900">
                            {stu.roll}
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-600">
                            {stu.studentCode}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">{stu.name}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num">
                            ৳{(info?.expectedNet || 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-num text-emerald-700 font-semibold">
                            ৳{(info?.paid || 0).toLocaleString()}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono-num font-bold ${
                              due > 0 ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {due > 0 ? `৳${due.toLocaleString()}` : 'Paid'}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openPaymentModal(stu)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-md"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>Collect</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Receipts Register */
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Collected Fee Receipts ({colDept} · {colClass})
              </h2>
              <button
                type="button"
                onClick={exportReceiptsCsv}
                disabled={!ledger || ledger.receipts.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {!ledger || ledger.receipts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No fee receipts recorded for this class yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">Receipt No</th>
                      <th className="py-2.5 px-3">Date / Month</th>
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-3">Method</th>
                      <th className="py-2.5 px-3 text-right">Paid</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledger.receipts.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono-num font-bold text-slate-900">
                          {r.receiptNo}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-slate-600">
                          {r.date} · <span className="text-slate-800">{r.monthKey}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{r.studentName}</div>
                          <div className="text-[11px] text-slate-500 font-mono-num">
                            {r.studentCode} · Roll {r.roll} ({r.section})
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{r.paymentMethod}</td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-bold text-emerald-700">
                          ৳{r.totalPaid.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setPrintableReceipt(r)}
                              className="inline-flex items-center gap-1 text-[#2563eb] hover:underline font-semibold"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                            {canEdit &&
                              (confirmVoidReceiptId === r.id ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleVoidReceipt(r.id)}
                                    className="text-rose-700 font-semibold hover:underline"
                                  >
                                    Confirm Void
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmVoidReceiptId(null)}
                                    className="text-slate-500"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmVoidReceiptId(r.id)}
                                  className="text-slate-400 hover:text-rose-600"
                                  title="Void receipt"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Collect Payment Modal */}
      {payingStudent && (
        <div className="print:hidden fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleConfirmPayment}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full shadow-lg overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Collect Student Fees</h3>
                <p className="text-xs text-slate-500">
                  {payingStudent.name} · ID: <span className="font-mono-num">{payingStudent.studentCode}</span> ·
                  Roll <span className="font-mono-num">{payingStudent.roll}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingStudent(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2 px-3">Fee Head</th>
                      <th className="py-2 px-2 text-right">Net</th>
                      <th className="py-2 px-2 text-right">Due</th>
                      <th className="py-2 px-3 text-right">Pay Now (৳)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(studentFeeSummary.get(payingStudent.id)?.breakdown || []).map((b) => (
                      <tr key={b.feeHeadId}>
                        <td className="py-2 px-3">
                          <div className="font-medium text-slate-900">{b.feeHeadName}</div>
                          {b.waiver > 0 && (
                            <div className="text-[10px] text-emerald-700 font-mono-num">
                              Waiver: -৳{b.waiver}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num">৳{b.net}</td>
                        <td className="py-2 px-2 text-right font-mono-num text-rose-700">
                          ৳{b.remaining}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            value={payDrafts[b.feeHeadId] ?? ''}
                            onChange={(e) =>
                              setPayDrafts((prev) => ({ ...prev, [b.feeHeadId]: e.target.value }))
                            }
                            className="w-24 px-2 py-1 text-right font-mono-num border border-slate-300 rounded-md"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as FeePaymentMethod)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                    <option value="Mobile Banking">Mobile Banking</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Transaction ref / note"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <div className="font-bold text-slate-900">
                  Total Paying:{' '}
                  <span className="font-mono-num text-sm text-[#2563eb]">
                    ৳
                    {Object.values(payDrafts)
                      .reduce((sum, v) => sum + Math.max(0, Math.round(Number(v) || 0)), 0)
                      .toLocaleString()}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPayingStudent(null)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Confirm & Receipt'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Printable Money Receipt Modal */}
      {printableReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 print:static print:bg-white flex items-center justify-center p-4 print:p-0">
          <div className="bg-white border border-slate-200 print:border-slate-300 rounded-2xl print:rounded-none max-w-lg w-full shadow-lg print:shadow-none overflow-hidden">
            <div className="print:hidden px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900">Student Fee Money Receipt</div>
              <button
                type="button"
                onClick={() => setPrintableReceipt(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="text-center border-b border-slate-200 pb-3">
                <div className="text-base font-bold text-slate-900">{institute.name}</div>
                <div className="text-slate-500 mt-0.5">{institute.address}</div>
                <div className="font-bold text-[#2563eb] mt-1.5 uppercase tracking-wide">
                  Fee Payment Receipt · {printableReceipt.receiptNo}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  Student: <strong className="text-slate-900">{printableReceipt.studentName}</strong>
                </div>
                <div>
                  ID / Roll:{' '}
                  <strong className="font-mono-num text-slate-900">
                    {printableReceipt.studentCode} / {printableReceipt.roll}
                  </strong>
                </div>
                <div>
                  Class:{' '}
                  <strong className="text-slate-900">
                    {printableReceipt.department} · {printableReceipt.className} ({printableReceipt.section})
                  </strong>
                </div>
                <div>
                  Billing Month:{' '}
                  <strong className="font-mono-num text-slate-900">{printableReceipt.monthKey}</strong>
                </div>
              </div>

              <table className="w-full border border-slate-200 text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2 px-3 text-left">Fee Particulars</th>
                    <th className="py-2 px-3 text-right">Waiver</th>
                    <th className="py-2 px-3 text-right">Paid (৳)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {printableReceipt.items.map((it) => (
                    <tr key={it.feeHeadId}>
                      <td className="py-2 px-3 font-medium text-slate-900">{it.feeHeadName}</td>
                      <td className="py-2 px-3 text-right font-mono-num text-emerald-700">
                        {it.waiverAmount > 0 ? `-৳${it.waiverAmount.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num font-semibold">
                        ৳{it.paidAmount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50">
                    <td colSpan={2} className="py-2.5 px-3 font-bold text-slate-900">
                      Total Paid ({printableReceipt.paymentMethod})
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold text-sm text-[#2563eb]">
                      ৳{printableReceipt.totalPaid.toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="flex items-center justify-between pt-6 text-[11px] text-slate-500">
                <span>Date: {printableReceipt.date}</span>
                <span className="border-t border-slate-300 pt-1 px-4">Accounts Officer</span>
              </div>

              <div className="print:hidden flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setPrintableReceipt(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
