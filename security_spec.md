# ClockMind Cloud Sync — Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: Every document under `/users/{userId}` (profile, maps, sheets, projects) is readable and writable **only** when `request.auth != null && request.auth.uid == userId`.
2. **Verified Email for Writes**: All `create`, `update`, and `delete` operations require `request.auth.token.email_verified == true`.
3. **Immutable Identity & Timestamps**: `uid`, `ownerId`, `mapId`, `projectId`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
4. **Master Gate on Subcollections**: A sheet at `/users/{userId}/maps/{mapId}/sheets/{sheetId}` cannot be created or updated unless the parent map document exists and belongs to `request.auth.uid`.
5. **No Shadow Fields**: Strict `hasAll` + `hasOnly` validation on every create, and `affectedKeys().hasOnly(...)` on every update.
6. **Bounded Storage & Path Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings and arrays have explicit upper size bounds (`nodes <= 1500`, `texts <= 200`, `docIds <= 500`).
7. **PII Isolation**: User `email` is stored exclusively inside `/users/{userId}` and only readable by the owner.

## 2. "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. **Cross-user profile read**: User B runs `GET /users/userA`.
2. **Unverified email write**: User A (`email_verified: false`) runs `CREATE /users/userA/projects/p1`.
3. **Identity spoofing**: User A creates `/users/userA/maps/m1` with `ownerId: "userB"`.
4. **Shadow field injection**: User A creates `/users/userA/projects/p1` with extra field `isAdmin: true`.
5. **ID poisoning**: User A creates `/users/userA/maps/<200-char-invalid-id!@#>` with invalid characters.
6. **Client-forged timestamp**: User A creates `/users/userA/maps/m1` with `createdAt: "2020-01-01T00:00:00Z"`.
7. **Owner mutation on update**: User A updates `/users/userA/projects/p1` changing `ownerId` to `"userB"`.
8. **CreatedAt tampering**: User A updates `/users/userA/maps/m1` changing `createdAt`.
9. **Orphaned sheet write**: User A creates `/users/userA/maps/nonexistent/sheets/s0` without a parent map document.
10. **Oversized list poisoning**: User A updates `/users/userA/projects/p1` with `docIds` containing 501 items.
11. **Invalid enum injection**: User A creates `/users/userA/maps/m1` with `layout: "invalid_mode"`.
12. **Cross-user list query**: User B runs `LIST /users/userA/maps` expecting access to User A's maps.

## 3. Verification
All rules are validated with `@firebase/eslint-plugin-security-rules` before copying from `DRAFT_firestore.rules` to `firestore.rules` and deploying via `DeployRules`.
