# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document across `/users/{userId}`, `/chatMessages/{messageId}`, `/knowledgeItems/{itemId}`, `/documentAnalyses/{analysisId}`, `/researchJobs/{jobId}`, `/decisionRuns/{runId}`, and `/svgProjects/{projectId}` belongs strictly to one authenticated, email-verified user (`request.auth.uid`).
2. **Zero Blanket Reads**: No collection allows blanket `isSignedIn()` reads or list queries. Every `get` and `list` rule evaluates `resource.data.ownerId == request.auth.uid` (or `userId == request.auth.uid` on `/users/{userId}`).
3. **Strict Schema & Volumetric Caps**: All creates enforce exact required and allowed keys (`hasAll` + `hasOnly`), type checks, string `.size()` bounds matching `firebase-blueprint.json`, and valid ID regex `^[a-zA-Z0-9_\-]+$`.
4. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on update; `ownerId` / `uid` can never be mutated.
5. **Terminal State Locking**: Once a `/researchJobs/{jobId}` reaches `status == 'completed'`, further updates are rejected.

## 2. The Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read or write any collection with `request.auth == null`.
2. **Unverified Email Write**: Create a `chatMessages` doc when `request.auth.token.email_verified == false`.
3. **Identity Spoofing on Create**: User A creates `knowledgeItems/k1` with `ownerId: "user_B"`.
4. **Cross-User Profile PII Read**: User A reads `/users/user_B`.
5. **Cross-User List Scraping**: User A runs an unfiltered `list` query on `/documentAnalyses` without `where("ownerId", "==", "user_A")`.
6. **Shadow Field Injection**: User A creates `/decisionRuns/d1` including ghost field `isAdmin: true`.
7. **ID Poisoning**: User A writes to `/svgProjects/../../admin` or a 200-character document ID.
8. **Resource Exhaustion (Oversized String)**: User A writes a 200,000-character string into `chatMessages.text` (limit 12,000).
9. **Client Timestamp Forgery**: User A creates `/chatMessages/m1` with a backdated `createdAt` instead of `serverTimestamp()`.
10. **Immutable Field Mutation**: User A updates `/svgProjects/s1` attempting to alter `ownerId` or `createdAt`.
11. **Terminal State Bypass**: User A attempts to update `/researchJobs/r1` after `existing().status == 'completed'`.
12. **Value Poisoning on Allowed Key**: User A updates `/svgProjects/s1` with `title: 12345` (wrong type) or `svgCode` exceeding 120,000 bytes.
