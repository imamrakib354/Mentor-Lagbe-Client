# MentorLagbe — Client

MentorLagbe is a tuition marketplace for students and tutors in Bangladesh. Students find and apply to tuition batches, tutors publish listings and manage applicants, and administrators moderate the platform. Students and tutors can buy a one-time **Pro** plan with Stripe.

This repository is the **Next.js frontend**. It also runs authentication (Better Auth), image uploads and Stripe Checkout. Marketplace data comes from a separate **Express API**, so you need both repositories to run the app.

| Resource | Link |
| --- | --- |
| Live application | <https://mentor-lagbe-client-one.vercel.app> |
| Client repository (this one) | <https://github.com/imamrakib354/Mentor-Lagbe-Client> |
| Server repository | <https://github.com/imamrakib354/Mentor-Lagbe-Server> |
| Deployed API | <https://mentor-lagbe-server-delta.vercel.app> |

![MentorLagbe homepage](./public/preview/HomePage.png)

## Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Local Installation](#local-installation)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Authentication and Authorization](#authentication-and-authorization)
- [Route Handlers](#route-handlers)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)
- [Screenshots](#screenshots)
- [Author and License](#author-and-license)

## Features

**Students** can:

- Search and filter tuitions by subject, class level and mode.
- Apply to a batch time and track or cancel applications.
- Bookmark listings.
- Rate and review a tuition after being accepted.

**Tutors** can:

- Post tuitions with fees, schedule, batch times and a banner image (upload or URL).
- Edit, deactivate or delete their listings.
- Accept or reject applicants.

**Admins** can:

- Approve or reject listings before they go public.
- Change user roles and suspend or reactivate accounts.
- View payment transactions.

**Everyone** gets:

- Email/password sign-up as a student or tutor.
- Optional Google sign-in, with a one-time role choice.
- A shared profile page, light and dark themes, and one-time Stripe payments for Student Pro ($10) and Tutor Pro ($15).

On the free plan, a student is asked to upgrade after five applications and a tutor after two listings. These limits are checked in the client only.

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions), React 19, TypeScript 5 |
| Styling and UI | Tailwind CSS 4, shadcn/ui on Base UI, Lucide icons, `motion`, Recharts, React Toastify, `next-themes` |
| Authentication | Better Auth (MongoDB adapter, `admin` and `jwt` plugins) |
| Database | MongoDB (`MentorLagbeDB`, shared with the API) |
| API | Express 5 ([server repository](https://github.com/imamrakib354/Mentor-Lagbe-Server)) |
| Services | Stripe Checkout, ImgBB, Google OAuth (optional) |
| Tooling | npm, ESLint 9, Prettier 3 |
| Deployment | Vercel |
| Testing | No automated tests |

## Local Installation

You will run two processes: this client on **port 3000** and the API on **port 5000**. Both connect to the same MongoDB database. The API checks sign-ins against this client, so both must be running for signed-in features.

### Prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js 22.13+** | Node 22 LTS or 24 LTS recommended. Several installed packages (`cn`, `kysely`, `eslint-visitor-keys`) need Node ≥ 22.13, so Node 20 is **not** supported even though Next.js allows it. |
| npm | Lockfiles are committed. |
| Git | — |
| MongoDB Atlas cluster | Free tier is fine. Better Auth uses transactions, so a **replica set** is required. Atlas clusters are replica sets; a plain local `mongod` is not (see [Using a local MongoDB](#using-a-local-mongodb)). |
| Stripe account (test mode) | A secret key is needed to **build** the client and to **start** the API, even if you don't test payments. |
| ImgBB / Google Cloud | Optional: only for image uploads and Google sign-in. |

### 1. Clone both repositories

```bash
git clone https://github.com/imamrakib354/Mentor-Lagbe-Client.git
git clone https://github.com/imamrakib354/Mentor-Lagbe-Server.git
```

### 2. Install dependencies

```bash
cd Mentor-Lagbe-Client
npm install
cd ../Mentor-Lagbe-Server
npm install
cd ..
```

### 3. Create a MongoDB Atlas cluster

1. Create a cluster and a database user (**Database Access**).
2. Allow your IP address (**Network Access**).
3. Copy the connection string from **Connect → Drivers**. Databases and collections are created automatically.

### 4. Configure the API

Follow steps 2–3 of the [server README](https://github.com/imamrakib354/Mentor-Lagbe-Server#local-installation). In short:

```bash
cd Mentor-Lagbe-Server
cp .env.example .env
```

Set `DB_USER`, `DB_PASSWORD`, `BETTER_AUTH_URL=http://localhost:3000` and `STRIPE_SECRET_KEY`.

> **Important:** the server's `config/db.js` currently hard-codes the original author's Atlas cluster host. Edit it to point to **your** cluster, as described in the server README. Without this change, the API cannot connect to your database.

### 5. Configure the client

```bash
cd ../Mentor-Lagbe-Client
cp .env.example .env.local
```

Fill in at least the values marked **startup** or **build** in [Environment Variables](#environment-variables). Generate the auth secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Use the **same** cluster in `MONGODB_URI` as the server, the same `BETTER_AUTH_URL`, and the same Stripe key and Price IDs.

### 6. Start both applications

Terminal 1, the API:

```bash
cd Mentor-Lagbe-Server
node index.js
# You successfully connected to MongoDB!
# Server is running at http://localhost:5000
```

Terminal 2, the client:

```bash
cd Mentor-Lagbe-Client
npm run dev
```

Open **<http://localhost:3000>** and sign up as a student or tutor. Use `localhost`, not `127.0.0.1`: only `http://localhost:3000` is accepted as a non-HTTPS origin.

### 7. Create an admin (optional)

The sign-up form never creates admins. Sign up, then in Atlas (**Browse Collections → MentorLagbeDB → user**) set that user's `role` to `"admin"`. Sign out and back in.

### Optional services

- **ImgBB:** get a key at <https://api.imgbb.com/> and set `IMGBB_API_KEY`. Without it, tutors can still paste an image URL.
- **Google sign-in:** create an OAuth client (Web application) in Google Cloud Console, add the redirect URI `http://localhost:3000/api/auth/callback/google`, and set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- **Stripe payments:** in test mode, create two products with **one-time** USD prices (Student Pro $10, Tutor Pro $15). Put the Price IDs and secret key in **both** apps. No webhook is needed.

### Using a local MongoDB

A local `mongod` works only as a single-node replica set. Otherwise sign-up fails with `Transaction numbers are only allowed on a replica set member or mongos`.

```bash
mongod --replSet rs0 --dbpath <data-folder>
mongosh --eval "rs.initiate()"
```

Then set `MONGODB_URI=mongodb://127.0.0.1:27017/`. The API cannot use a local database until its hard-coded Atlas connection string is replaced (see step 4).

## Environment Variables

Next.js loads `.env.local` (git-ignored). Copy [`.env.example`](.env.example) and restart `npm run dev` after changes.

| Variable | Needed for | Description | Example |
| --- | --- | --- | --- |
| `MONGODB_URI` | **Startup** | MongoDB connection string (replica set) | `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/` |
| `BETTER_AUTH_URL` | **Startup** | This app's origin; JWT issuer and audience. Must match the API. | `http://localhost:3000` |
| `BETTER_AUTH_SECRET` | **Startup** | Random secret for Better Auth | 32+ random bytes, base64 |
| `NEXT_PUBLIC_API_BASE_URL` | API calls | Express API URL, no trailing slash. Defaults to `http://localhost:5000`. Public. | `http://localhost:5000` |
| `STRIPE_SECRET_KEY` | **Build**; checkout | `npm run build` fails without it. Any non-empty value builds; a real test key is needed for checkout. | `sk_test_...` |
| `STRIPE_STUDENT_PRICE_ID` | Checkout | One-time USD price; same as the API | `price_...` |
| `STRIPE_TUTOR_PRICE_ID` | Checkout | One-time USD price; same as the API | `price_...` |
| `IMGBB_API_KEY` | Image upload | ImgBB API key | — |
| `GOOGLE_CLIENT_ID` | Google sign-in | Google OAuth client ID; enabled only when both are set | `….apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Google sign-in | Google OAuth client secret | — |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Optional | Comma-separated exact origins for auth and checkout. HTTPS only, except `http://localhost:3000`. Defaults are in `lib/origins.ts`. | `http://localhost:3000` |

**Startup** variables are needed for the app to work at all. `npm run dev` starts without Stripe, ImgBB and Google; only those features fail. Only `NEXT_PUBLIC_API_BASE_URL` reaches the browser; keep every other value server-side.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Development server at <http://localhost:3000> |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (Next.js core-web-vitals and TypeScript rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run format` | Prettier on all `.ts`/`.tsx` files |

## Architecture

```text
Browser ──▶ Next.js client :3000 ──────────────▶ MongoDB (MentorLagbeDB)
              │  /api/auth/*   Better Auth            ▲
              │  /api/upload-image ──▶ ImgBB           │
              │  /api/checkout_sessions ──▶ Stripe     │
              │                                        │
              └─ Server Actions ── Bearer JWT ──▶ Express API :5000
                                                   │ verifies JWT via :3000/api/auth/jwks
                                                   └──▶ Stripe (payment verification)
```

1. Better Auth stores users and sessions in MongoDB.
2. Server Actions in `lib/actions/` get a JWT from Better Auth and call the API with it.
3. The API checks the JWT against this app's JWKS endpoint, then applies role and ownership rules.
4. After Stripe Checkout, `/pricing/success` asks the API to verify the payment and turn on `premium`.

## Project Structure

```text
app/
  (website)/          Public pages: home, about, tuitions, tuition details, pricing
  (auth)/             Sign-in and sign-up
  choose-role/        Role selection for new Google users
  dashboard/          Student, tutor and admin workspaces, plus profile
  api/                Better Auth, image upload and Stripe Checkout handlers
components/
  shared/             Navbar, footer, dialogs, checkout button
  ui/                 shadcn/Base UI primitives
lib/
  actions/            Server Actions that call the Express API
  core/               JWT-authenticated fetch helpers
  data/ types/        Static options, pricing plans and domain types
  auth.ts             Better Auth configuration
  origins.ts          Trusted origins
  stripe.ts           Server-only Stripe client
public/               Images and screenshots
```

## Authentication and Authorization

- **Sign-up:** email and password (minimum 8 characters) as a student or tutor. A server hook rejects any other role and blocks self-service role changes. Admin is never self-assignable.
- **Google:** new users start with `roleSelectionRequired` and must choose a role at `/choose-role`. Until then, the API returns 403.
- **Sessions:** Better Auth uses an HTTP-only cookie. The API receives a short-lived JWT issued by Better Auth and verifies it against `/api/auth/jwks`.
- **Route guards:** `/dashboard` requires sign-in. `/dashboard/student`, `/dashboard/tutor` and `/dashboard/admin` require the matching role and redirect others to `/unauthorized`.
- **Enforcement:** UI checks are for usability only. The API independently enforces roles, ownership and suspensions.

## Route Handlers

| Method | Path | Purpose | Access |
| --- | --- | --- | --- |
| `GET`, `POST` | `/api/auth/*` | Better Auth endpoints, including `/api/auth/token` and `/api/auth/jwks` | Varies |
| `POST` | `/api/upload-image` | Upload an image (JPG/PNG/WebP ≤ 5 MB) or URL to ImgBB | Signed-in users |
| `POST` | `/api/checkout_sessions` | Create a Stripe Checkout session for the user's plan | Students and tutors |

The Express API endpoints are documented in the [server README](https://github.com/imamrakib354/Mentor-Lagbe-Server#api-endpoints).

## Testing

There are no automated tests. Code quality checks:

```bash
npm run lint
npm run typecheck
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `npm install` warns `EBADENGINE`, or tools fail on Node 20 | Use Node 22.13+ (`node -v`). |
| Build fails: `Neither apiKey nor config.authenticator provided` | Set `STRIPE_SECRET_KEY` (a placeholder is enough to build). |
| Build or requests fail with `Invalid URL` | `BETTER_AUTH_URL` is missing or not a full URL. |
| Sign-up returns 500: `Transaction numbers are only allowed on a replica set member` | MongoDB is a standalone server. Use Atlas or a local replica set. |
| `MongoServerSelectionError` / timeout | Check `MONGODB_URI` and Atlas Network Access. |
| Sign-in or checkout fails on `127.0.0.1` or another port | Use `http://localhost:3000`, or add the origin to `BETTER_AUTH_TRUSTED_ORIGINS` (HTTPS only). |
| "Authentication with the service failed" | The API can't verify the JWT. Both apps need the same `BETTER_AUTH_URL`, and this client must be running. |
| API says "User not found" | The client and API use different clusters or databases. |
| Tuitions don't load | The API isn't running, or `NEXT_PUBLIC_API_BASE_URL` is wrong. `http://localhost:5000` should return "Hello World!". |
| `EADDRINUSE :3000` / `:5000` | Stop the other process. Keep the client on 3000. |
| "Image upload is not configured." | Set `IMGBB_API_KEY`. |
| Google `redirect_uri_mismatch` | Register `http://localhost:3000/api/auth/callback/google` exactly. |
| Paid, but Pro isn't active | Client and API Stripe keys or Price IDs differ. Fix them, then refresh `/pricing/success`. |

## Deployment

Both apps are deployed on Vercel with default settings (no `vercel.json`). For the client, set all the variables above in Vercel, plus:

- `BETTER_AUTH_URL` set to the production origin.
- `BETTER_AUTH_TRUSTED_ORIGINS` listing every HTTPS origin the app is served from.
- `NEXT_PUBLIC_API_BASE_URL` set to the deployed API. Redeploy after changing it.
- The production Google callback URL registered in Google Cloud.

The API's `BETTER_AUTH_URL` must equal the client's production origin.

## Known Limitations

- No Stripe webhook. Pro activates only when the buyer returns to `/pricing/success`.
- Free-plan limits are enforced in the client only.
- Some advertised Pro benefits (badges, priority placement, support) are previews.
- The API's MongoDB cluster host is hard-coded (see step 4).
- No automated tests.

## Screenshots

| Browse tuitions | Tuition details |
| --- | --- |
| ![Browse tuitions](./public/preview/browseTuitions.png) | ![Tuition details](./public/preview/Tuition%20details%20page.png) |
| **Student dashboard** | **Tutor dashboard** |
| ![Student dashboard](./public/preview/StudentDashboard.png) | ![Tutor dashboard](./public/preview/TutorDashboard.png) |
| **Admin dashboard** | **Dark mode** |
| ![Admin dashboard](./public/preview/AdminDashboard.png) | ![Dark mode](./public/preview/Dark%20Mode.png) |

## Author and License

**Author:** [Imam Hossain Rakib](https://github.com/imamrakib354)

**License:** No license file is included, so all rights are reserved by default. Contact the author before reusing the code.
