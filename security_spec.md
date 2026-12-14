# Security Specification — LUDO CASH Firestore

## 1. Data Invariants
1. A `/users/{uid}` document can only be created by the verified owner (`uid == request.auth.uid` and `email_verified == true`) with initial `balance == 0`, `coins == 150`, `kyc == 'none'`, and server timestamps (`request.time`).
2. PII (`email`, `balance`, `excludedUntil`) in `/users/{uid}` is strictly readable only by the owner or verified Admin (`nardellagyl@gmail.com` with `email_verified == true`, or `/admins/{uid}`).
3. `/publicProfiles/{playerId}` contains zero PII (only `uid`, `playerId`, `username`, `wins`, `played`, `updatedAt`) and enforces `playerId` matching `^LC-[0-9]{6}$`.
4. `/users/{uid}/movements/{movId}` enforces Master Gate `exists(/databases/$(database)/documents/users/$(uid))`, immutable timestamps (`createdAt == request.time`), and owner-or-admin read/create access.
5. `/paymentRequests/{reqId}` can only be created in `status == 'pending'` with `approvedAmountCents == 0` by the authenticated owner, and can only transition to `completed` or `rejected` by an Admin (`isAdmin()`). Once terminal (`completed` or `rejected`), only an Admin can override.
6. `/config/promoter` is readable by signed-in users (to display the promoter's Yape/WhatsApp number) and writable only by Admin (`isAdmin()`).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/{uid}`**: `request.auth == null` -> denied.
2. **Cross-user PII read on `/users/{otherUid}`**: authenticated non-admin reading another user's private doc -> denied.
3. **Spoofed self-admin claim on `/users/{uid}` create**: payload includes extra ghost field `isAdmin: true` -> denied by `hasOnly(...)`.
4. **Fake initial balance on `/users/{uid}` create**: payload sets `balance: 500000` -> denied (`incoming().balance == 0`).
5. **Unverified email spoofing admin**: `email: 'nardellagyl@gmail.com'`, `email_verified: false` -> denied (`email_verified == true` required).
6. **Direct write to `/admins/{uid}` by non-admin**: -> denied (`allow write: if false` / admin-only).
7. **ID poisoning with 1KB document ID on `/users/{longId}`**: -> denied by `isValidId()` (`size() <= 128`, regex).
8. **Blanket list query scraping `/users`**: non-admin querying `/users` without `where('uid', '==', auth.uid)` -> denied by `resource.data.uid == request.auth.uid`.
9. **Client timestamp forgery on `/paymentRequests/{reqId}`**: `createdAt` not equal to `request.time` -> denied.
10. **Self-approval of `/paymentRequests/{reqId}`**: user tries to update their own payment request to `status: 'completed'` -> denied (`isAdmin()` required on update).
11. **Public config tampering on `/config/promoter`**: regular user tries to overwrite promoter Yape number -> denied (`isAdmin()` required).
12. **Orphan movement write on `/users/{missingUid}/movements/{movId}`**: parent user does not exist -> denied by Master Gate `exists(...)`.
