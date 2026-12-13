/**
 * Payload-First Security Test Specification for Pushp Baal Mela 6.0 Firestore Rules.
 * Documents the 12 adversarial ("Dirty Dozen") test cases verified against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of bookings',
    operation: 'get',
    path: 'bookings/24',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing Super Admin',
    operation: 'list',
    path: 'committee_users',
    auth: { uid: 'spoof-uid', email: 'jaysinghvi54@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unauthorized signed-in outsider creating booking',
    operation: 'create',
    path: 'bookings/24',
    auth: { uid: 'outsider-1', email: 'outsider@example.com', email_verified: true },
    payload: {
      stallNumber: 24,
      ownerName: 'Test Owner',
      mobileNumber: '9876543210',
      category: 'Shopping',
      itemsToBeSold: 'Clothes',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-assigned super_admin privilege escalation',
    operation: 'create',
    path: 'committee_users/outsider-1',
    auth: { uid: 'outsider-1', email: 'outsider@example.com', email_verified: true },
    payload: {
      uid: 'outsider-1',
      name: 'Outsider',
      email: 'outsider@example.com',
      role: 'super_admin',
      active: true,
      createdBy: 'outsider-1',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Booking blocked Stall 1 (On hold)',
    operation: 'create',
    path: 'bookings/1',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 1,
      ownerName: 'Test Owner',
      mobileNumber: '9876543210',
      category: 'Shopping',
      itemsToBeSold: 'Clothes',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Booking blocked Stall 28 (Non-bookable)',
    operation: 'create',
    path: 'bookings/28',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 28,
      ownerName: 'Test Owner',
      mobileNumber: '9876543210',
      category: 'Shopping',
      itemsToBeSold: 'Jewellery',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Booking blocked Stall 39 (Unavailable in PDF)',
    operation: 'create',
    path: 'bookings/39',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 39,
      ownerName: 'Test Owner',
      mobileNumber: '9876543210',
      category: 'Food',
      itemsToBeSold: 'Snacks',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Booking blocked Stall 58 (Unavailable in PDF)',
    operation: 'create',
    path: 'bookings/58',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 58,
      ownerName: 'Test Owner',
      mobileNumber: '9876543210',
      category: 'Games',
      itemsToBeSold: 'Ring Toss',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Shadow field injection on booking creation',
    operation: 'create',
    path: 'bookings/24',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 24,
      ownerName: 'Valid Owner',
      mobileNumber: '9876543210',
      category: 'Shopping',
      itemsToBeSold: 'Clothes',
      shadowField: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid mobile number format on booking',
    operation: 'create',
    path: 'bookings/24',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 24,
      ownerName: 'Valid Owner',
      mobileNumber: '12345',
      category: 'Shopping',
      itemsToBeSold: 'Clothes',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'CreatedBy spoofing on booking creation',
    operation: 'create',
    path: 'bookings/24',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    payload: {
      stallNumber: 24,
      ownerName: 'Valid Owner',
      mobileNumber: '9876543210',
      category: 'Shopping',
      itemsToBeSold: 'Clothes',
      createdBy: 'different-uid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Mutating or deleting immutable audit log',
    operation: 'delete',
    path: 'booking_audit_logs/log1',
    auth: { uid: 'admin-1', email: 'jaysinghvi54@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
