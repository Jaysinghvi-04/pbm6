# Security Specification — Pushp Baal Mela 6.0 Private Stall Management Portal

## 1. Data Invariants
1. **Private Committee Access Only**: No unauthenticated visitor or non-committee account may read or write `stalls`, `bookings`, `booking_audit_logs`, `committee_users`, `committee_invites`, or `meta`.
2. **Verified Email Identity**: All rule checks verify `request.auth != null && request.auth.token.email_verified == true`.
3. **Super Admin Governance**: Only the Super Admin may create, update, or delete `committee_users` and `committee_invites`. Public registration is blocked.
4. **Unique Active Booking per Stall**: `bookings/{stallId}` uses the string stall number (`2`..`57`, excluding `28` and `39`) as its document ID, preventing duplicate bookings for the same stall.
5. **Blocked Stalls Enforced Server-Side**: Stalls `1`, `28`, `39`, and `58` are explicitly rejected on `bookings` create and update in `firestore.rules`.
6. **Immutable Audit Trail**: `booking_audit_logs/{logId}` only allows `create` by authorised committee members with `performedBy == request.auth.uid` and `performedAt == request.time`; updates and deletes are unconditionally denied.
7. **Strict Schema & Size Bounds**: Every write validates exact allowed keys (`hasAll` + `hasOnly`), string lengths, regex patterns (10-digit mobile number), and server timestamps (`request.time`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of bookings**: `GET /bookings/24` with `auth == null`.
2. **Unverified email spoofing Super Admin**: `GET /committee_users/u1` with `email == 'jaysinghvi54@gmail.com'` and `email_verified == false`.
3. **Unauthorized signed-in outsider booking**: `CREATE /bookings/24` by an authenticated user not present in `committee_users`.
4. **Self-assigned Super Admin escalation**: `CREATE /committee_users/attacker` with `role: 'super_admin'` by a non-super-admin user.
5. **Booking blocked Stall 1**: `CREATE /bookings/1` with `stallNumber: 1`.
6. **Booking blocked Stall 28**: `CREATE /bookings/28` with `stallNumber: 28`.
7. **Booking blocked Stall 39**: `CREATE /bookings/39` with `stallNumber: 39`.
8. **Booking blocked Stall 58**: `CREATE /bookings/58` with `stallNumber: 58`.
9. **Shadow/Ghost field injection on Booking**: `CREATE /bookings/24` including extra key `isAdminApproved: true`.
10. **Invalid 10-digit mobile number**: `CREATE /bookings/24` with `mobileNumber: '12345'`.
11. **Backdated timestamp tampering**: `CREATE /bookings/24` with client-supplied `createdAt` not equal to `request.time`.
12. **Audit log tampering**: `UPDATE` or `DELETE` on `/booking_audit_logs/log1` by any user including Super Admin.
