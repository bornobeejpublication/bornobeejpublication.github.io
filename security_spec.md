# Security Specification — বর্ণবীজ প্রকাশনী

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false;`).
2. **Writer-Book Referential Integrity**: Every `/books/{bookId}` document created or updated MUST reference an existing `/writers/{writerId}` document via `exists()`.
3. **Role-Based Catalog & CMS Mutations**: Verified primary admin (`bornobijwebsite@gmail.com`) and `/accessRoles` `admin` entries hold full CRUD on `/writers`, `/books`, `/siteInfo/main`, `/siteInfo/content`, and `/accessRoles`. Verified `moderator` entries may create/update `/writers` and `/books` and save private bookmarks, but cannot delete catalog records, edit `/siteInfo/*`, or manage `/accessRoles`.
4. **Public Catalog Scoping**: `allow list` on `/writers` and `/books` strictly enforces `resource.data.isPublic == true || isStaff()`, preventing unpublished drafts from ever leaking via unfiltered queries.
5. **Private Bookmark Isolation**: `/users/{userId}/bookmarks/{bookId}` can ONLY be read, listed, created, or deleted by `userId == request.auth.uid` with `email_verified == true` and `isStaff()`. List queries explicitly enforce `resource.data.userId == request.auth.uid`.
6. **Temporal & Immutable Integrity**: `createdAt` and `createdBy` cannot be altered after creation; `createdAt` on create and `updatedAt` on update must equal `request.time`.
7. **Strict Keys & Volumetric Limits**: Every write runs `isValid[Entity]()` (including `isValidSiteContent` for `/siteInfo/content`) checking `hasAll`, `hasOnly`, exact types, regex patterns (`https://`, `http://`, `/assets/.*`, hex colors), and `.size()` limits synced with `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Book Create** (`POST /books/b1` with `auth: null`): Denied by `isAdmin()`.
2. **Unverified Admin Email Spoof** (`auth: { email: 'bornobijwebsite@gmail.com', email_verified: false }`): Denied by `email_verified == true`.
3. **Non-Admin User Modifying Book** (`auth: { uid: 'reader1', email: 'reader@example.com', email_verified: true }`): Denied by `isAdmin()`.
4. **Shadow Field Injection on Book Create** (valid book fields + `isFeatured: true`): Denied by `data.keys().hasOnly(...)`.
5. **Orphaned Book Reference** (`writerId: 'nonexistent-writer'`): Denied by `exists(/databases/$(database)/documents/writers/$(incoming().writerId))`.
6. **ID Poisoning on Book Create** (`bookId` length 200 or containing `$`/` `): Denied by `isValidId(bookId)`.
7. **Value Poisoning on Book Color** (`color: 'red; background:url(x)'`): Denied by regex `^#[0-9a-fA-F]{6}$`.
8. **Oversized Book Synopsis** (`about` string length 5000 > 2000): Denied by `data.about.size() <= 2000`.
9. **Client Timestamp Forgery** (`createdAt: new Date('2020-01-01')`): Denied by `incoming().createdAt == request.time`.
10. **Cross-User Bookmark Read** (`reader2` reading `/users/reader1/bookmarks/b1`): Denied by `isOwner(userId)`.
11. **Bookmark Identity Spoofing** (`reader1` creating bookmark with `userId: 'reader2'`): Denied by `incoming().userId == request.auth.uid`.
12. **Self-Assigned Admin Escalation** (`reader1` writing `/admins/reader1`): Denied by default-deny / `isAdmin()` restriction (only bootstrapped admin can manage `/admins`).

## 3. Red Team Audit Summary
- **Identity Spoofing**: Closed via `request.auth.uid == incoming().createdBy` / `userId` and `email_verified == true`.
- **State Shortcutting / Shadow Updates**: Closed via `hasAll` + `hasOnly` in validation helpers and `affectedKeys().hasOnly(...)` in action-based updates.
- **Resource Poisoning**: Closed via `isValidId()` on single-doc paths and `.size()` limits on every string.
- **PII Isolation**: User bookmarks live strictly under `/users/{userId}/bookmarks/{bookId}` restricted to the owner; `/siteInfo/main` stores only public publisher contact details.
- **Query Trust Test**: Both public catalog lists and private bookmark lists enforce `resource.data` checks directly in Firestore rules.
