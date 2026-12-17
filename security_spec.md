# Fursat Security Specification (Payload-First Security TDD)

## 1. Data Invariants
1. **Unguessable Plan Isolation**: `/plans` cannot be listed (`allow list: if false`). Only callers holding a valid `planId` (`^[a-z0-9]{8,16}$`) can `get` a specific plan.
2. **Immutable Schedule Geometry**: Once a plan is created (`start`, `days`, `a`, `b`, `id`, `v`, `createdAt`, `creatorToken`), those fields cannot be modified, preventing slot-bitmask misalignment or tampering.
3. **Orphan Prevention (Master Gate)**: A participant document under `/plans/{planId}/participants/{participantId}` can only be created or updated if the parent `/plans/{planId}` document exists.
4. **Zero-Leak Device Ownership**: `participantKeys/{participantId}` stores `ownerKey` with `allow read: if false`. Public `participants` reads never expose `ownerKey`. Updating a participant requires an atomic batch touching `participantKeys/{participantId}` with matching `ownerKey` and `request.time`.
5. **Strict Schema & Size Bounds**: Every string (`title`, `name`, `mask`, `theme`, `creatorToken`, `ownerKey`) and integer (`v`, `days`, `a`, `b`, `u`) is strictly type-checked and size-bounded to prevent Denial-of-Wallet and shadow-field injection.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Must Return PERMISSION_DENIED)
1. **Collection Enumeration (`list` on `/plans`)**: `getDocs(collection(db, 'plans'))` -> Blocked by `allow list: if false`.
2. **Shadow Field Injection on Plan Create**: `{ ..., isAdmin: true }` -> Blocked by `data.keys().hasOnly([...])`.
3. **ID Poisoning**: Plan or participant ID containing `../` or 1,500-char string -> Blocked by `isValidPlanId` / `isValidParticipantId`.
4. **Schedule Tampering on Plan Update**: Updating `days`, `a`, `b`, or `start` after creation -> Blocked by immutability checks and `affectedKeys().hasOnly(['title', 'theme', 'updatedAt'])`.
5. **Unauthorized Plan Update**: Updating `title` or `theme` with a forged/wrong `creatorToken` -> Blocked by `incoming().creatorToken == existing().creatorToken`.
6. **Orphaned Participant Injection**: Creating a participant under a non-existent `planId` -> Blocked by `exists(/databases/$(database)/documents/plans/$(planId))`.
7. **Unauthorized Participant Overwrite**: Updating another user's `participants/{participantId}` without updating `participantKeys/{participantId}` with matching `ownerKey` -> Blocked by `getAfter(...)` + `participantKeys` `ownerKey` equality check.
8. **Reading Private `ownerKey`**: `getDoc(doc(db, 'plans/abc12345/participantKeys/p1'))` -> Blocked by `allow read: if false`.
9. **Denial-of-Wallet Oversized Title/Mask**: `title` > 60 chars or `mask` > 64 chars -> Blocked by `.size()` checks.
10. **Invalid 24/7 Bounds**: `a: -1`, `b: 25`, `a: 18, b: 12`, or `days: 8` -> Blocked by `a >= 0 && a <= 23 && b >= 1 && b <= 24 && a < b` and `days >= 1 && days <= 7`.
11. **Client Timestamp Forgery**: `createdAt` or `updatedAt` set to a forged past/future timestamp -> Blocked by `== request.time`.
12. **Type Confusion / NoSQL Operator Injection**: Passing a map `{"$gt": ""}` as `name` or `mask` -> Blocked by `is string` and regex `matches(...)` checks.
