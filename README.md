# College Notes Sharing – Share Knowledge, Learn Together

A full-stack, production-ready academic notes-sharing web application built with **React, TypeScript, Tailwind CSS, Node.js, Express.js, PostgreSQL, and Prisma ORM**.

Students can register, log in securely via HTTP-only JWT cookies, upload PDF study notes (stored directly as binary `BYTEA` data in PostgreSQL), preview PDFs inline with **PDF.js**, search and filter approved notes, bookmark favorites, rate/review notes, and track uploads and download history from a personalized dashboard. Administrators have a dedicated moderation console to inspect PDFs and approve or reject submissions with feedback.

---

## Key Features

- **Unified Full-Stack Architecture**: One Express.js application serves both the `/api/*` backend and the compiled React SPA in production.
- **Persistent PostgreSQL PDF Storage**: Uploaded PDF files (up to 15 MB) are validated by MIME type, `.pdf` extension, and binary `%PDF-` signature + `%%EOF` structure, then stored directly in PostgreSQL (`BYTEA`), surviving restarts and redeployments with zero third-party storage dependencies.
- **Secure Authentication & RBAC**:
  - Passwords hashed with `bcrypt` (12 salt rounds).
  - Password strength validation + duplicate email prevention.
  - JWT stored in `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookies.
  - Role-based access control (`STUDENT`, `ADMIN`) protecting student and admin routes.
- **Student Dashboard**: Overview stats, Upload Notes with real progress bar, My Uploads (edit metadata, delete, view rejection reasons), Saved Notes, Download History, Profile editing, and Password change.
- **Explore Notes & In-Browser PDF Viewer**: Keyword search, department/semester/academic year filters, sorting, pagination, bookmarking, peer ratings/reviews, and PDF.js canvas reader with zoom & page navigation.
- **Admin Moderation Console**: Inspect pending/approved/rejected PDFs inline, approve or reject with required feedback, view registered users, and resolve contact inquiries.
- **Light & Dark Themes**: Clean blue/white/purple educational UI with light theme by default and an optional dark mode toggle.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, React Router v6, Tailwind CSS, Lucide React, PDF.js (`pdfjs-dist`), Vite
- **Backend**: Node.js, Express.js, TypeScript, Multer (memory storage), Helmet, CORS, Express Rate Limit
- **Database**: PostgreSQL + Prisma ORM

---

## Project Structure

```text
├── prisma/
│   ├── schema.prisma               # PostgreSQL models & enums
│   ├── seed.ts                     # Optional seed script (admin, students, sample PDFs)
│   └── migrations/
│       └── 20261217000000_init/    # Initial PostgreSQL SQL migration
├── server/
│   ├── config/env.ts               # Environment validation
│   ├── lib/prisma.ts               # Singleton Prisma client
│   ├── middleware/
│   │   ├── auth.ts                 # JWT cookie auth & RBAC middleware
│   │   └── upload.ts               # Multer 15 MB PDF upload config
│   ├── routes/
│   │   ├── admin.ts                # Admin moderation, users, contact messages
│   │   ├── auth.ts                 # Register, login, logout, profile, password
│   │   ├── contact.ts              # Public contact form endpoint
│   │   ├── dashboard.ts            # Student dashboard metrics & history
│   │   ├── notes.ts                # CRUD, search, PDF stream/download, save, reviews
│   │   └── stats.ts                # Public homepage statistics & featured notes
│   ├── utils/
│   │   ├── noteFormatter.ts        # Safe note projection (never leaks pdfData)
│   │   ├── pdfValidator.ts         # Magic-byte PDF verification & filename sanitizer
│   │   └── validation.ts           # Email, password strength & tag parsers
│   └── index.ts                    # Express server + SPA static file serving
├── client/
│   ├── index.html
│   ├── public/favicon.svg
│   └── src/
│       ├── components/             # Navbar, Footer, NoteCard, PdfViewer, UploadNoteForm, ProtectedRoute
│       ├── context/                # AuthContext, ThemeContext, ToastContext
│       ├── lib/                    # api.ts (fetch + XHR upload progress), constants.ts
│       ├── pages/                  # Home, Explore, Upload, NoteDetail, Dashboard, Admin, Login, Register, About, Contact
│       └── types/                  # Shared TypeScript interfaces
├── package.json
├── render.yaml                     # Render Blueprint (Web Service + PostgreSQL)
├── tsconfig.json
├── tsconfig.server.json
└── vite.config.ts
```

---

## Local Development Setup

### Prerequisites
- Node.js >= 20
- PostgreSQL 14+

### 1. Configure Environment Variables
Copy `.env.example` to `.env` and update `DATABASE_URL` and `JWT_SECRET`:

```bash
cp .env.example .env
```

### 2. Install Dependencies & Initialize Database

```bash
npm install
npx prisma generate
npx prisma migrate deploy
```

*(Optional)* Seed sample data (admin user, two sample students, and valid sample PDFs):

```bash
npm run prisma:seed
```

Default seeded credentials (override via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env`):
- **Admin**: `admin@collegenotes.edu` / `Admin@Notes2026`
- **Student**: `aarav.sharma@campus.edu` / `Student@Notes2026`

### 3. Run Development Servers

```bash
npm run dev
```

- Vite React frontend: `http://localhost:5173`
- Express API server: `http://localhost:5000`

### 4. Production Build & Run Locally

```bash
npm run build
npm run start:prod
```

---

## Deploying to Render (GitHub + Render Blueprint)

This repository includes a `render.yaml` Blueprint for one-click deployment on Render:

1. Push this repository to **GitHub**.
2. In the **Render Dashboard**, click **New +** -> **Blueprint** and connect your GitHub repository.
3. Render automatically provisions:
   - PostgreSQL database (`college-notes-db`)
   - Node.js Web Service (`college-notes-sharing`)
   - `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`, and `JWT_EXPIRES_IN=7d`
4. Render runs:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npx prisma migrate deploy && npm start`
5. *(Optional)* In Render Shell, run `npm run prisma:seed` once to create the initial admin account and sample notes.
