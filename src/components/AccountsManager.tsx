import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  Landmark,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  getAccountLedger,
  getCurrentMonthKey,
  loadAllFeeLedgers,
  loadMonthlyAccountLedgersForYear,
  saveAccountLedgerVouchers,
  saveAccountsSetup,
} from '../services/financeService';
import { getPayrollSheet } from '../services/hrService';
import type {
  AcademicMasterPayload,
  AccountHeadItem,
  AccountHeadType,
  AccountLedgerDoc,
  AccountPaymentMode,
  AccountsSetupPayload,
  AccountVoucherRecord,
  Institute,
  VoucherType,
} from '../types/portal';

interface AccountsManagerProps {
  mode: 'acc-voucher' | 'acc-reports';
  institute: Institute;
  currentUid: string;
  canEdit: boolean;
  masterConfig: AcademicMasterPayload;
  accountsSetup: AccountsSetupPayload;
  onAccountsSetupUpdated: (nextSetup: AccountsSetupPayload) => void;
  onGoReports: () => void;
  onGoVouchers: () => void;
  initialVoucherType?: VoucherType;
}

function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export const AccountsManager: React.FC<AccountsManagerProps> = ({
  mode,
  institute,
  currentUid,
  canEdit,
  masterConfig,
  accountsSetup,
  onAccountsSetupUpdated,
  onGoReports,
  onGoVouchers,
  initialVoucherType,
}) => {
  const [subTab, setSubTab] = useState<'vouchers' | 'coa'>('vouchers');
  const [monthKey, setMonthKey] = useState<string>(getCurrentMonthKey);
  const [ledger, setLedger] = useState<AccountLedgerDoc | null>(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Voucher Form State
  const [voucherType, setVoucherType] = useState<VoucherType>(initialVoucherType || 'Income');
  useEffect(() => {
    if (initialVoucherType) {
      setVoucherType(initialVoucherType);
      setSubTab('vouchers');
    }
  }, [initialVoucherType]);
  const [voucherDate, setVoucherDate] = useState(getTodayStr);
  const [accountHeadId, setAccountHeadId] = useState(accountsSetup.heads[0]?.id || '');
  const [paymentMode, setPaymentMode] = useState<AccountPaymentMode>('Cash');
  const [toMode, setToMode] = useState<AccountPaymentMode>('Bank');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [reference, setReference] = useState('');
  const [printableVoucher, setPrintableVoucher] = useState<AccountVoucherRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Chart of Accounts State
  const [openingCash, setOpeningCash] = useState(String(accountsSetup.openingCashBalance || 0));
  const [openingBank, setOpeningBank] = useState(String(accountsSetup.openingBankBalance || 0));
  const [newHeadCode, setNewHeadCode] = useState('');
  const [newHeadName, setNewHeadName] = useState('');
  const [newHeadType, setNewHeadType] = useState<AccountHeadType>('Expense');

  // Annual Reports State
  const defaultYear = masterConfig.activeYear || masterConfig.academicYears[0] || '2026';
  const [reportYear, setReportYear] = useState(defaultYear);
  const [yearLedgers, setYearLedgers] = useState<AccountLedgerDoc[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  const [saving, setSaving] = useState(false);
  const [syncingOps, setSyncingOps] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filteredHeads = useMemo(() => {
    if (voucherType === 'Fund Transfer') return [];
    return accountsSetup.heads.filter((h) => h.active && h.type === voucherType);
  }, [accountsSetup.heads, voucherType]);

  useEffect(() => {
    if (filteredHeads.length > 0 && !filteredHeads.some((h) => h.id === accountHeadId)) {
      setAccountHeadId(filteredHeads[0].id);
    }
  }, [filteredHeads, accountHeadId]);

  useEffect(() => {
    if (mode !== 'acc-voucher') return;
    let cancelled = false;
    setLoadingLedger(true);
    setFeedback(null);
    getAccountLedger(institute.id, monthKey)
      .then((docData) => {
        if (!cancelled) setLedger(docData);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load account ledger.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingLedger(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, institute.id, monthKey]);

  useEffect(() => {
    if (mode !== 'acc-reports') return;
    let cancelled = false;
    setLoadingReports(true);
    loadMonthlyAccountLedgersForYear(institute.id, reportYear)
      .then((docs) => {
        if (!cancelled) setYearLedgers(docs);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load annual financial statements.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReports(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, institute.id, reportYear]);

  const handleAddVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !ledger) return;
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) {
      setFeedback({ type: 'error', text: 'Enter an amount greater than ৳0.' });
      return;
    }
    if (voucherType === 'Fund Transfer' && paymentMode === toMode) {
      setFeedback({ type: 'error', text: 'Source and destination accounts must differ.' });
      return;
    }

    const head = filteredHeads.find((h) => h.id === accountHeadId);
    const vNo = `VCH-${monthKey.replace('-', '')}-${String(ledger.vouchers.length + 1).padStart(
      3,
      '0'
    )}`;
    const newVoucher: AccountVoucherRecord = {
      id: `vch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      voucherNo: vNo,
      date: voucherDate,
      voucherType,
      accountHeadId: voucherType === 'Fund Transfer' ? 'transfer' : head?.id || 'general',
      accountHeadName:
        voucherType === 'Fund Transfer'
          ? `Transfer (${paymentMode} → ${toMode})`
          : head?.name || 'General Account',
      paymentMode,
      toMode: voucherType === 'Fund Transfer' ? toMode : '',
      amount: amt,
      description: description.trim() || `${voucherType} entry`,
      reference: reference.trim(),
      createdByUid: currentUid,
    };

    setSaving(true);
    setFeedback(null);
    try {
      const saved = await saveAccountLedgerVouchers(institute.id, currentUid, monthKey, [
        newVoucher,
        ...ledger.vouchers,
      ]);
      setLedger(saved);
      setAmount('');
      setDescription('');
      setReference('');
      setFeedback({ type: 'success', text: `Posted voucher ${vNo} (৳${amt.toLocaleString()}).` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save voucher.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVoucher = async (voucherId: string) => {
    if (!canEdit || !ledger) return;
    setSaving(true);
    setFeedback(null);
    try {
      const next = ledger.vouchers.filter((v) => v.id !== voucherId);
      const saved = await saveAccountLedgerVouchers(institute.id, currentUid, monthKey, next);
      setLedger(saved);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Voucher removed from monthly ledger.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete voucher.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSyncOperationalTotals = async () => {
    if (!canEdit || !ledger) return;
    setSyncingOps(true);
    setFeedback(null);
    try {
      const [feeLedgers, payrollSheet] = await Promise.all([
        loadAllFeeLedgers(institute.id),
        getPayrollSheet(institute.id, monthKey),
      ]);

      let feeSum = 0;
      for (const fl of feeLedgers) {
        feeSum += Number(fl.monthTotals?.[monthKey] || 0);
      }
      const salarySum = Number(payrollSheet?.totalPaid || 0);

      let nextVouchers = ledger.vouchers.filter(
        (v) => v.reference !== 'AUTO-FEES' && v.reference !== 'AUTO-PAYROLL'
      );

      if (feeSum > 0) {
        nextVouchers = [
          {
            id: `vch_sync_fee_${monthKey}`,
            voucherNo: `FEE-${monthKey.replace('-', '')}`,
            date: `${monthKey}-28`,
            voucherType: 'Income',
            accountHeadId: 'ach-fee',
            accountHeadName: 'Student Tuition & Fee Collection',
            paymentMode: 'Cash',
            toMode: '',
            amount: Math.round(feeSum),
            description: `Synced monthly fee collections (${monthKey})`,
            reference: 'AUTO-FEES',
            createdByUid: currentUid,
          },
          ...nextVouchers,
        ];
      }

      if (salarySum > 0) {
        nextVouchers = [
          {
            id: `vch_sync_pay_${monthKey}`,
            voucherNo: `PAY-${monthKey.replace('-', '')}`,
            date: `${monthKey}-28`,
            voucherType: 'Expense',
            accountHeadId: 'ach-sal',
            accountHeadName: 'Staff Salary & Allowances',
            paymentMode: 'Bank',
            toMode: '',
            amount: Math.round(salarySum),
            description: `Synced paid staff payroll (${monthKey})`,
            reference: 'AUTO-PAYROLL',
            createdByUid: currentUid,
          },
          ...nextVouchers,
        ];
      }

      const saved = await saveAccountLedgerVouchers(institute.id, currentUid, monthKey, nextVouchers);
      setLedger(saved);
      setFeedback({
        type: 'success',
        text: `Synced ${monthKey}: Fee Income ৳${Math.round(feeSum).toLocaleString()} · Staff Payroll Expense ৳${Math.round(salarySum).toLocaleString()}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to sync operational totals.',
      });
    } finally {
      setSyncingOps(false);
    }
  };

  const handleSaveOpeningAndHeads = async (nextHeads: AccountHeadItem[], msg: string) => {
    if (!canEdit) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload: AccountsSetupPayload = {
        heads: nextHeads,
        openingCashBalance: Math.max(0, Math.round(Number(openingCash) || 0)),
        openingBankBalance: Math.max(0, Math.round(Number(openingBank) || 0)),
      };
      const saved = await saveAccountsSetup(institute.id, currentUid, payload);
      onAccountsSetupUpdated(saved);
      setFeedback({ type: 'success', text: msg });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save chart of accounts.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddAccountHead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHeadName.trim() || !newHeadCode.trim()) return;
    const item: AccountHeadItem = {
      id: `ach-${Date.now().toString(36)}`,
      code: newHeadCode.trim(),
      name: newHeadName.trim(),
      type: newHeadType,
      active: true,
    };
    setNewHeadCode('');
    setNewHeadName('');
    await handleSaveOpeningAndHeads(
      [...accountsSetup.heads, item],
      `Added account head ${item.code} · ${item.name}.`
    );
  };

  // Financial Statement Computations (mode === 'acc-reports')
  const annualStats = useMemo(() => {
    const openingTotal =
      Number(accountsSetup.openingCashBalance || 0) + Number(accountsSetup.openingBankBalance || 0);
    let ytdIncome = 0;
    let ytdExpense = 0;
    let cashNet = Number(accountsSetup.openingCashBalance || 0);
    let bankNet = Number(accountsSetup.openingBankBalance || 0);
    let mobileNet = 0;

    const headTotals = new Map<string, { name: string; type: 'Income' | 'Expense'; total: number }>();
    let runningBalance = openingTotal;

    const monthlyRows = yearLedgers.map((l) => {
      ytdIncome += l.totalIncome;
      ytdExpense += l.totalExpense;
      runningBalance += l.netBalance;

      for (const v of l.vouchers || []) {
        if (v.voucherType === 'Income') {
          if (v.paymentMode === 'Cash') cashNet += v.amount;
          else if (v.paymentMode === 'Bank') bankNet += v.amount;
          else mobileNet += v.amount;
          const prev = headTotals.get(v.accountHeadId) || {
            name: v.accountHeadName,
            type: 'Income',
            total: 0,
          };
          prev.total += v.amount;
          headTotals.set(v.accountHeadId, prev);
        } else if (v.voucherType === 'Expense') {
          if (v.paymentMode === 'Cash') cashNet -= v.amount;
          else if (v.paymentMode === 'Bank') bankNet -= v.amount;
          else mobileNet -= v.amount;
          const prev = headTotals.get(v.accountHeadId) || {
            name: v.accountHeadName,
            type: 'Expense',
            total: 0,
          };
          prev.total += v.amount;
          headTotals.set(v.accountHeadId, prev);
        } else if (v.voucherType === 'Fund Transfer') {
          if (v.paymentMode === 'Cash') cashNet -= v.amount;
          else if (v.paymentMode === 'Bank') bankNet -= v.amount;
          else mobileNet -= v.amount;

          if (v.toMode === 'Cash') cashNet += v.amount;
          else if (v.toMode === 'Bank') bankNet += v.amount;
          else mobileNet += v.amount;
        }
      }

      return {
        monthLabel: l.monthLabel,
        income: l.totalIncome,
        expense: l.totalExpense,
        net: l.netBalance,
        closing: runningBalance,
      };
    });

    return {
      openingTotal,
      ytdIncome,
      ytdExpense,
      netSurplus: ytdIncome - ytdExpense,
      closingTotal: openingTotal + (ytdIncome - ytdExpense),
      cashNet,
      bankNet,
      mobileNet,
      monthlyRows,
      headBreakdown: Array.from(headTotals.values()),
    };
  }, [yearLedgers, accountsSetup]);

  const exportCashFlowCsv = () => {
    const headers = ['Month', 'Total Income (BDT)', 'Total Expense (BDT)', 'Net Cash Flow', 'Closing Balance'];
    const rows = annualStats.monthlyRows.map((r) =>
      [r.monthLabel, String(r.income), String(r.expense), String(r.net), String(r.closing)].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${institute.code}_cash_flow_${reportYear}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // -------------------------------------------------------------------------
  // MODE 1: VOUCHERS & FUND TRANSFERS
  // -------------------------------------------------------------------------
  if (mode === 'acc-voucher') {
    return (
      <div className="space-y-5">
        <div className={printableVoucher ? 'print:hidden space-y-5' : 'space-y-5'}>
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
              <h1 className="text-base font-bold text-slate-900">Vouchers &amp; Fund Transfer</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Record income, expense, and cash/bank transfers, or sync fee &amp; payroll totals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setSubTab('vouchers')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    subTab === 'vouchers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Monthly Vouchers
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('coa')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    subTab === 'coa' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Chart of Accounts
                </button>
              </div>
              <button
                type="button"
                onClick={onGoReports}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1e3a8a] hover:bg-[#172e6e] rounded-lg"
              >
                Balance Sheet
              </button>
            </div>
          </div>

          {subTab === 'vouchers' ? (
            <>
              {/* Month & Summary Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Accounting Month
                  </label>
                  <input
                    type="month"
                    value={monthKey}
                    onChange={(e) => setMonthKey(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg font-mono-num bg-white"
                  />
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[11px] text-slate-500 flex items-center justify-between">
                    <span>Month Income</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                    ৳{(ledger?.totalIncome || 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[11px] text-slate-500 flex items-center justify-between">
                    <span>Month Expense</span>
                    <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                  </div>
                  <div className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
                    ৳{(ledger?.totalExpense || 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-[11px] text-slate-500">Month Net Cash Flow</div>
                  <div
                    className={`text-xl font-bold mt-1 tabular-nums ${
                      (ledger?.netBalance || 0) >= 0 ? 'text-[#2563eb]' : 'text-rose-700'
                    }`}
                  >
                    ৳{(ledger?.netBalance || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {canEdit && (
                  <form
                    onSubmit={handleAddVoucher}
                    className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 self-start"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900">New Voucher Entry</h2>
                      <button
                        type="button"
                        disabled={syncingOps || loadingLedger}
                        onClick={handleSyncOperationalTotals}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563eb] hover:underline disabled:opacity-50"
                        title="Sync this month's collected student fees and paid payroll into ledger"
                      >
                        <RefreshCw className={`w-3 h-3 ${syncingOps ? 'animate-spin' : ''}`} />
                        <span>Sync Fees &amp; Payroll</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                      {(['Income', 'Expense', 'Fund Transfer'] as VoucherType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setVoucherType(t)}
                          className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors ${
                            voucherType === t
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t === 'Fund Transfer' ? 'Transfer' : t}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Date
                        </label>
                        <input
                          type="date"
                          value={voucherDate}
                          onChange={(e) => setVoucherDate(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Amount (৳) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
                        />
                      </div>
                    </div>

                    {voucherType !== 'Fund Transfer' ? (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Account Head
                        </label>
                        <select
                          value={accountHeadId}
                          onChange={(e) => setAccountHeadId(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          {filteredHeads.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.code} · {h.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {voucherType === 'Fund Transfer' ? 'From Account' : 'Payment Mode'}
                        </label>
                        <select
                          value={paymentMode}
                          onChange={(e) => setPaymentMode(e.target.value as AccountPaymentMode)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Cash">Cash</option>
                          <option value="Bank">Bank</option>
                          <option value="Mobile Banking">Mobile Banking</option>
                        </select>
                      </div>
                      {voucherType === 'Fund Transfer' ? (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            To Account
                          </label>
                          <select
                            value={toMode}
                            onChange={(e) => setToMode(e.target.value as AccountPaymentMode)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="Cash">Cash</option>
                            <option value="Bank">Bank</option>
                            <option value="Mobile Banking">Mobile Banking</option>
                          </select>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Reference No
                          </label>
                          <input
                            type="text"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            placeholder="Cheque / Memo #"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Description / Particulars
                      </label>
                      <input
                        type="text"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Details of transaction"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving || loadingLedger}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{saving ? 'Posting...' : `Post ${voucherType} Voucher`}</span>
                    </button>
                  </form>
                )}

                <div
                  className={`${
                    canEdit ? 'lg:col-span-8' : 'lg:col-span-12'
                  } bg-white border border-slate-200 rounded-xl overflow-hidden`}
                >
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Voucher Register ({monthKey})
                    </h2>
                    <span className="text-xs text-slate-500 font-mono-num">
                      {ledger?.vouchers.length || 0} entries
                    </span>
                  </div>

                  {loadingLedger ? (
                    <div className="p-8 text-center text-xs text-slate-500">Loading vouchers...</div>
                  ) : !ledger || ledger.vouchers.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <BookOpen className="w-7 h-7 text-slate-400 mx-auto" />
                      <div className="text-xs text-slate-600">
                        No vouchers recorded for {monthKey} yet.
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={handleSyncOperationalTotals}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] rounded-lg"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Sync Fee &amp; Payroll Totals</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                            <th className="py-2.5 px-4">Voucher #</th>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3">Type / Mode</th>
                            <th className="py-2.5 px-3">Particulars</th>
                            <th className="py-2.5 px-3 text-right">Amount</th>
                            <th className="py-2.5 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {ledger.vouchers.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-4 font-mono-num font-semibold text-slate-900">
                                {v.voucherNo}
                              </td>
                              <td className="py-2.5 px-3 font-mono-num text-slate-600">{v.date}</td>
                              <td className="py-2.5 px-3">
                                <div
                                  className={`font-semibold ${
                                    v.voucherType === 'Income'
                                      ? 'text-emerald-700'
                                      : v.voucherType === 'Expense'
                                      ? 'text-rose-700'
                                      : 'text-[#1e3a8a]'
                                  }`}
                                >
                                  {v.voucherType}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {v.voucherType === 'Fund Transfer'
                                    ? `${v.paymentMode} → ${v.toMode}`
                                    : v.paymentMode}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-medium text-slate-900">{v.accountHeadName}</div>
                                <div className="text-[11px] text-slate-500">{v.description}</div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono-num font-bold text-slate-900">
                                ৳{v.amount.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                <span className="inline-flex items-center gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setPrintableVoucher(v)}
                                    className="inline-flex items-center gap-1 text-[#2563eb] hover:underline font-semibold"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Voucher</span>
                                  </button>
                                  {canEdit &&
                                    (confirmDeleteId === v.id ? (
                                      <span className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteVoucher(v.id)}
                                          className="text-rose-700 font-semibold hover:underline"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="text-slate-500"
                                        >
                                          Cancel
                                        </button>
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(v.id)}
                                        className="text-slate-400 hover:text-rose-600"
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
              </div>
            </>
          ) : (
            /* Chart of Accounts & Opening Balances */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {canEdit && (
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <h2 className="text-sm font-bold text-slate-900">Opening Balances</h2>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Cash in Hand (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={openingCash}
                          onChange={(e) => setOpeningCash(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Bank Balance (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={openingBank}
                          onChange={(e) => setOpeningBank(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleSaveOpeningAndHeads(
                          accountsSetup.heads,
                          'Updated opening Cash & Bank balances.'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Opening Balances</span>
                    </button>
                  </div>

                  <form
                    onSubmit={handleAddAccountHead}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <h2 className="text-sm font-bold text-slate-900">Add Account Head</h2>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={newHeadCode}
                          onChange={(e) => setNewHeadCode(e.target.value)}
                          placeholder="404 / 505"
                          className="w-full px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Type
                        </label>
                        <select
                          value={newHeadType}
                          onChange={(e) => setNewHeadType(e.target.value as AccountHeadType)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Income">Income</option>
                          <option value="Expense">Expense</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Account Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newHeadName}
                        onChange={(e) => setNewHeadName(e.target.value)}
                        placeholder="e.g. Library & Laboratory Expense"
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1e3a8a] hover:bg-[#172e6e] rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Account Head</span>
                    </button>
                  </form>
                </div>
              )}

              <div
                className={`${
                  canEdit ? 'lg:col-span-7' : 'lg:col-span-12'
                } bg-white border border-slate-200 rounded-xl overflow-hidden self-start`}
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-3">Account Name</th>
                      <th className="py-3 px-4 text-right">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {accountsSetup.heads.map((h) => (
                      <tr key={h.id}>
                        <td className="py-2.5 px-4 font-mono-num font-bold text-slate-700">
                          {h.code}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{h.name}</td>
                        <td
                          className={`py-2.5 px-4 text-right font-semibold ${
                            h.type === 'Income' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {h.type}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Printable Voucher Modal */}
        {printableVoucher && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 print:static print:bg-white flex items-center justify-center p-4 print:p-0">
            <div className="bg-white border border-slate-200 print:border-slate-300 rounded-2xl print:rounded-none max-w-lg w-full shadow-lg print:shadow-none overflow-hidden">
              <div className="print:hidden px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900">Accounting Voucher</div>
                <button
                  type="button"
                  onClick={() => setPrintableVoucher(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs">
                <div className="text-center border-b border-slate-200 pb-3">
                  <div className="text-base font-bold text-slate-900">{institute.name}</div>
                  <div className="text-slate-500 mt-0.5">{institute.address}</div>
                  <div className="font-bold text-[#2563eb] mt-1.5 uppercase">
                    {printableVoucher.voucherType} Voucher · {printableVoucher.voucherNo}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <div>
                    Date: <strong className="font-mono-num">{printableVoucher.date}</strong>
                  </div>
                  <div>
                    Mode: <strong>{printableVoucher.paymentMode}</strong>
                    {printableVoucher.toMode ? ` → ${printableVoucher.toMode}` : ''}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 space-y-2 bg-slate-50">
                  <div className="font-semibold text-slate-900">
                    {printableVoucher.accountHeadName}
                  </div>
                  <div className="text-slate-600">{printableVoucher.description}</div>
                  {printableVoucher.reference && (
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      Ref: {printableVoucher.reference}
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-900">Amount</span>
                    <span className="font-mono-num text-base font-bold text-[#2563eb]">
                      ৳{printableVoucher.amount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 pt-10 text-center text-[11px] text-slate-600">
                  <div className="border-t border-slate-300 pt-2">Prepared By</div>
                  <div className="border-t border-slate-300 pt-2">Principal / Approved By</div>
                </div>

                <div className="print:hidden flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPrintableVoucher(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Voucher</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MODE 2: BALANCE SHEET & CASH FLOW REPORTS
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-5">
      {feedback && (
        <div className="print:hidden px-4 py-3 rounded-xl border bg-rose-50 border-rose-200 text-rose-800 text-xs">
          {feedback.text}
        </div>
      )}

      <div className="print:hidden bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-bold text-slate-900">Balance Sheet &amp; Annual Cash Flow</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Consolidated cash &amp; bank liquidity, income-expenditure summary, and monthly cash flow statement.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={reportYear}
            onChange={(e) => setReportYear(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono-num"
          >
            {masterConfig.academicYears.map((y) => (
              <option key={y} value={y}>
                Fiscal Year {y}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportCashFlowCsv}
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
            <span>Print Report</span>
          </button>
          <button
            type="button"
            onClick={onGoVouchers}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg"
          >
            Vouchers
          </button>
        </div>
      </div>

      {/* Print Letterhead */}
      <div className="hidden print:block text-center pb-4 border-b border-slate-300 mb-4">
        <div className="text-lg font-bold text-slate-900">{institute.name}</div>
        <div className="text-xs text-slate-600">{institute.address}</div>
        <div className="text-sm font-bold text-slate-900 mt-2">
          Balance Sheet &amp; Cash Flow Statement — Fiscal Year {reportYear}
        </div>
      </div>

      {loadingReports ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
          Loading annual financial statements...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Opening Funds</div>
              <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                ৳{annualStats.openingTotal.toLocaleString()}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Income ({reportYear})</div>
              <div className="text-lg font-bold text-emerald-700 mt-1 tabular-nums">
                ৳{annualStats.ytdIncome.toLocaleString()}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Expense ({reportYear})</div>
              <div className="text-lg font-bold text-rose-700 mt-1 tabular-nums">
                ৳{annualStats.ytdExpense.toLocaleString()}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Net Surplus / Deficit</div>
              <div
                className={`text-lg font-bold mt-1 tabular-nums ${
                  annualStats.netSurplus >= 0 ? 'text-[#2563eb]' : 'text-rose-700'
                }`}
              >
                ৳{annualStats.netSurplus.toLocaleString()}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Closing Balance</div>
              <div className="text-lg font-bold text-[#1e3a8a] mt-1 tabular-nums">
                ৳{annualStats.closingTotal.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Balance Position Summary */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4 self-start">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#2563eb]" />
                <h2 className="text-sm font-bold text-slate-900">Balance Position (Cash &amp; Bank)</h2>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Cash in Hand (Net)</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    ৳{annualStats.cashNet.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Bank Accounts (Net)</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    ৳{annualStats.bankNet.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-600">Mobile Banking (bKash / Nagad)</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    ৳{annualStats.mobileNet.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2.5 bg-slate-50 px-3 rounded-lg">
                  <span className="font-bold text-slate-900">Total Liquid Assets</span>
                  <span className="font-mono-num font-bold text-[#2563eb]">
                    ৳{annualStats.closingTotal.toLocaleString()}
                  </span>
                </div>
              </div>

              {annualStats.headBreakdown.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-bold text-slate-800">Account Head Summary</div>
                  {annualStats.headBreakdown.map((hb) => (
                    <div
                      key={`${hb.type}-${hb.name}`}
                      className="flex justify-between text-xs py-1 border-b border-slate-100 last:border-b-0"
                    >
                      <span className="text-slate-700 truncate pr-2">{hb.name}</span>
                      <span
                        className={`font-mono-num font-semibold shrink-0 ${
                          hb.type === 'Income' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {hb.type === 'Income' ? '+' : '-'}৳{hb.total.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 12-Month Cash Flow Statement */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-[#1e3a8a]" />
                <h2 className="text-sm font-bold text-slate-900">
                  Monthly Cash Flow ({reportYear})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">Month</th>
                      <th className="py-2.5 px-3 text-right">Income</th>
                      <th className="py-2.5 px-3 text-right">Expense</th>
                      <th className="py-2.5 px-3 text-right">Net Flow</th>
                      <th className="py-2.5 px-4 text-right">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {annualStats.monthlyRows.map((row) => (
                      <tr key={row.monthLabel} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono-num font-semibold text-slate-800">
                          {row.monthLabel}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-emerald-700">
                          ৳{row.income.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-rose-700">
                          ৳{row.expense.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono-num font-semibold ${
                            row.net >= 0 ? 'text-slate-900' : 'text-rose-700'
                          }`}
                        >
                          ৳{row.net.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-num font-bold text-[#1e3a8a]">
                          ৳{row.closing.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
