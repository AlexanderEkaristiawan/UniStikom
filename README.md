# UniStikom — University Student Support & Volunteer Platform

Peer support platform for **STIKOM Bali** students, built with Vue 3, Vite, Pinia, Vue Router 4, Cloud Firestore, Firebase Auth, Netlify Functions, and Gmail SMTP — running 100% on free-tier plans.

## Setup & Deployment

1. **Firebase (Spark):**
   - Create a Firebase project.
   - *Build → Authentication → Get started → Sign-in method* → enable **Email/Password**.
   - *Build → Firestore Database → Create* (production mode, region `asia-southeast2` Jakarta or nearest).
   - *Project settings → Your apps → Web app* → copy config into `VITE_FIREBASE_*` in `.env`.
   - *Project settings → Service accounts → Generate new private key* → copy `project_id`, `client_email`, `private_key` into `FIREBASE_*` in `.env` (do **not** commit the JSON).
2. **Gmail:**
   - Use a dedicated Gmail account → enable **2-Step Verification** → create an **App Password** (*Google Account → Security → App passwords*) → set `GMAIL_USER` and `GMAIL_APP_PASSWORD`.
3. **Secrets:**
   - Generate `OTP_HMAC_SECRET`:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - Fill `.env` locally (copy from `.env.example` if needed).
4. **Install & run locally:**
   ```bash
   npm install
   npm run dev
   ```
   `netlify dev` serves the SPA and Netlify Functions together at `http://localhost:8888`.
5. **Deploy Firestore rules & indexes:**
   ```bash
   npx firebase login
   npx firebase use <project-id>
   npm run rules:deploy
   ```
6. **Seed categories:**
   ```bash
   npm run seed
   ```
7. **GitHub & Netlify:**
   - Push the repo to GitHub (no `.env` or service-account files).
   - In Netlify: *Add new site → Import from Git* → build `npm run build`, publish `dist`, functions `netlify/functions` (already in `netlify.toml`).
   - Add all environment variables from the table below (mark secrets as secret) and set `APP_BASE_URL` to your Netlify site URL.
8. **Firebase Authorized domains:**
   - In *Firebase Auth → Settings → Authorized domains*, add your Netlify domain.
9. **First admin:**
   - Register an account in the live app, then run locally:
     ```bash
     npm run make-admin -- you@example.com
     ```
   - Log out and log back in for the `admin` claim to apply.

## Environment Variables

| Variable | Where | Public? | Purpose |
|---|---|---|---|
| `VITE_FIREBASE_API_KEY` | client + functions | public | Firebase web config & REST password check |
| `VITE_FIREBASE_AUTH_DOMAIN` | client | public | Firebase web config |
| `VITE_FIREBASE_PROJECT_ID` | client | public | Firebase web config |
| `VITE_FIREBASE_APP_ID` | client | public | Firebase web config |
| `VITE_APP_NAME` | client | public | App name (default `UniStikom`) |
| `VITE_SUPPORT_EMAIL` | client | public | Contact email in footer & conduct page |
| `VITE_STUDENT_ID_PATTERN` | client | public | Student ID regex (default `^[0-9]{6,9}$`) |
| `FIREBASE_PROJECT_ID` | functions/scripts | **secret** | Admin SDK project ID |
| `FIREBASE_CLIENT_EMAIL` | functions/scripts | **secret** | Admin SDK service account email |
| `FIREBASE_PRIVATE_KEY` | functions/scripts | **secret** | Admin SDK private key (`\n` escapes) |
| `GMAIL_USER` | functions | **secret** | Gmail SMTP sender address |
| `GMAIL_APP_PASSWORD` | functions | **secret** | 16-char Google App Password |
| `MAIL_FROM_NAME` | functions | no | Sender display name (default `UniStikom`) |
| `OTP_HMAC_SECRET` | functions | **secret** | ≥32 random chars for HMAC-SHA256 OTPs |
| `APP_BASE_URL` | functions | no | Public URL used in email links |
| `ALLOWED_EMAIL_DOMAINS` | functions | no | Optional comma list; empty allows any email |
| `STUDENT_ID_PATTERN` | functions | no | Student ID regex (default `^[0-9]{6,9}$`) |

## Decisions & Deviations

- **Student ID format:** Configured `STUDENT_ID_PATTERN` and `VITE_STUDENT_ID_PATTERN` default to `^[0-9]{6,9}$` (6–9 digits starting with enrollment year, e.g. `260020123`).
- **Email domains:** `ALLOWED_EMAIL_DOMAINS` is left empty by default so any email address can register.
- **Theme toggle:** Follows OS `prefers-color-scheme` by default, with a manual `System / Light / Dark` toggle in the top bar persisted in `localStorage`.
- **Known limitations:** Matches §19.3 of the spec (campus-scale `busySlots` check before batch commit, ~1h read window for disabled users until ID token expires, client-triggered `notify` calls, Gmail ~500/day limit, client-enforced time-of-day rules, Spark read/write quotas, initials avatars without Firebase Storage).
