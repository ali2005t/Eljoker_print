# Security Specification — Eljoker Print Admin & Orders

## Data Invariants
1. Only the bootstrapped verified admin (`lwlmho44@gmail.com` with `email_verified == true`) or UIDs present in `/admins/{uid}` may read/list/update/delete `/orders`, write `/products`, or write `/paymentMethods`.
2. Unauthenticated customers may only `create` orders in `/orders/{orderId}` with `status == 'new'`, `paymentStatus` in `['unpaid', 'pending_review']`, empty `adminNote`, exact schema keys, and server timestamps (`request.time`).
3. Customers can never `get`, `list`, `update`, or `delete` any order document containing PII (`customerName`, `customerPhone`, `address`).
4. Public `list` queries on `/products` and `/paymentMethods` strictly enforce `resource.data.active == true || isAdmin()`.
5. Every string field is bounded with explicit `.size()` limits synchronized verbatim with `firebase-blueprint.json`.
6. Every document ID path variable is guarded by `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars).

## Dirty Dozen Adversarial Payloads
1. Guest sends `GET /orders` to scrape customer phone numbers -> DENIED (`isAdmin()`).
2. Guest sends `CREATE /orders/bad_id` with `status: 'completed'` -> DENIED (`status == 'new'`).
3. Guest sends `CREATE /orders/ok1` with shadow field `isPaidOverride: true` -> DENIED (`hasOnly`).
4. Guest sends `CREATE /orders/ok2` with spoofed `createdAt: 2020-01-01` -> DENIED (`== request.time`).
5. Guest sends `CREATE /orders/ok3` with `adminNote: 'approved'` -> DENIED (`adminNote == ''`).
6. Spoofed token `{ email: 'lwlmho44@gmail.com', email_verified: false }` writes `/products/x` -> DENIED (`email_verified == true`).
7. Non-admin signed-in user writes `/admins/{uid}` to escalate privilege -> DENIED (`isBootstrappedAdmin()`).
8. Non-admin signed-in user sends `CREATE /products/p1` -> DENIED (`isAdmin()`).
9. Non-admin signed-in user sends `UPDATE /paymentMethods/cod` to hijack Vodafone Cash number -> DENIED (`isAdmin()`).
10. Attacker sends `CREATE /orders/ok4` with 1MB `notes` string -> DENIED (`notes.size() <= 600`).
11. Attacker sends `CREATE /orders/ok5` with `quantityCount: -50` -> DENIED (`>= 1`).
12. Admin updates `/orders/ok1` trying to mutate immutable `createdAt` or `orderCode` -> DENIED (`affectedKeys().hasOnly` + immutability check).
