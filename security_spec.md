# Security Specification

## 1. Data Invariants
- A user can only write to their own `/users/{userId}` and subcollections.
- `/users/{userId}/private/info` can only be read by the owner.
- `/users/{userId}` can be read by anyone for the leaderboard.
- `/users/{userId}/scans/{scanId}` can only be read and written by the owner.
- System fields like `createdAt` cannot be modified after creation. `updatedAt` must equal `request.time`.

## 2. Dirty Dozen Payloads
1. User creates profile for another userId (Identity Spoofing).
2. User updates someone else's public profile (State Tampering).
3. User reads someone else's private info (PII Leak).
4. User adds extra ghost fields to public profile (Schema Bypass).
5. User provides invalid type for `bestScore` (String instead of Number).
6. User modifies `createdAt` on update (Timestamp Tampering).
7. User creates scan with missing required fields (Schema Bypass).
8. User creates scan with strings exceeding max length (Denial of Wallet).
9. User updates scan without `isValidScan` wrap (Update Gap).
10. Unauthenticated user requests global list of users. (Allowed because leaderboard is public, but handled carefully).
11. User sets `isPremium` on another user.
12. User updates scan without updating `updatedAt`.

## 3. Test Runner
Will be implemented in `firestore.rules.test.ts`.
