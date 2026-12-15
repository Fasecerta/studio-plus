/**
 * Verification specification for Firestore Security Rules (Dirty Dozen Payloads).
 * Covers identity spoofing, privilege escalation, PII isolation, shadow fields,
 * orphan slot writes, immutable timestamps, and terminal state locking.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Shadow Field Injection on appointment create', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Client creating pre-confirmed or finance-recorded appointment', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Client spoofing another clientUid', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Non-admin listing all appointments or clients', target: 'clients/{id}', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Non-admin writing financial_entries', target: 'financial_entries/{id}', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Non-admin writing admins or staff_users', target: 'staff_users/{id}', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Unverified email token attempting write', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Invalid document ID path poisoning', target: 'services/{id}', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Oversized 1MB notes payload', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Mutating immutable createdAt or clientUid', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Client updating completed appointment', target: 'appointments/{id}', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client creating orphan public_slot without appointment batch', target: 'public_slots/{id}', expected: 'PERMISSION_DENIED' },
];
