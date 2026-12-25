# quillio.

> **Your thoughts. Beautifully written.**  
> *Every idea deserves a story.*

Quillio is a complete, full-stack editorial blogging platform built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **MongoDB + Mongoose**. It is designed to look like a modern independent publication while staying clean, modular, and beginner-friendly.

---

## Features

- **Editorial UI & Design System**: Warm paper canvas (`#F7F5F0`), crisp white cards (`#FFFFFF`), ink typography (`#191919`), soft indigo accents (`#7665D8` / `#EFECFC`), **Playfair Display** serif headings paired with **Inter** UI typography.
- **Landing & Discovery Pages**: Hero, Featured Articles, Trending Stories, Popular Categories, Recently Published Grid, Recommended Writers, Newsletter Subscription, Explore page with live search, category/tag filters, sorting, and Load More pagination.
- **Authentication & Authorization**: Real JWT authentication, `bcrypt` password hashing, protected routes, registration, login, forgot/reset password flow, and role-based access control (`user` & `admin`).
- **Markdown Writing Studio**: Create & edit stories with formatting toolbar (headings, bold, italic, quotes, lists, links, inline code), live split preview, inline image uploads via Multer, cover image upload or URL, private drafts, and instant publishing.
- **Engagement**: Like/unlike stories (duplicate-safe via atomic MongoDB `$addToSet`/`$pull`), threaded responses/comments, delete own comments, Web Share API + Copy Link + X/LinkedIn/Facebook sharing, and content reporting.
- **User Dashboard & Profiles**: Personal analytics (published count, draft count, likes, views), manage articles & drafts, edit profile details and avatar, and public author profile pages.
- **Admin Dashboard**: Real backend-protected moderation hub with Recharts analytics (views by category), KPI metrics, top articles, user management (promote/demote, suspend/reactivate), blog moderation (feature/delete), comment moderation, and report resolution.
- **SEO & Security**: Friendly article slugs, dynamic meta & Open Graph tags, Helmet headers, CORS, rate limiting, sanitized Markdown rendering (`rehype-sanitize`), and Multer upload type/size validation.
- **Sample Content**: Seeds 10 realistic editorial essays across 7 categories (plus 1 draft), 5 demo accounts, comments, and a sample moderation report — all clearly tagged `Sample` / `Editorial Sample` to distinguish them from user-generated posts.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router DOM, Context API, Lucide React, Recharts, React Hot Toast, React Markdown (`remark-gfm`, `rehype-sanitize`), Axios |
| **Backend** | Node.js, Express.js, REST API, Multer, Helmet, CORS, Express Rate Limit, Validator |
| **Database** | MongoDB, Mongoose *(plus optional dev-only `mongodb-memory-server` fallback)* |
| **Auth** | JWT (`jsonwebtoken`), `bcryptjs` |

---

## Folder Structure

```text
quillio/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── uploads/                  # Uploaded cover, inline & profile images
│   └── src/
│       ├── app.js                # Express app & routes
│       ├── server.js             # Entry point (DB + seed + listen)
│       ├── config/               # env.js, db.js
│       ├── models/               # User, Blog, Comment, Report, Newsletter
│       ├── middleware/           # auth, upload, rateLimit, errorHandler
│       ├── controllers/          # auth, user, blog, comment, admin, report, newsletter
│       ├── routes/               # Express route definitions
│       ├── utilities/            # ApiError, asyncHandler, generateToken, slugify, readingTime
│       └── seeds/seedData.js     # Realistic sample content seeder
└── frontend/
    ├── .env.example
    ├── index.html                # Google Fonts (Inter + Playfair Display) & OG tags
    ├── public/favicon.svg        # Custom quill nib icon
    ├── tailwind.config.js        # Brand color tokens & typography
    ├── vite.config.js            # Proxy /api & /uploads -> localhost:5000
    └── src/
        ├── context/AuthContext.jsx
        ├── hooks/                # useDebounce, useDocumentMeta
        ├── services/api.js       # Axios instance with JWT interceptor
        ├── utilities/            # constants.js, format.js
        ├── layouts/              # MainLayout, DashboardLayout
        ├── components/           # Navbar, Footer, BlogCard, MarkdownEditor, CommentSection, etc.
        └── pages/                # Home, Explore, Categories, About, BlogDetail, Auth, Write, Dashboard, Profile, Admin
```

---

## How Frontend, Backend, and MongoDB Talk to Each Other

1. **You click a button in React** (for example, *Publish* on `/write` or *Like* on `/blog/:slug`).
2. **`frontend/src/services/api.js`** sends an HTTP request to `/api/...` (Vite proxies `/api` to `http://localhost:5000`) and automatically attaches your JWT token from `localStorage`.
3. **Express (`backend/src/routes/...`)** checks middleware (`protect`, `requireAdmin`, `upload`) and passes the request to a **controller**.
4. **The controller** validates input and reads/writes documents in **MongoDB** using **Mongoose models** (`User`, `Blog`, `Comment`, `Report`, `Newsletter`).
5. **The API returns JSON**, and React updates the UI and displays a toast notification.

---

## Getting Started (Step by Step)

