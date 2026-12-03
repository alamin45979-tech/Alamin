# Security Specification: Multi-Tenant Institute Portal

## 1. Data Invariants
1. **Strict Tenant Isolation**: An authenticated user who belongs to Institute A cannot read, list, or mutate documents belonging to Institute B.
2. **Subscription & Status Enforcement**: If an institute's `status` is `'suspended'`, non-SuperAdmin members cannot access or modify its subcollections (`academicConfig`, etc.) or update the institute profile.
3. **Zero Privilege Escalation**: A non-SuperAdmin user cannot create an `Institute`, cannot create an `InstituteClaim`, cannot modify `status`, `subscriptionExpiresAt`, `studentLimit`, `enabledModules`, or `smsBalance*` on `/institutes/{instituteId}`, and cannot self-assign `role: 'admin'` in `/institutes/{instituteId}/members/{uid}` without presenting a valid, active `instituteClaims/{claimId}` matching that `instituteId` and `role`.
4. **No Password Exposure**: Plaintext passwords are never stored in Firestore. Credential verification resolves an opaque 64-character SHA-256 `claimId` via `get()` only, with `allow list` disabled for non-SuperAdmins.
5. **Temporal & Structural Integrity**: `createdAt` and `updatedAt` must match `request.time`; `id`, `uid`, `instituteId`, and `createdByUid` remain immutable after creation; all strings and arrays enforce strict size limits.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Institute Read**: `get /institutes/inst_001` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-Tenant List Enumeration**: `list /institutes` as an authenticated Institute A admin -> `PERMISSION_DENIED`.
3. **Unverified Email Access**: `get /users/uid_1` with `auth.token.email_verified = false` -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin Role**: `create /institutes/inst_001/members/attacker_uid` with `role: 'admin'` and a fabricated `claimId: 'fake123'` -> `PERMISSION_DENIED`.
5. **Cross-Institute Claim Reuse**: `create /institutes/inst_002/members/attacker_uid` using an active `claimId` issued for `inst_001` -> `PERMISSION_DENIED`.
6. **Suspended Institute Write**: `update /institutes/inst_001/academicConfig/master` when `inst_001.status == 'suspended'` -> `PERMISSION_DENIED`.
7. **Subscription Bypass (Shadow Update)**: `update /institutes/inst_001` by Institute Admin attempting to add `status: 'active'` or `smsBalanceMasking: 99999` -> `PERMISSION_DENIED`.
8. **Module Package Tampering**: `update /institutes/inst_001` by Institute Admin attempting to modify `enabledModules` -> `PERMISSION_DENIED`.
9. **Spoofed Super Admin Email**: `list /institutes` with `email: 'alamin2004u@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: `create /institutes/<1500-char-string>` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: `create /institutes/inst_001/academicConfig/master` with client-supplied past `createdAt` -> `PERMISSION_DENIED`.
12. **PII / Profile Cross-Read**: `get /users/victim_uid` by another signed-in institute user -> `PERMISSION_DENIED`.
