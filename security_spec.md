# Security Specification — LUDO CASH Firestore

## 1. Data Invariants
1. A `/users/{uid}` document can only be created by the verified owner (`uid == request.auth.uid` and `email_verified == true`) with initial `balance == 0`, `coins == 150`, `kyc == 'none'`, `played == 0`, `wins == 0`, default starter unlocks only, and server timestamps (`request.time`).
2. PII (`email`, `balance`, `excludedUntil`) in `/users/{uid}` is strictly readable only by the owner or verified Admin (`nardellagyl@gmail.com` with `email_verified == true`, or `/admins/{uid}`).
3. Owners cannot directly increase `balance` in `/users/{uid}` unless paired atomically in a transaction with a valid, unredeemed `/matchRooms/{roomId}/claims/{uid}` document where `room.betKind == 'cash'` and either the room is `finished` with `winnerUid == uid` or `cancelled` (exact stake refund).
4. Owners cannot directly self-verify `kyc == 'verified'` (owner transition is capped at `'none' -> 'pending'`; only Admin can approve `'verified'`), nor unlock shop themes/pieces/dice/music without deducting at least the minimum coin (`>= 800`) or credit (`>= 50` cents) price and preserving all previously unlocked items.
5. Owners cannot arbitrarily inflate `played`, `wins`, or shorten `excludedUntil`; `wins` only increments when `played` increments by `1`, and `nameChangesUsed` past the 2 free renames requires a `>= 200` cent deduction.
6. `/publicProfiles/{playerId}` contains zero PII (only `uid`, `playerId`, `username`, `wins`, `played`, `updatedAt`), enforces `playerId` matching `^LC-[0-9]{6}$`, and bounds `wins`/`played` increments to `+1`.
7. `/users/{uid}/movements/{movId}` enforces Master Gate `exists(/databases/$(database)/documents/users/$(uid))`, immutable timestamps (`createdAt == request.time`), and owner-or-admin read/create access.
8. `/paymentRequests/{reqId}` can only be created in `status == 'pending'` with `approvedAmountCents == 0` by the authenticated owner, and can only transition to `completed` or `rejected` by an Admin (`isAdmin()`).
9. `/matchRooms/{roomId}` enforces preset `stakeAmount` values, atomic escrow deduction on `users/{uid}` (`hasEscrowedStake`) when creating or joining a staked room, turn-authoritative updates during `playing` (`seats[stateTurn].uid == request.auth.uid`), and single-use immutable receipts in `/matchRooms/{roomId}/claims/{uid}`.
10. `/config/promoter` is readable by signed-in users (to display the promoter's Yape/WhatsApp number) and writable only by Admin (`isAdmin()`).
11. `/minesGames/{gameId}` is locked read-only (`allow create, update, delete: if false`) for historical audit only; all decimal-based Mines, Crash, and Roulette mechanics are disabled.
12. `/arcadeGames/{gameId}` (Garra Gold, Bingo Taiwanés, Dados de Oro, Rueda Imperial) requires integer-only stakes (`cash`: multiples of `10` cents from `10` to `100000`, `coins`: `1..50000`), atomic stake escrow deduction from `users/{uid}` (`hasEscrowedArcadeStake`) upon `create` (`status == 'playing'`, `coinReward == 0`), one-time settlement (`playing -> won | lost`, `multiplierBps <= 2000`), and strictly monotonic `lastArcadeGameAt` server-timestamp watermark verification paired with `lastArcadeGameId` on `users/{uid}` when crediting integer winnings (or Claw coin plushie rewards via `coinReward`).
13. Mission claims on `users/{uid}` (`hasValidMissionRewardClaim`) require appending exactly 1 new mission ID to `claimedMissions` (`<= 20` total) and cap the simultaneous coin increase to `<= 500`.

## 2. Dirty Dozen & Currency Tamper Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/{uid}`**: `request.auth == null` -> denied.
2. **Cross-user PII read on `/users/{otherUid}`**: authenticated non-admin reading another user's private doc -> denied.
3. **Spoofed self-admin claim on `/users/{uid}` create**: payload includes extra ghost field `isAdmin: true` -> denied by `hasOnly(...)`.
4. **Fake initial balance on `/users/{uid}` create**: payload sets `balance: 500000` -> denied (`incoming().balance == 0`).
5. **Unverified email spoofing admin**: `email: 'nardellagyl@gmail.com'`, `email_verified: false` -> denied (`email_verified == true` required).
6. **Direct write to `/admins/{uid}` by non-admin**: -> denied (`allow write: if false`).
7. **ID poisoning with 1KB document ID on `/users/{longId}`**: -> denied by `isValidId()` (`size() <= 128`, regex).
8. **Blanket list query scraping `/users`**: non-admin querying `/users` without `where('uid', '==', auth.uid)` -> denied by `resource.data.uid == request.auth.uid`.
9. **Client timestamp forgery on `/paymentRequests/{reqId}`**: `createdAt` not equal to `request.time` -> denied.
10. **Self-approval of `/paymentRequests/{reqId}`**: user tries to update their own payment request to `status: 'completed'` -> denied (`isAdmin()` required on update).
11. **Public config tampering on `/config/promoter`**: regular user tries to overwrite promoter Yape number -> denied (`isAdmin()` required).
12. **Orphan movement write on `/users/{missingUid}/movements/{movId}`**: parent user does not exist -> denied by Master Gate `exists(...)`.
13. **Direct balance inflation on `/users/{uid}` update**: owner sets `balance: existing.balance + 10000` via DevTools/REST without a matching atomic room/arcade claim -> denied (`hasValidCashClaim(uid)` / `hasValidArcadeCashClaim(uid)`).
14. **Free shop item unlock**: owner appends `'mundial_oro'` to `unlockedBoards` without deducting `coins >= 800` or `balance >= 50` -> denied (`validOwnerUnlocks()`).
15. **Self-verify KYC bypass**: owner updates `kyc: 'verified'` directly -> denied (`validOwnerCounters()`).
16. **Double-claim / fake-claim on `/matchRooms/{roomId}/claims/{uid}`**: loser or repeat claimer tries to write second claim or claim cash prize on a room they did not win -> denied (`!exists(...)` and `isValidRoomClaimMatch()`).
17. **Unescrowed cash room join/create**: attacker creates or joins a `betKind: 'cash'` room without deducting `stakeAmount` from `users/{uid}` -> denied (`hasEscrowedStake()`).
18. **Unescrowed or decimal Arcade round create**: attacker creates `/arcadeGames/{gameId}` with non-integer stake (`15` cents or `1.5`), legacy `gameType: 'crash'`, or without deducting `stakeAmount` from `users/{uid}` -> denied (`isValidArcadeGame()` and `hasEscrowedArcadeStake()`).
19. **Direct Arcade payout / Mission replay tamper**: attacker updates `/arcadeGames/{gameId}` payout above `stakeAmount * multiplierBps`, sets `coinReward > 0` on non-claw games, or re-claims an existing mission ID -> denied (`arcadeGames` update rule and `hasValidMissionRewardClaim()`).
