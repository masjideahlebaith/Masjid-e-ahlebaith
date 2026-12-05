# Firestore Security Specification — Masjid-E-Ahle Bait

## 1. Data Invariants
1. Public website visitors can read (`get`, `list`) `/prayers/{prayerId}`, `/leadership/{memberId}`, and `/siteSettings/{settingId}` so daily timings, multiple Jamaats, Imam/Moazzin profiles, and Masjid contact links render without login.
2. Only verified authenticated admins (`mushahidsaifee5@gmail.com` with `email_verified == true`, or users with an existing `/admins/{request.auth.uid}` document and verified email) can create, update, or delete prayers, leadership profiles, site settings, or admin records.
3. `/admins/{adminUid}` contains committee emails and roles and is strictly locked down (`allow read, write: if isAdmin()`) to prevent PII exposure and self-promotion.
4. Every write enforces strict schema keys (`hasAll` + `hasOnly`), string `.size()` bounds matching `firebase-blueprint.json`, valid document IDs (`^[a-zA-Z0-9_-]+$`), bounded `jamaats` arrays (1–6 structured entries), `updatedBy == request.auth.uid` / `addedBy == request.auth.uid`, and server timestamps (`request.time`).
5. `/test/connection` allows read-only `get` for startup connectivity diagnostics (`testConnection()`); all writes are denied.

## 2. Adversarial "Dirty Dozen" Payloads
1. Unauthenticated write to `/prayers/fajr` -> `PERMISSION_DENIED`
2. Authenticated non-admin user updating `/prayers/fajr` -> `PERMISSION_DENIED`
3. Spoofed admin email with `email_verified: false` attempting write -> `PERMISSION_DENIED`
4. Self-assignment attack: non-admin creating `/admins/<ownUid>` -> `PERMISSION_DENIED`
5. Shadow field injection (`isSuperAdmin: true`) on `/prayers/jummah` -> `PERMISSION_DENIED`
6. Oversized string (`name` > 60 chars or `bio` > 400 chars) -> `PERMISSION_DENIED`
7. Oversized `jamaats` array (> 6 items) or empty `jamaats` array (`[]`) -> `PERMISSION_DENIED`
8. Malformed `jamaats[0]` element (missing `label`/`time` or non-map string) -> `PERMISSION_DENIED`
9. Client-spoofed `updatedBy` UID not matching `request.auth.uid` -> `PERMISSION_DENIED`
10. Client-spoofed `updatedAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`
11. Poisoned document ID (`fajr$bad` or >128 chars) on write/get -> `PERMISSION_DENIED`
12. Unauthenticated or non-admin read/list on `/admins` -> `PERMISSION_DENIED`
