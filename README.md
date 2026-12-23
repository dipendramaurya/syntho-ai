# SynthoAI

SynthoAI is a full-stack AI content generation application. It combines a React web interface with a Node.js/Express API, MongoDB persistence, and Google Gemini-powered content and media generation.

## Features

- Account registration, login, profile settings, and password reset
- AI content generation, streaming generation, searchable history, saved versions, and restore
- Favorites, shareable generations, and downloadable PDF, DOCX, or Markdown exports
- Prompt library, team workspaces, and shared team generations
- Usage analytics, billing, plan management, and payment transaction receipts
- Media Studio for generating and managing image and video outputs
- API rate limiting and protected routes for authenticated features

Media generation is disabled unless explicitly enabled in the backend configuration. External AI and payment features require their respective provider credentials.

## Technology

- **Frontend:** React 18, React Router, Vite, Axios
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **AI:** Google Gemini API (`@google/genai`)
- **Payments:** Stripe and Razorpay integrations
- **Testing:** Jest and Supertest (backend)

## Requirements

- Node.js 18 or newer and npm
- A MongoDB instance, local or hosted
- A Google Gemini API key for AI generation
- Provider credentials for any payment or email features you want to use

## Getting started

### 1. Configure the backend

```bash
cd backend
npm ci
```

Copy `backend/.env.example` to `backend/.env` and set at least:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/synthoai
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
PUBLIC_FRONTEND_URL=http://localhost:5173
```

`JWT_SECRET` must be a strong private value. Keep secrets in local environment files or a deployment secret manager; never commit them.

### 2. Configure the frontend

In a second terminal:

```bash
cd frontend
npm ci
```

The frontend defaults to `http://localhost:5000` for its API. To use another backend URL, create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Only non-secret, browser-safe values should use the `VITE_` prefix. Do not put provider keys or other secrets in frontend environment variables.

### 3. Run the application

Start the backend from `backend/`:

```bash
npm run dev
```

Start the frontend from `frontend/`:

```bash
npm run dev
```

Open the Vite URL shown in the frontend terminal (normally `http://localhost:5173`). The backend health endpoint is `http://localhost:5000/health`.

## Environment configuration

| Variable | Component | Purpose |
| --- | --- | --- |
| `PORT` | Backend | API port; defaults to `5000`. |
| `MONGO_URI` | Backend | MongoDB connection string. |
| `GEMINI_API_KEY` | Backend | Google Gemini API key for AI generation. |
| `JWT_SECRET` | Backend | Secret used to sign authentication tokens. |
| `FRONTEND_URL` | Backend | Allowed frontend origins for CORS; multiple origins can be comma-separated. |
| `PUBLIC_FRONTEND_URL` | Backend | Browser-accessible frontend URL used in reset and invitation links. |
| `STRIPE_SECRET_KEY` | Backend | Stripe credentials for Stripe payment flows. |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Backend | Razorpay credentials for Razorpay orders and payment verification. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Backend | Optional SMTP delivery for password reset and team invitation emails. |
| `ENABLE_BILLABLE_MEDIA_GENERATION` | Backend | Set to `true` to enable billable media generation; defaults to disabled. |
| `GEMINI_IMAGE_MODEL`, `GEMINI_VIDEO_MODEL` | Backend | Optional model overrides for image and video generation. |
| `VITE_API_URL` | Frontend | Optional API base URL; defaults to `http://localhost:5000`. |

Refer to [`backend/.env.example`](backend/.env.example) for the backend environment template. Some optional integration variables (including Razorpay keys and `VITE_API_URL`) need to be added to the relevant local `.env` file when using those integrations.

## Application structure

```text
SynthoAI/
├── backend/
│   ├── src/
│   │   ├── config/       # MongoDB and AI configuration
│   │   ├── controllers/  # API request handlers
│   │   ├── middleware/  # Authentication, rate limiting, and error handling
│   │   ├── models/      # MongoDB/Mongoose models
│   │   ├── routes/      # Express route definitions
│   │   ├── services/    # AI, payments, email, media, and export services
│   │   └── app.js       # Express app and API route mounting
│   └── tests/           # Backend tests
├── frontend/
│   └── src/
│       ├── components/  # Shared and page-specific UI components
│       ├── context/     # Authentication context
│       ├── hooks/       # Shared React hooks
│       ├── pages/       # Application screens
│       └── services/    # API clients and feature services
├── PAYMENT_EXAMPLES.md
├── PAYMENT_FEATURES.md
├── PAYMENT_IMPLEMENTATION.md
└── PAYMENT_SETUP.md
```

## Main frontend pages

- Public: landing page, pricing, sign in/register, and password reset
- Workspace: dashboard, content generator, Media Studio, history, favorites, and analytics
- Collaboration: teams, shared generations, and prompt library
- Account: settings and billing

Authenticated workspace pages require signing in. Shared generations are available through their share links.

## API overview

The backend exposes a health check at `GET /health`. API route groups are mounted under:

| Route prefix | Functionality |
| --- | --- |
| `/api/auth` | Registration and login |
| `/api/auth/password` | Password reset |
| `/api/ai` | Content generation, history, sharing, versions, and exports |
| `/api/users` | Profile and account operations |
| `/api/analytics` | Usage analytics |
| `/api/teams` | Team workspaces, invitations, and shared generations |
| `/api/templates` | Saved templates |
| `/api/favorites` | Favorite generations |
| `/api/feedback` | Generation feedback |
| `/api/payments` | Checkout, payment verification, transactions, and receipts |
| `/api/media` | Media availability, generation, library, preview, download, and deletion |

Most feature endpoints require a bearer token in the `Authorization` header. Registration/login, payment method listing, the health check, and shared-generation access are public.

## Available scripts

Run each command from the directory shown:

| Directory | Command | Purpose |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start the backend with Nodemon. |
| `backend/` | `npm start` | Start the backend without Nodemon. |
| `backend/` | `npm test` | Run backend tests. |
| `frontend/` | `npm run dev` | Start the Vite development server. |
| `frontend/` | `npm run build` | Build the frontend for production. |
| `frontend/` | `npm run preview` | Preview the production frontend build locally. |

## Media storage and production notes

Generated media is stored locally under `backend/storage/generated-media/`. This is suitable for development; production deployments should use persistent private storage, such as a private object-storage service or a persistent volume.

Before enabling billable media generation, configure Gemini access and billing, then set `ENABLE_BILLABLE_MEDIA_GENERATION=true`. Keep the API key on the backend, and make sure users explicitly confirm billable generation requests.

For payment-specific setup and implementation notes, see [`PAYMENT_SETUP.md`](PAYMENT_SETUP.md), [`PAYMENT_IMPLEMENTATION.md`](PAYMENT_IMPLEMENTATION.md), and [`PAYMENT_FEATURES.md`](PAYMENT_FEATURES.md).
