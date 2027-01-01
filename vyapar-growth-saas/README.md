# Vyapar Growth SaaS

Multi-tenant SaaS for Indian e-commerce sellers (Flipkart, Meesho & D2C).

## Setup
1. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `NEXTAUTH_SECRET`, `ENCRYPTION_KEY`, and Razorpay/Shopify keys.
2. Install dependencies: `npm install`
3. Push Prisma schema: `npx prisma db push`
4. Run tests: `npm test`
5. Build & start: `npm run build && npm start`

## Deployment (Vercel + Neon/Supabase)
- Connect this repository to **Vercel**.
- Provision a **Neon** or **Supabase** PostgreSQL database and set `DATABASE_URL` in Vercel Environment Variables.
- Add `RAZORPAY_WEBHOOK_SECRET` and `SHOPIFY_WEBHOOK_SECRET` for live webhook verification.
