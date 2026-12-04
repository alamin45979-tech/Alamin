import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, KeyRound, Save, ShieldCheck, Users } from 'lucide-react';
import { createStaffPortalClaim, updateInstituteMember } from '../services/portalService';
import { saveRolePermissions } from '../services/hrService';
import type {
  Institute,
  InstituteMember,
  MemberRole,
  PermissionLevel,
  PermissionModuleKey,
  RolePermissionsPayload,
} from '../types/portal';

interface PortalUsersAndRolesProps {
  initialTab?: 'users' | 'matrix';
  institute: Institute;
  currentUid: string;
  canManageUsers: boolean;
  members: InstituteMember[];
  loadingMembers: boolean;
  rolePermissions: RolePermissionsPayload;
  onMembersReload: () => Promise<void>;
  onPermissionsUpdated: (next: RolePermissionsPayload) => void;
}

const PERMISSION_MODULES: { key: PermissionModuleKey; label: string; desc: string }[] = [
  { key: 'students', label: 'Student Management', desc: 'Enrollment, directory, edit & promotion' },
  { key: 'attendance', label: 'Attendance & Leave', desc: 'Student attendance sheets, reports & leaves' },
  { key: 'hr', label: 'Human Resource', desc: 'Staff directory, teacher mapping & staff attendance' },
  { key: 'payroll', label: 'Salary & Payroll', desc: 'Monthly salary sheets, bonuses & payslips' },
  { key: 'exams', label: 'Exam & Result', desc: 'Exam schedules, mark entry & results' },
  { key: 'fees', label: 'Fees Management', desc: 'Fee mapping, waivers & collection' },
  { key: 'accounts', label: 'General Accounts', desc: 'Vouchers & cash flow ledgers' },
  { key: 'settings', label: 'Master Settings', desc: 'Class mapping, subjects & calendar' },
];

const CONFIGURABLE_ROLES: { key: 'teacher' | 'accountant' | 'staff'; label: string }[] = [
  { key: 'teacher', label: 'Teacher' },
  { key: 'accountant', label: 'Accountant' },
  { key: 'staff', label: 'Office Staff' },
];

