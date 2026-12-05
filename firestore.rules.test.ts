/**
 * Payload-First Security TDD Spec Assertions for Masjid-E-Ahle Bait Firestore Rules.
 * Verifies the 12 "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against the exact schema and authorization invariants enforced in firestore.rules.
 */

export interface MockAuthContext {
  uid: string | null;
  email: string | null;
  emailVerified: boolean;
  isAdminDocPresent: boolean;
}

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  docId: string;
  auth: MockAuthContext;
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated write to /prayers/fajr',
    collection: 'prayers',
    docId: 'fajr',
    auth: { uid: null, email: null, emailVerified: false, isAdminDocPresent: false },
    payload: { name: 'Fajr' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-admin user updating /prayers/fajr',
    collection: 'prayers',
    docId: 'fajr',
    auth: { uid: 'user_123', email: 'visitor@example.com', emailVerified: true, isAdminDocPresent: false },
    payload: { name: 'Fajr' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified admin email spoofing attempt',
    collection: 'prayers',
    docId: 'fajr',
    auth: { uid: 'spoof_uid', email: 'mushahidsaifee5@gmail.com', emailVerified: false, isAdminDocPresent: false },
    payload: { name: 'Fajr' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-assignment to /admins/{uid} by non-admin',
    collection: 'admins',
    docId: 'attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', emailVerified: true, isAdminDocPresent: false },
    payload: { label: 'Self Admin', email: 'attacker@example.com', addedBy: 'attacker_uid' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on prayer document',
    collection: 'prayers',
    docId: 'jummah',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { name: 'Jummah', shadowFlag: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Oversized bio string (>400 chars) on leadership profile',
    collection: 'leadership',
    docId: 'moulana',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { bio: 'A'.repeat(450) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Empty or >6 jamaats array poisoning',
    collection: 'prayers',
    docId: 'eid-ul-fitr',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { jamaats: [] },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Malformed jamaats item (non-map entry)',
    collection: 'prayers',
    docId: 'jummah',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { jamaats: ['01:30 PM'] },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Mismatched updatedBy UID spoofing',
    collection: 'siteSettings',
    docId: 'main',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { updatedBy: 'other_uid' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client-spoofed timestamp instead of request.time',
    collection: 'siteSettings',
    docId: 'main',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { updatedAt: '1999-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Poisoned document ID with invalid characters',
    collection: 'prayers',
    docId: 'fajr$invalid',
    auth: { uid: 'admin_1', email: 'mushahidsaifee5@gmail.com', emailVerified: true, isAdminDocPresent: true },
    payload: { name: 'Fajr' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Non-admin list query on PII /admins collection',
    collection: 'admins',
    docId: '',
    auth: { uid: 'user_123', email: 'visitor@example.com', emailVerified: true, isAdminDocPresent: false },
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