### 1. Prerequisites
- **Node.js** 18+ (tested on Node `v24`)
- **MongoDB**: Either [MongoDB Atlas](https://www.mongodb.com/atlas) (free cloud tier — recommended!) or local MongoDB Community Server.
  - *No MongoDB installed yet?* Leave `USE_MEMORY_DB=true` in `backend/.env` to run a real local in-memory MongoDB server automatically during development. *(Note: in-memory data resets when the server restarts.)*

### 2. Install Dependencies
From the project root:
```bash
npm run install:all
```
*(Or on Windows PowerShell if script execution is restricted: `npm.cmd --prefix backend install` and `npm.cmd --prefix frontend install`.)*

### 3. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` (already created for local dev):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Option 1 (Persistent — recommended): Paste your MongoDB Atlas or local URI
MONGODB_URI=mongodb://127.0.0.1:27017/quillio
USE_MEMORY_DB=false

# Option 2 (Quick local testing without installing MongoDB)
# MONGODB_URI=
# USE_MEMORY_DB=true

AUTO_SEED=true
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
MAX_UPLOAD_SIZE_MB=5
```

> **Security Tip:** Never commit `backend/.env` to GitHub, and always use a long random `JWT_SECRET` in production.

### 4. Run Backend & Frontend
Open two terminals in the project root:

**Terminal 1 — Backend API (`http://localhost:5000`)**
```bash
npm run dev:backend
```

**Terminal 2 — Frontend App (`http://localhost:5173`)**
```bash
npm run dev:frontend
```

To manually seed sample data into a fresh persistent MongoDB database:
```bash
npm run seed
```

---

## Demo Accounts (Seeded Sample Data)

For security, **no demo passwords are stored in source code or documentation**.

When seeding a **fresh, empty** database (`npm run seed` or development auto-seed), set these optional environment variables in `backend/.env`:

- `SEED_ADMIN_PASSWORD` — Password for the seeded admin account (`admin@quillio.blog`)
- `SEED_WRITER_PASSWORD` — Password for the seeded writer accounts (`clara@quillio.blog`, `arjun@quillio.blog`, etc.)

If those variables are not set, seeding is skipped safely without creating accounts with weak default passwords. You can also register your own account directly on `/register`.

---

## REST API Reference

### Auth
- `POST /api/auth/register` — Create a new user account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Get current authenticated user *(Auth)*
- `POST /api/auth/forgot-password` — Generate reset token *(shows dev notice when no email provider is configured)*
- `POST /api/auth/reset-password` — Reset password with token

### Users
- `GET /api/users/recommended` — Top contributing writers
- `GET /api/users/:id` — Public profile & published articles (by ID or username)
- `PUT /api/users/profile` — Update own profile & avatar *(Auth, Multipart)*

### Blogs
- `GET /api/blogs` — List published blogs (`search`, `category`, `tag`, `sort`, `featured`, `page`, `limit`)
- `GET /api/blogs/categories/summary` — Article counts per category + popular tags
- `GET /api/blogs/my-blogs` — Logged-in user's articles, drafts & stats *(Auth)*
- `GET /api/blogs/edit/:id` — Fetch own blog for editing *(Auth)*
- `GET /api/blogs/:slug` — Read article (increments views, keeps drafts private)
- `POST /api/blogs` — Create draft or published article *(Auth, Multipart)*
- `PUT /api/blogs/:id` — Update own article *(Auth, Multipart)*
- `DELETE /api/blogs/:id` — Delete own article *(Auth)*
- `POST /api/blogs/:id/like` — Toggle like *(Auth, duplicate-safe)*
- `POST /api/blogs/upload-image` — Upload inline Markdown image *(Auth, Multipart)*

### Comments, Reports & Newsletter
- `GET /api/blogs/:id/comments` — List comments for an article
- `POST /api/blogs/:id/comments` — Add comment *(Auth)*
- `DELETE /api/comments/:id` — Delete own comment or moderate *(Auth)*
- `POST /api/reports` — Report a blog or comment *(Auth)*
- `POST /api/newsletter/subscribe` — Subscribe to weekly digest

### Admin *(Requires `role: 'admin'`)*
- `GET /api/admin/stats` — KPI metrics, category analytics, popular posts
- `GET /api/admin/users` — List all users with story counts
- `PATCH /api/admin/users/:id` — Change role or suspend/reactivate user
- `GET /api/admin/blogs` — List all blogs (including drafts)
- `PATCH /api/admin/blogs/:id/featured` — Toggle featured flag
- `DELETE /api/admin/blogs/:id` — Delete inappropriate post
- `GET /api/admin/comments` — List recent comments for moderation
- `DELETE /api/admin/comments/:id` — Delete comment
- `GET /api/admin/reports` — View moderation queue
- `PATCH /api/admin/reports/:id` — Resolve or dismiss a report

---

## Optional External Integrations (Not Yet Configured)

- **Persistent Database**: Replace `USE_MEMORY_DB=true` with a **MongoDB Atlas** URI in `backend/.env` so user data persists across restarts.
- **Email Delivery (Password Reset & Newsletter Emails)**: No SMTP/Resend credentials are configured. In local development, `/forgot-password` displays the generated reset token inside a clear notice so you can test the flow safely. To send real emails in production, integrate Nodemailer/Resend in `authController.js`.
- **Cloud Image Storage**: Images currently save locally in `backend/uploads/`. For cloud hosting (Vercel/Render), switch Multer storage to AWS S3 or Cloudinary.
