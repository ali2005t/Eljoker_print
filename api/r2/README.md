# Cloudflare R2 integration

This folder contains Vercel Node serverless endpoints for private R2 storage.

## Required server-side environment variables

- R2_ACCOUNT_ID
- R2_BUCKET_NAME
- R2_ENDPOINT
- R2_ACCESS_KEY_ID
- R2_SECRET_ACCESS_KEY
- Firebase Auth configuration is imported from the existing firebase-applet-config.json; no extra Firebase env variable is required.

Never prefix these values with VITE_.

## Endpoints

- POST /api/r2/upload — accepts { purpose, imageDataUrl }. All uploads require a verified Firebase admin/developer bearer token. Product, banner, and section assets are stored under public/; order-design and order-receipt assets are stored under private/.
- GET /api/r2/image?key=... — public/ keys are served via a short-lived signed redirect.
- POST /api/r2/sign-read — returns short-lived signed URLs for private order attachments after admin verification.
- POST /api/r2/read-data — returns a private image as a data URL for the existing receipt-verification flow; admin-only.

The Orders tab includes a one-time migration action for existing product/banner/section images and order attachments. Legacy Base64 values are cleared only after each R2 upload succeeds and the Firestore reference update is accepted.

The bucket stays private. Do not enable bucket-wide public access or a public development URL.
