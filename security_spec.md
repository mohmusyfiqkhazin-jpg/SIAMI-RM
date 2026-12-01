# Security Specification — SI-AMI Terpadu STAI Imam Syafi'i Cianjur

## 1. Data Invariants
1. All reads and writes require an authenticated user with a verified email (`request.auth != null && request.auth.token.email_verified == true`).
2. User PII (`email`, `name`) in `/users/{userId}` is readable only by the document owner or a verified Operator LPM Admin (`isAdmin()`).
3. Users cannot self-escalate their `role` to `ADMIN` or self-assign a different division `unitId` on profile creation or update; non-bootstrapped sign-ups default to `AUDITEE` with `unitId: "PENDING"` unless verified against an active Admin-created `/unitAssignments/{inviteId}` matching their verified Google email. Only Operator LPM Admin (`mohmusyfiqkhazin@gmail.com` or `/admins/{uid}`) may assign or change `role`/`unitId`, manage `/unitAssignments`, or write `/admins/{uid}`.
4. Unassigned (`PENDING`) users cannot read or write `auditSessions`, `auditItems`, or `riskItems`.
5. Approved division users (`AUDITEE` with `unitId` in the 8 official STAIIS divisions) can read `auditSessions`, read/list `auditItems` and `riskItems` strictly scoped to `resource.data.orgId == 'STAIIS' && resource.data.pic == userDivision()`, and may only update execution fields on their own division's cycle items (never Bank Data items, `pic`, `targetSiklus`, `isAudited`, or RTM final decisions).
6. Only Operator LPM Admin (`isAdmin()`) may create, delete, or structurally modify `auditSessions`, `auditItems`, and `riskItems`, including RTM final decisions and Bank Data management.
7. Every document must strictly match its schema keys (`hasAll` + `hasOnly`), string length bounds, valid enum values, numeric bounds, immutable `orgId`/`instrumentId`/`code`/`cycleId`, `updatedBy == request.auth.uid`, and `updatedAt == request.time`.
8. Document IDs in all single-document paths must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated or unverified (`email_verified: false`) user reading/writing `/auditItems/{id}`.
2. Spoofed admin email (`mohmusyfiqkhazin@gmail.com` with `email_verified: false`) reading `/users/otherUid` or `/unitAssignments/{id}`.
3. Pending (`unitId: "PENDING"`) user attempting to list `/auditItems` or `/auditSessions`.
4. Division user (`unitId: "Bagian Akademik"`) reading or listing `auditItems` where `pic == "LPPM"`.
5. Division user (`unitId: "Bagian Akademik"`) updating `auditItems` belonging to `LPPM` or changing `pic` on their own item to `"LPPM"`.
6. Division user attempting to create, delete, or change `keputusanRtm` / `targetSiklus` / `isAudited` on `auditItems` or create/delete `auditSessions`.
7. Non-admin user self-updating `/users/{uid}` to change `unitId` from `"Bagian Akademik"` to `"Ketua"` or `role` from `"AUDITEE"` to `"ADMIN"`.
8. Non-admin user creating `/users/{uid}` with `inviteId` belonging to another email address.
9. Shadow field injection (`isVerified: true`) in `/auditItems/{itemId}` or `/unitAssignments/{id}`.
10. Oversized string (> 4000 chars) in `realisasi` or invalid enum `status: "HACKED"`.
11. Spoofed `updatedBy` UID (`updatedBy: "someone-else"`) or forged `updatedAt` timestamp instead of `request.time`.
12. Unscoped `list` query on `/auditItems` without matching `orgId == 'STAIIS'` (and `pic == userDivision` for division users), or ID poisoning (`itemId` > 128 chars / invalid chars).
