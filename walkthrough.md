# Security Summary

**Reviewed Files**: 9
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Client-Side Admin Credential Hash | `src/components/AdminConsole.tsx`, `src/services/firestoreService.ts` | 1–80 | A hardcoded SHA-256 credential digest was embedded in client JS, letting anyone read/crack it or attempt local unlock without cloud verification. | High | Fixed | Removed the hardcoded digest and password form completely; Admin Console now unlocks exclusively via verified Google Sign-In matching the authorized admin email (`nardellagyl@gmail.com`) and Firestore admin rules. |
| Direct Wallet (`balance`) Tampering | `firestore.rules`, `src/services/firestoreService.ts` | 112–149, 1238–1347 | Signed-in owners could send a direct Firestore `updateDoc` request increasing their `balance` (Créditos) or `coins` arbitrarily without winning or refunding a room. | High | Fixed | Locked `users/{uid}` updates in `firestore.rules` so `balance` cannot increase on owner writes unless atomically paired inside a transaction with an unredeemed `/matchRooms/{roomId}/claims/{uid}` receipt on a `finished` (winner-matched) or `cancelled` (exact stake refund) room. |
| Free Shop Unlocks & KYC Self-Approval | `firestore.rules`, `src/App.tsx` | 88–111, 1146–1159 | Owners could append locked themes/pieces/dice/music to `unlocked*` arrays for free or set `kyc: 'verified'` directly from the client. | High | Fixed | Enforced `validOwnerCounters()` and `validOwnerUnlocks()` in `firestore.rules` (only 1 new unlock per paid debit `>= 800` coins or `>= 50` cents; `kyc` owner transition capped at `'none' -> 'pending'`, with `'verified'` restricted to `isAdmin()`; added `Aprobar KYC` button in `AdminConsole`). |
| Unescrowed Room Creation & Double Claims | `firestore.rules`, `src/services/firestoreService.ts`, `src/App.tsx` | 290–355, 892–1236 | Stake deductions occurred asynchronously in `App.tsx` rather than inside the room `runTransaction`, allowing unescrowed rooms or repeated payout/refund claims. | High | Fixed | Moved stake deductions into `createMatchRoom` and `joinMatchRoomTransaction` (`hasEscrowedStake()` verified via `get`/`getAfter`), made `cancelWaitingMatchRoom` refund atomically via `/claims/{uid}`, and enforced single-use immutable claim receipts. |
| Unchecked Opponent Turn Overwrites | `firestore.rules`, `src/components/GameView.tsx` | 310–347, 549–706 | Any room participant could overwrite turn state or declare themselves winner mid-match in `classic` mode. | Medium | Fixed | Restricted in-game turn writes to `existing().seats[existing().stateTurn].uid == request.auth.uid`, and restricted `classic` win claims to either forfeiting (`winnerUid != auth.uid`) or having all 4 pieces on `57` (`isValidClassicFinish()`). |
| Local Demo Seed Leakage in Cloud Directory | `src/App.tsx` | 248–266 | Local `db.users` demo entries could mix with Firestore `publicProfiles` when signed in with Google. | Low | Fixed | Isolated `directoryUsers` in cloud mode so it strictly reads Firestore `publicProfiles` plus the signed-in `cloudUser`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| PII Isolation | `firestore.rules` | `/users/{uid}` reads are restricted strictly to the owner (`request.auth.uid == uid`) or verified Admin (`isAdmin()`). Public leaderboards/friend lookups read PII-free `/publicProfiles/{playerId}`. |
| Promoter Yape Payment Approval | `firestore.rules`, `src/services/firestoreService.ts` | Players can only create `paymentRequests` in `status: 'pending'` with `approvedAmountCents: 0`; only `isAdmin()` can approve/reject requests or grant balance/coins. |
| Safe Rendering & Chat Sanitization | `src/utils/chatFilter.ts`, React JSX | All user-supplied chat text and display names are filtered for profanity/URLs and rendered via React JSX bindings without raw HTML injection. |
| Architecture Note (Production Scope) | Client-only SPA + Firestore | Dice RNG (`crypto.getRandomValues` in `ludoEngine.ts`) and IA bot matches run in the browser because this app runs on Starter-tier Firebase without backend Cloud Functions. Ready for **controlled beta / promoter-managed play**; for **unattended large-scale real-money wagering**, moving dice generation and match settlement to a trusted server backend / Cloud Functions is recommended. |

