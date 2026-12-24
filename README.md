# KrishiHaat

Farm-to-home harvest pre-order platform. Verified farmer groups sell an upcoming harvest directly to city buyers before it is picked.

## Purpose
Produce often passes through several middlemen before reaching a city buyer. With pre-orders, farmers know the demand and get paid before harvest, and buyers get traceable produce from the source.

## Links
- **Live site:** https://krishihaat-client-rouge.vercel.app
- **Client repository:** https://github.com/Jannatulakiba/krishihaat-client
- **Server repository:** https://github.com/Jannatulakiba/krishihaat-server

## Test Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@krishihaat.com | `ADD_PASSWORD` |
| Operator (verified) | jannatulakiba70023@gmail.com | `ADD_PASSWORD` |
| User (buyer) | kaberinnahar29@gmail.com | `ADD_PASSWORD` |

## Key Features
- Role-based access for Buyer, Operator and Admin
- Email/password and Google login (BetterAuth), JWT-protected API
- Admin: crop management, operator verification, users, batches, transactions and analytics
- Operator: harvest batches, buyer list and batch status updates
- Buyer: pre-orders with SSLCommerz (sandbox) payment, order and payment history
- Server-side search, filter, sort and pagination
- Atomic stock update to prevent overselling

## AI Feature: Harvest Assistant
A Google Gemini chatbot for logged-in users. It reads the currently open batches from the database and recommends matching ones with price, district, harvest date and link. The API key stays on the server.

## Tech Stack
Next.js (App Router), TypeScript, Tailwind CSS, daisyUI, Express, MongoDB, Mongoose, BetterAuth, SSLCommerz, Google Gemini.

## npm Packages
**Client:** next, react, react-dom, better-auth, mongodb, motion, recharts, sonner, lucide-react, tailwindcss, @tailwindcss/postcss, daisyui, typescript

**Server:** express, mongoose, cors, jose, sslcommerz-lts, @google/genai, typescript, tsx

## Run Locally

### Server
```bash
git clone https://github.com/Jannatulakiba/krishihaat-server
cd krishihaat-server
npm install
npm run dev
```
Create `.env`:
```
PORT=5000
MONGODB_URI=
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
SSL_STORE_ID=
SSL_STORE_PASSWORD=
GEMINI_API_KEY=
GEMINI_MODEL=
SEED_PASSWORD=
```
Optional sample data: `npm run seed`

### Client
```bash
git clone https://github.com/Jannatulakiba/krishihaat-client
cd krishihaat-client
npm install
npm run dev
```
Create `.env.local`:
```
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_IMGBB_KEY=
MONGODB_URI=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```
