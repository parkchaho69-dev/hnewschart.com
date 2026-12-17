# Security Specification & Adversarial Test Plan

## 1. Data Invariants
1. **Default-Deny Global Safety Net**: All unmatched document paths deny `read` and `write`.
2. **Verified Email Identity**: All user reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation (`/subscriptions/{userId}`)**: Subscription records contain user email addresses (PII) and may only be read (`get`/`list`), updated, or deleted by the owning user (`request.auth.uid == userId && resource.data.uid == request.auth.uid`) or a verified admin (`a01063521475@gmail.com` with `email_verified == true` or `/admins/{uid}`).
4. **Master Gate Parent Integrity (`/users/{userId}/bookmarks/{articleId}`, `/users/{userId}/watchlist/{keywordId}`)**: Child `create` verifies via `exists`/`get` or `existsAfter`/`getAfter` that parent `/users/{userId}` exists (or is created in the same atomic `writeBatch`) and belongs to `request.auth.uid`, while `get`/`list`/`delete` enforce `isOwner(userId)` and `resource.data.uid == request.auth.uid` directly without redundant parent rule reads.
5. **Strict Key & Size Enforcement**: Every entity checks exact allowed/required keys (`hasAll` + `hasOnly`), string length bounds, ID regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars), bounded arrays (`content.size() <= 10`), and `request.time` server timestamps.
6. **Immutable Fields**: `uid`, `email`, and `createdAt` cannot be modified after creation.
7. **Admin Privilege Protection**: Client writes to `/admins/{adminId}` are unconditionally denied (`allow create, update, delete: if false`), and unpublished `site_ads`/`upload_slots` drafts remain hidden from non-admins.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing (`/subscriptions/{victimUid}`)**: Authenticated attacker sets `uid` to victim UID or writes to another user's `{userId}` path -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof (`/subscriptions/{userId}`)**: User token has `email: "a01063521475@gmail.com"` with `email_verified: false` attempting admin list/get -> `PERMISSION_DENIED`.
3. **Shadow / Ghost Field Injection (`/subscriptions/{userId}`)**: Payload adds `{ isAdmin: true, role: "admin" }` during create or update -> `PERMISSION_DENIED`.
4. **ID Poisoning (`/users/{userId}/bookmarks/{1500_char_id}`)**: Oversized or invalid-character document ID (`../admin`, 1500 chars) -> `PERMISSION_DENIED`.
5. **PII Blanket Get (`/subscriptions/{otherUserId}`)**: Non-admin signed-in user tries to read another subscriber's document -> `PERMISSION_DENIED`.
6. **Unauthorized List Scraping (`/subscriptions`)**: Non-admin signed-in user executes unfiltered collection `list` query -> `PERMISSION_DENIED`.
7. **Immortal Field Mutation (`/subscriptions/{userId}` update)**: Owner tries to alter `email` or `createdAt` alongside `category` -> `PERMISSION_DENIED`.
8. **Temporal Forgery (`/subscriptions/{userId}` create)**: Client supplies a backdated timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Array Exhaustion / Type Poisoning (`/users/{userId}/bookmarks/{id}`)**: `content` has 50 items or first item is a number/object -> `PERMISSION_DENIED`.
10. **Orphaned Subcollection Write (`/users/{userId}/bookmarks/{id}`)**: Writing a bookmark when parent `/users/{userId}` does not exist -> `PERMISSION_DENIED`.
11. **Admin Self-Assignment (`/admins/{uid}`)**: Authenticated user tries `create` or `update` on `/admins/{uid}` -> `PERMISSION_DENIED`.
12. **Value & URL Scheme Poisoning (`/users/{userId}/bookmarks/{id}`)**: `url: "javascript:alert(1)"` or invalid `category: "루머"` or 10KB `title` -> `PERMISSION_DENIED`.
13. **Upload Slot Boundary & IP Bypass (`/upload_slots/slot_21` or `rightsConfirmed: false`)**: Writing outside slots 1-20, setting `rightsConfirmed: false`, or non-admin write/draft list -> `PERMISSION_DENIED`.