## PoC Verification

### Unpaired Balance Inflation via DevTools / REST API
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthorized Client Balance Modification |
| Impact | High |
| Affected File | `firestore.rules:373-387` |
| Test Scenario | Authenticated owner sends `updateDoc(doc(db, 'users', uid), { balance: 999999 })` from browser DevTools console. |

#### How It Was Fixed
Added `hasValidCashClaim(uid)` and `validOwnerUnlocks()` in `firestore.rules` so any increase to `users/{uid}.balance` by the owner fails unless accompanied in the same atomic transaction by a newly created, previously non-existent `/matchRooms/{roomId}/claims/{uid}` document referencing a `cash` room that is either `finished` (with `winnerUid == uid`) or `cancelled` (exact `stakeAmount` refund).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious payload `{ balance: 999999, updatedAt: serverTimestamp() }` reaches `/users/{uid}` update rule | Request evaluated as `isOwner(uid)` |
| 2 | `incoming().balance <= existing().balance` evaluates `false`, triggering `hasValidCashClaim(uid)` at `firestore.rules:385` | Checks `lastClaimRoomId` and `existsAfter(/matchRooms/{roomId}/claims/{uid})` |
| 3 | No valid unredeemed room claim exists in the transaction (`hasValidCashClaim(uid)` returns `false`) | **PERMISSION_DENIED (Blocked Safely)** |

### Free Shop Unlock & Self-KYC Escalation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Client Entitlement & Verification Bypass |
| Impact | High |
| Affected File | `firestore.rules:90-127`, `src/App.tsx:1147-1159` |
| Test Scenario | Authenticated owner sends `updateDoc(doc(db, 'users', uid), { unlockedBoards: ['navidad', 'mundial_oro'], kyc: 'verified' })`. |

#### How It Was Fixed
`validOwnerCounters()` restricts owner `kyc` updates strictly to `'none' -> 'pending'` (moving `'verified'` exclusively to `AdminConsole.tsx` via `isAdmin()`), while `validOwnerUnlocks()` ensures `newUnlockCount > 0` requires `newUnlockCount == 1` AND a debit of at least `800` coins or `50` cents (`S/ 0.50`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Tampered write sets `kyc: 'verified'` and appends `'mundial_oro'` without decreasing `coins`/`balance` | Request enters `/users/{uid}` `isOwner(uid)` update branch |
| 2 | `validOwnerCounters()` rejects `kyc == 'verified'` (`firestore.rules:101`), and `validOwnerUnlocks()` rejects zero-cost array growth (`firestore.rules:119-125`) | Both checks fail |
| 3 | Firestore rejects the write before persisting | **PERMISSION_DENIED (Blocked Safely)** |

### Unescrowed Room Creation & Double Prize Claim
#### Summary
| Field | Value |
|---|---|
| Issue Type | Stake Escrow Bypass & Replay Claim |
| Impact | High |
| Affected File | `firestore.rules:473-537`, `src/services/firestoreService.ts:1277-1334` |
| Test Scenario | Player attempts to create a `S/ 10` (`1000` cents) `cash` room without deducting `users/{uid}.balance`, or calls `finishCloudMatchAndClaim` twice for the same `roomId`. |

#### How It Was Fixed
`matchRooms` `create` and `join` require `hasEscrowedStake(...)` (`getAfter` user balance equals `get` user balance minus `stakeAmount`), and `finishCloudMatchAndClaim` writes an immutable `/matchRooms/{roomId}/claims/{uid}` document verified with `!exists(...)` and `lastClaimRoomId != prevClaimId`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unescrowed `matchRooms` `create` arrives with `betKind: 'cash', stakeAmount: 1000` | Evaluates `hasEscrowedStake()` at `firestore.rules:487` |
| 2 | `afterUser.balance == beforeUser.balance - 1000` fails | Room creation rejected (`PERMISSION_DENIED`) |
| 3 | Repeat claim on settled `roomId` hits `!exists(/matchRooms/{roomId}/claims/{uid})` at `firestore.rules:528` | **Duplicate Claim Blocked Safely** |
