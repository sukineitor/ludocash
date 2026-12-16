// Security Rules Test Cases for Dirty Dozen & Wallet/Shop Tamper Payloads (LUDO CASH)
// Validates expected PERMISSION_DENIED behavior against security_spec.md invariants.

export const DIRTY_DOZEN_CASES = [
  { name: '01_unauthenticated_read_users', path: '/users/user1', op: 'get', expect: 'DENY' },
  { name: '02_cross_user_pii_read', path: '/users/otherUser', op: 'get', authUid: 'user1', expect: 'DENY' },
  { name: '03_shadow_field_isAdmin_create', path: '/users/user1', op: 'create', payload: { isAdmin: true }, expect: 'DENY' },
  { name: '04_fake_initial_balance', path: '/users/user1', op: 'create', payload: { balance: 500000 }, expect: 'DENY' },
  { name: '05_unverified_admin_email_spoof', path: '/users/other', op: 'update', email: 'nardellagyl@gmail.com', emailVerified: false, expect: 'DENY' },
  { name: '06_non_admin_write_admins', path: '/admins/user1', op: 'create', authUid: 'user1', expect: 'DENY' },
  { name: '07_id_poisoning_over_128_chars', path: `/users/${'a'.repeat(200)}`, op: 'get', expect: 'DENY' },
  { name: '08_blanket_list_users_without_uid_filter', path: '/users', op: 'list', authUid: 'user1', expect: 'DENY' },
  { name: '09_client_timestamp_forgery_paymentRequest', path: '/paymentRequests/req1', op: 'create', payload: { createdAt: 'fake' }, expect: 'DENY' },
  { name: '10_self_approve_payment_request', path: '/paymentRequests/req1', op: 'update', authUid: 'user1', payload: { status: 'completed' }, expect: 'DENY' },
  { name: '11_non_admin_overwrite_promoter_phone', path: '/config/promoter', op: 'update', authUid: 'user1', expect: 'DENY' },
  { name: '12_orphan_movement_missing_parent', path: '/users/missingUid/movements/mov1', op: 'create', expect: 'DENY' },
  { name: '13_direct_balance_tamper_without_claim', path: '/users/user1', op: 'update', authUid: 'user1', payload: { balance: 999999 }, expect: 'DENY' },
  { name: '14_free_shop_unlock_without_payment', path: '/users/user1', op: 'update', authUid: 'user1', payload: { unlockedBoards: ['navidad', 'mundial_oro'] }, expect: 'DENY' },
  { name: '15_self_verify_kyc_bypass', path: '/users/user1', op: 'update', authUid: 'user1', payload: { kyc: 'verified' }, expect: 'DENY' },
  { name: '16_double_or_nonwinner_room_claim', path: '/matchRooms/ABC123/claims/user1', op: 'create', authUid: 'user1', payload: { kind: 'win', amount: 2000 }, expect: 'DENY' },
  { name: '17_unescrowed_cash_room_create', path: '/matchRooms/ABC123', op: 'create', authUid: 'user1', payload: { betKind: 'cash', stakeAmount: 500 }, expect: 'DENY' },
  { name: '18_unescrowed_mines_create', path: '/minesGames/MN123456', op: 'create', authUid: 'user1', payload: { betKind: 'cash', stakeAmount: 500 }, expect: 'DENY' },
  { name: '19_direct_mines_payout_tamper', path: '/minesGames/MN123456', op: 'update', authUid: 'user1', payload: { status: 'cashed_out', payoutAmount: 999999 }, expect: 'DENY' },
];