export const PortalUsersAndRoles: React.FC<PortalUsersAndRolesProps> = ({
  initialTab,
  institute,
  currentUid,
  canManageUsers,
  members,
  loadingMembers,
  rolePermissions,
  onMembersReload,
  onPermissionsUpdated,
}) => {
  const [subTab, setSubTab] = useState<'users' | 'matrix'>(initialTab || 'users');
  const [draftMatrix, setDraftMatrix] = useState<RolePermissionsPayload>(rolePermissions);

  useEffect(() => {
    if (initialTab) setSubTab(initialTab);
  }, [initialTab]);

  // Issue Staff Credential form
  const [credUsername, setCredUsername] = useState(`${institute.code}_staff`);
  const [credPassword, setCredPassword] = useState('');
  const [credRole, setCredRole] = useState<'teacher' | 'accountant' | 'staff'>('teacher');
  const [issuedCred, setIssuedCred] = useState<{
    username: string;
    password: string;
    role: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const generatePass = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'ST-';
    for (let i = 0; i < 6; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setCredPassword(out);
  };

  const handleUpdateMember = async (
    uid: string,
    patch: Partial<{ role: MemberRole; active: boolean }>
  ) => {
    if (!canManageUsers) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateInstituteMember(institute.id, uid, patch);
      await onMembersReload();
      setFeedback({ type: 'success', text: 'Member access updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update member role.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleIssueCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await createStaffPortalClaim(
        institute,
        currentUid,
        credUsername,
        credPassword,
        credRole
      );
      setIssuedCred({
        username: res.username,
        password: credPassword,
        role: credRole,
      });
      setCredPassword('');
      setFeedback({
        type: 'success',
        text: `Issued ${credRole} portal credential (${res.username}). Share it with your team member.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to issue credential.',
      });
    } finally {
      setSaving(false);
    }
  };

  const setLevel = (
    role: 'teacher' | 'accountant' | 'staff',
    moduleKey: PermissionModuleKey,
    level: PermissionLevel
  ) => {
    setDraftMatrix((prev) => ({
      matrix: {
        ...prev.matrix,
        [role]: {
          ...prev.matrix[role],
          [moduleKey]: level,
        },
      },
    }));
  };

  const handleSaveMatrix = async () => {
    if (!canManageUsers) return;
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await saveRolePermissions(institute.id, currentUid, draftMatrix);
      onPermissionsUpdated(saved);
      setFeedback({
        type: 'success',
        text: 'Role permission matrix saved and enforced immediately.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save permission matrix.',
      });
    } finally {
      setSaving(false);
    }
  };

  const copyIssued = async () => {
    if (!issuedCred) return;
    const text = `Portal Login for ${institute.name}\nRole: ${issuedCred.role}\nUsername: ${issuedCred.username}\nPassword: ${issuedCred.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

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
          <h1 className="text-base font-bold text-slate-900">Portal Users &amp; Role Permissions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Issue staff login credentials, assign portal roles, and configure module-level view/edit access.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 self-start">
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              subTab === 'users'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Portal Users ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('matrix')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              subTab === 'matrix'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Role Permission Matrix
          </button>
        </div>
      </div>

      {subTab === 'users' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {canManageUsers && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <KeyRound className="w-4 h-4 text-[#2563eb]" />
                <span>Create Staff Login Access</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Generate a username and password for a Teacher, Accountant, or Office Staff member.
                They can sign in with Google and link their account using these credentials.
              </p>

              <form onSubmit={handleIssueCredential} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assign Role</label>
                  <select
                    value={credRole}
                    onChange={(e) => {
                      const r = e.target.value as 'teacher' | 'accountant' | 'staff';
                      setCredRole(r);
                      setCredUsername(`${institute.code}_${r}`);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="teacher">Teacher</option>
                    <option value="accountant">Accountant</option>
                    <option value="staff">Office Staff</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Portal Username</label>
                  <input
                    type="text"
                    required
                    value={credUsername}
                    onChange={(e) => setCredUsername(e.target.value)}
                    placeholder="e.g., 10199_teacher1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Portal Password</label>
                    <button
                      type="button"
                      onClick={generatePass}
                      className="text-[11px] font-semibold text-[#2563eb] hover:underline"
                    >
                      Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={credPassword}
                    onChange={(e) => setCredPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Issuing...' : 'Issue Staff Credential'}
                </button>
              </form>

              {issuedCred && (
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900 capitalize">
                      New {issuedCred.role} Credential
                    </span>
                    <button
                      type="button"
                      onClick={copyIssued}
                      className="inline-flex items-center gap-1 text-blue-800 hover:underline font-semibold"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="font-mono-num text-blue-950">
                    Username: <strong>{issuedCred.username}</strong>
                  </div>
                  <div className="font-mono-num text-blue-950">
                    Password: <strong>{issuedCred.password}</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          <div
            className={`${
              canManageUsers ? 'lg:col-span-2' : 'lg:col-span-3'
            } bg-white border border-slate-200 rounded-xl overflow-hidden h-fit`}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#2563eb]" />
                <h2 className="text-sm font-bold text-slate-900">Linked Portal Accounts</h2>
              </div>
              <span className="text-xs text-slate-500 font-mono-num">{members.length} accounts</span>
            </div>

            {loadingMembers ? (
              <div className="p-6 text-xs text-slate-500">Loading portal members...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">User</th>
                      <th className="py-2.5 px-4">Username Used</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {members.map((m) => (
                      <tr key={m.uid} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{m.displayName}</div>
                          <div className="text-[11px] text-slate-500">{m.email}</div>
                        </td>
                        <td className="py-3 px-4 font-mono-num text-slate-700">{m.username}</td>
                        <td className="py-3 px-4">
                          <select
                            value={m.role}
                            disabled={!canManageUsers || saving}
                            onChange={(e) =>
                              handleUpdateMember(m.uid, { role: e.target.value as MemberRole })
                            }
                            className="px-2 py-1 border border-slate-300 rounded bg-white text-xs"
                          >
                            <option value="admin">Admin</option>
                            <option value="teacher">Teacher</option>
                            <option value="accountant">Accountant</option>
                            <option value="staff">Staff</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            disabled={!canManageUsers || saving}
                            onClick={() => handleUpdateMember(m.uid, { active: !m.active })}
                            className={`font-semibold ${
                              m.active ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {m.active ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {members.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-500">
                          No linked portal users yet. Share an institute username and password to link
                          an account.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563eb]" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">Module Access Matrix</h2>
                <p className="text-xs text-slate-500">
                  Admin accounts always retain full access. Configure Teacher, Accountant, and Staff
                  permissions below.
                </p>
              </div>
            </div>
            {canManageUsers && (
              <button
                type="button"
                onClick={handleSaveMatrix}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] rounded-lg disabled:opacity-50 self-start"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Permissions'}</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4 text-center">Admin</th>
                  {CONFIGURABLE_ROLES.map((r) => (
                    <th key={r.key} className="py-3 px-4 text-center">
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PERMISSION_MODULES.map((mod) => (
                  <tr key={mod.key} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{mod.label}</div>
                      <div className="text-[11px] text-slate-500">{mod.desc}</div>
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-emerald-700">
                      Full Edit
                    </td>
                    {CONFIGURABLE_ROLES.map((r) => {
                      const val = draftMatrix.matrix[r.key][mod.key];
                      return (
                        <td key={r.key} className="py-3 px-4 text-center">
                          <select
                            value={val}
                            disabled={!canManageUsers}
                            onChange={(e) =>
                              setLevel(r.key, mod.key, e.target.value as PermissionLevel)
                            }
                            className={`px-2.5 py-1.5 border rounded-lg text-xs font-medium bg-white ${
                              val === 'edit'
                                ? 'border-emerald-300 text-emerald-800'
                                : val === 'view'
                                  ? 'border-blue-300 text-blue-800'
                                  : 'border-slate-300 text-slate-500'
                            }`}
                          >
                            <option value="none">No Access</option>
                            <option value="view">View Only</option>
                            <option value="edit">Full Edit</option>
                          </select>
                        </td>
                      );
                    })}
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
