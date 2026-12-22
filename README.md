<<<<<<< HEAD
# AI_website_builder
=======
# SiteBuilder AI – Full-Stack AI Website Builder

Generate complete, responsive websites from a text prompt. Built with the **MERN stack** (MongoDB, Express, React, Node.js) and **OpenRouter** AI models. Based on GreatStack's *Build a Full Stack AI Website Builder with MERN Stack* tutorial.

## Features

- 🔐 Email/password authentication (JWT in httpOnly cookie)
- ✨ Prompt → AI prompt enhancement → full HTML + Tailwind website
- 📡 Real-time generation progress (chat updates + progress loader)
- 💬 Chat-based revisions
- 🖱️ Click-to-edit: select any element in the preview and change text, Tailwind classes, spacing, colors
- 🕓 Version history with preview & rollback
- 📱 Desktop / tablet / mobile preview
- ⬇️ Download as HTML, 🌍 publish to the community gallery
- 🪙 Credit system (2 free credits for new users, 1 credit per generation/revision) + optional Stripe checkout to buy more

## Project structure

```
website_builder/
├── client/   React + Vite + Tailwind CSS v4
└── server/   Express 5 + Mongoose + OpenRouter + Stripe
```

## Setup

1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. Create `server/.env` from `server/.env.example` and fill in:
   - `MONGODB_URI` – MongoDB Atlas connection string
   - `JWT_SECRET` – any long random string
   - `OPENROUTER_API_KEY` – from https://openrouter.ai/keys
   - `OPENROUTER_MODEL` – comma-separated fallback list. Default: `z-ai/glm-5.3:free,deepseek/deepseek-v4-flash` (free model first, cheap DeepSeek V4 Flash when the free one is rate-limited)
   - `STRIPE_SECRET_KEY` – Stripe secret key (`sk_test_...` or `sk_live_...`) to enable credit purchases
   - `STRIPE_WEBHOOK_SECRET` – optional (`whsec_...`) for production Stripe webhooks (`/api/stripe/webhook`)
3. Run both apps:
   ```bash
   npm run dev
   ```
   - Client: http://localhost:5173
   - API: http://localhost:4000

## API overview

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` · `/login` · `/logout` | Auth |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/projects` | List / create (starts AI generation) |
| GET/PATCH/DELETE | `/api/projects/:id` | Get / rename & publish / delete |
| POST | `/api/projects/:id/revision` | AI revision |
| POST | `/api/projects/:id/rollback/:versionId` | Roll back |
| PUT | `/api/projects/:id/code` | Save manual edits |
| GET | `/api/community` · `/api/community/:id` | Published sites |
| GET | `/api/user/plans` · `/transactions` | Plans, costs & billing history |
| POST | `/api/user/purchase` · `/purchase/verify` | Stripe checkout & verification |
| POST | `/api/stripe/webhook` | Optional Stripe webhook handler |

## Deployment notes

- Set `NODE_ENV=production` and `CLIENT_URL=<your frontend url>` on the server (cookies become `secure; SameSite=None`).
- Set `VITE_API_URL=<your api url>` when building the client if the API is on a different domain.
>>>>>>> 5f065e7 (final)
