# Storytold

A writer's platform with a serverless architecture: React + Vite frontend, Vercel serverless functions, and Turso (libSQL) as the serverless SQLite database. No Firebase.

## Stack

- **Frontend:** React 19 + Vite + Tailwind
- **API:** Vercel Serverless Functions (`api/`, Node runtime) — also runs locally via an Express adapter (`server.ts`)
- **Database:** Turso / libSQL (serverless SQLite) — tables: `users`, `sessions`, `books`, `chapters`, `book_likes`
- **Auth:** Custom — email/password (bcryptjs) + Google OAuth, httpOnly session cookies

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Initialize the database (creates tables + seeds the starter books):
   `npm run db:init`
3. Run the app (starts the API on :3001 and Vite on :3000):
   `npm run dev`

That's it — by default it uses a local `storytold.db` SQLite file. When you're ready to deploy serverless, add a `.env` with your Turso credentials (see below).

## Serverless SQLite (Turso)

For deployment, point the app at a [Turso](https://turso.tech) database instead of the local file. Create one and add a `.env`:

1. `turso db create storytold`
2. `turso db show storytold --url` → copy the `libsql://...` URL
3. `turso db tokens create storytold` → copy the token
4. `.env`:
   - `TURSO_DATABASE_URL="libsql://<your-db>.turso.io"`
   - `TURSO_AUTH_TOKEN="<token>"`
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (optional, for Google sign-in)

## Deploy to Vercel

1. Push to GitHub and import the repo into Vercel (framework: Vite).
2. Add the environment variables from `.env.example` in Vercel project settings.
3. `vercel.json` rewrites all non-`/api` routes to `index.html`; the serverless functions under `api/` are deployed automatically.

## API

| Method | Route                        | Description                            |
| ------ | ---------------------------- | -------------------------------------- |
| GET    | `/api/auth/me`               | Current user (from session cookie)     |
| POST   | `/api/auth/signup`           | Create account (name, email, password) |
| POST   | `/api/auth/login`            | Log in (email, password)               |
| POST   | `/api/auth/logout`           | Destroy session                        |
| GET    | `/api/auth/google`           | Start Google OAuth flow                |
| GET    | `/api/auth/google/callback`  | Google OAuth callback                  |
| GET    | `/api/books`                 | List books + like stats                |
| POST   | `/api/books`                 | Create a book (auth required)          |
| GET    | `/api/books/:id/chapters`    | List chapters for a book               |
| POST   | `/api/books/:id/chapters`    | Create/update a chapter (auth required)|
| DELETE | `/api/books/:id/chapters/:c` | Delete a chapter (auth required)       |
| POST   | `/api/books/:id/like`        | Toggle a like (auth required)          |
