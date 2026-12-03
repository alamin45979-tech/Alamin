/**
 * Security Rules Verification Suite ("Dirty Dozen" Adversarial Payloads)
 * Reference specification for @firebase/rules-unit-testing against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated institute read',
    operation: 'get',
    path: 'institutes/inst_001',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-tenant institute list enumeration',
    operation: 'list',
    path: 'institutes',
    auth: { uid: 'user_inst_a', email: 'principal@schoola.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email user profile read',
    operation: 'get',
    path: 'users/user_inst_a',
    auth: { uid: 'user_inst_a', email: 'principal@schoola.edu', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-assigned admin role without valid claim',
    operation: 'create',
    path: 'institutes/inst_001/members/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      instituteId: 'inst_001',
      email: 'attacker@example.com',
      displayName: 'Attacker',
      username: 'fake',
      role: 'admin',
      claimId: 'forged_claim_id_000000',
      active: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-institute claim reuse',
    operation: 'create',
    path: 'institutes/inst_002/members/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attacker_uid',
      instituteId: 'inst_002',
      email: 'attacker@example.com',
      displayName: 'Attacker',
      username: 'school1',
      role: 'admin',
      claimId: 'valid_claim_belonging_to_inst_001',
      active: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Write to suspended institute config',
    operation: 'update',
    path: 'institutes/inst_suspended/academicConfig/master',
    auth: { uid: 'admin_suspended', email: 'admin@suspended.edu', email_verified: true },
    payload: {
      instituteId: 'inst_suspended',
      configType: 'master',
      payload: { academicYears: ['2026'] },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Subscription status shadow update by institute admin',
    operation: 'update',
    path: 'institutes/inst_001',
    auth: { uid: 'admin_001', email: 'admin@school1.edu', email_verified: true },
    payload: {
      status: 'active',
      smsBalanceMasking: 99999,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Enabled modules tampering by institute admin',
    operation: 'update',
    path: 'institutes/inst_001',
    auth: { uid: 'admin_001', email: 'admin@school1.edu', email_verified: true },
    payload: {
      enabledModules: ['dashboard', 'students', 'fees', 'accounts'],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Email spoofing attack with unverified Super Admin email',
    operation: 'list',
    path: 'institutes',
    auth: { uid: 'spoof_uid', email: 'alamin2004u@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID poisoning with oversized document ID',
    operation: 'create',
    path: `institutes/${'a'.repeat(1500)}`,
    auth: { uid: 'super_uid', email: 'alamin2004u@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client-forged timestamp on academicConfig create',
    operation: 'create',
    path: 'institutes/inst_001/academicConfig/master',
    auth: { uid: 'admin_001', email: 'admin@school1.edu', email_verified: true },
    payload: {
      instituteId: 'inst_001',
      configType: 'master',
      payload: {},
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'PII profile cross-read across users',
    operation: 'get',
    path: 'users/victim_uid',
    auth: { uid: 'other_uid', email: 'other@school.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
