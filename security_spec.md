# DARKSTUDIO AI — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every domain document (`channels`, `competitors`, `videos`, `ideas`, `scripts`, `thumbnails`, `projects`, `products`, `alerts`, `strategies`) MUST contain an immutable `ownerId` equal to `request.auth.uid`.
2. User profiles (`/users/{userId}`) contain PII (`email`) and are strictly readable and writable only by the owner (`request.auth.uid == userId`) or a verified platform admin (`marcellospropaganda@gmail.com` with `email_verified == true`).
3. Every write operation requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
4. Users cannot self-escalate their subscription `plan` during profile creation (must start as `'free'` unless admin) and cannot inject unknown shadow fields.
5. Every `allow list` rule explicitly enforces `resource.data.ownerId == request.auth.uid` (or `isAdmin()`) without calling `get()` or `exists()`.
6. Every timestamp (`createdAt` on create, `updatedAt` on create/update) is validated strictly against `request.time`.
7. Document IDs are validated via `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
8. Every string has an explicit `.size()` bound, and every array (`alternativeTitles`, `keywords`, `hashtags`) has an explicit `.size() <= MAX` bound plus element type verification on index 0.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/channels`** — `auth = null` -> DENIED.
2. **Unverified email write on `/ideas`** — `auth.token.email_verified = false` -> DENIED.
3. **Cross-tenant read (`get`) on `/users/{otherUid}`** — PII isolation breach -> DENIED.
4. **Cross-tenant list without owner filter on `/scripts`** — `resource.data.ownerId != auth.uid` -> DENIED.
5. **Identity spoofing on create (`/channels`)** — `ownerId: "victim_uid"` while signed in as `"attacker_uid"` -> DENIED.
6. **Shadow field injection on `/projects`** — extra key `isVerified: true` not in `hasOnly(...)` -> DENIED.
7. **Self-assigned plan escalation on `/users/{uid}`** — non-admin creating profile with `plan: "agency"` -> DENIED.
8. **Immutable field tampering on update (`/scripts`)** — modifying `ownerId` or `createdAt` -> DENIED.
9. **Client-forged timestamp on create (`/ideas`)** — `createdAt` != `request.time` -> DENIED.
10. **Document ID poisoning** — creating `/projects/../../bad$id` or 200-char ID -> DENIED.
11. **Oversized string / Denial-of-Wallet** — `title` > 220 chars on `/videos` -> DENIED.
12. **Array element poisoning** — `keywords: [12345]` (non-string) or `keywords.length > 30` on `/ideas` -> DENIED.
