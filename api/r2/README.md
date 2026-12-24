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

- POST /api/r2/upload — accepts { purpose, imageDataUrl }. Public asset purposes (product, banner, section) require a verified Firebase admin/developer bearer token. Order attachments (order-design, order-receipt) are stored under private/ and are not publicly readable.
- GET /api/r2/image?key=... — public/ keys are served via a short-lived signed redirect. private/ keys require a verified admin/developer bearer token.

The bucket stays private. Do not enable bucket-wide public access or a public development URL.
