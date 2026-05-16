# Security Specification - Loyal bot

## 1. Data Invariants
- **UserProfiles**: Each user must have exactly one profile document at `users/{userId}`. Users can only access their own profile.
- **Trades**: Each trade must belong to a user. Trades must be stored at `users/{userId}/trades/{tradeId}`.
- **Signals**: Signals are global. Users can read all signals.

## 2. The Dirty Dozen (Vulnerability Test Payloads)

1. **Identity Spoofing**: User A attempts to read User B's profile at `users/UserB`.
2. **Identity Spoofing (Write)**: User A attempts to update User B's `balance` at `users/UserB`.
3. **Privilege Escalation**: User A attempts to set `isAdmin: true` on their own profile.
4. **Foreign Trade Injection**: User A attempts to write a trade document into User B's subcollection `users/UserB/trades/trade1`.
5. **Trade Data Poisoning**: User A attempts to write a trade with `pnl: 1000000` without a corresponding `exitPrice`.
6. **Signal Tampering**: User A attempts to delete a global signal at `signals/signal1`.
7. **Signal Creation Spam**: User A attempts to create a signal with `confidence: 9999`.
8. **Invalid ID Poisoning**: User A attempts to create a document with a 2KB string as an ID.
9. **Update Gap (Immutable Fields)**: User A attempts to change the `timestamp` of an existing trade.
10. **Shadow Field Injection**: User A attempts to add a `verified: true` field to a trade document that doesn't support it.
11. **Negative Balance**: User A attempts to set `balance: -100` in their profile.
12. **Unauthorized List Query**: User A attempts to list all trades globally across all users.

## 3. Test Runner Configuration
Tests will verify that all above payloads result in `PERMISSION_DENIED`.
