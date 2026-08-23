# QR Code Event Check-in Management System

A full MERN stack app: admins create events, register participants, generate encrypted
QR codes, email them out, and scan them at the door to mark attendance in real time —
with CSV/Excel/PDF export.

## Stack
- **Frontend:** React 18 (Vite), React Router, Axios, html5-qrcode, react-qr-code
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT auth, bcrypt
- **QR:** `qrcode` (generation) + AES-256-GCM encrypted payloads (tamper-proof) + `html5-qrcode` (scanning)
- **Reports:** csv-writer / xlsx / pdfkit

## Folder Structure
```
qr-checkin/
├── server/     # Express API
└── client/     # React app (Vite)
```

## 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
```

Edit `.env`:
- `MONGO_URI` — your MongoDB Atlas connection string (you already have a cluster: reuse it, just point to a new database name like `qr-checkin`)
- `JWT_SECRET` / `QR_SECRET` — any long random strings (e.g. `openssl rand -hex 32`)
- `SMTP_USER` / `SMTP_PASS` — Gmail address + an [App Password](https://myaccount.google.com/apppasswords) (not your normal password)

Run it:
```bash
npm run dev        # nodemon, auto-restarts
# or
npm start
```
Server runs on `http://localhost:5000`. Health check: `GET /api/health`.

## 2. Frontend Setup

```bash
cd client
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:5000/api
npm run dev
```
Opens on `http://localhost:5173`.

## Hackathon additions: AI + Google Form auto-sync

**AI Attendance Insights** (new admin page) — gathers real attendance data
(check-in counts, no-shows, late arrivals) for an event and sends it to
Google Gemini to generate a natural-language summary and actionable
recommendations. This is genuine AI applied to your actual data, not a
static stats page. Setup: get a free key at
https://aistudio.google.com/apikey → set `GEMINI_API_KEY` in `.env`.

**Google Form auto-sync** — a Google Apps Script (triggered the instant
someone submits your form) calls a new backend webhook
(`POST /api/webhook/google-form`) that automatically creates the user
account, registers them for the event, generates their QR code, and emails
it — all within seconds, zero manual admin work. Full setup instructions
in `GOOGLE_FORM_SETUP.md` at the repo root. Requires setting
`FORM_WEBHOOK_SECRET` in `.env` (any random string, must match the one in
your Apps Script).

## Latest changes
1. **Contact page** now actually saves to the database (new `ContactMessage`
   model + `POST /api/contact`), instead of just showing a fake success message.
2. **Event status** can now be changed directly from a dropdown on Manage
   Events (Upcoming / Ongoing / Closed), not just a one-way "Close" button.
3. **Participant removal is now two separate, clearly-labeled actions**, since
   the same person can be registered for multiple events:
   - **Remove from Event** — un-registers them from just this one event
     (deletes this event's participant + attendance record only). Their
     account and their registrations in other events are untouched.
   - **Delete Account** — permanently deletes the person entirely: every
     event registration, all attendance history, and their user account
     itself, so their email becomes free to register again. Admin accounts
     are never deleted this way, even if one was accidentally added as a
     participant.
4. Because attendance records are now properly deleted alongside the
   participant, **attendance percentage and participant counts on the
   Attendance/Reports pages update correctly** the moment someone is removed
   — this was a side effect of the old code leaving orphaned attendance rows
   behind.

## Email: switched from SMTP to Resend (important if deploying)
Render's (and most free hosts') free tier blocks outbound SMTP ports
(25/465/587) to prevent spam abuse — so Gmail SMTP works fine locally but
times out once deployed. The fix: email now goes through
[Resend](https://resend.com)'s HTTPS API instead of raw SMTP, since regular
HTTPS (443) is never blocked.

**Setup:**
1. Sign up free at resend.com
2. Dashboard → API Keys → create one → copy it
3. Set `RESEND_API_KEY` in your `.env` (locally) and in Render's Environment
   variables (deployed)
4. `FROM_EMAIL` can stay as `Event Check-in <onboarding@resend.dev>` for testing

**Important limitation to know about:** without verifying your own domain on
Resend, you can only send email **to the address you signed up with** — not
to arbitrary participant emails. This is fine for local testing and demos to
yourself, but for real production use (emailing actual event participants at
different addresses), you'd need to verify a domain in Resend's dashboard
(requires owning a domain name). Something to plan for if this goes beyond a
college project.

## Fixes in this version
Three real bugs were found and fixed:

1. **Forgot/Reset Password** — the backend generated a reset token but never
   actually emailed it. Now it sends a real email with a clickable reset link
   (`/reset-password?token=...`), and also shows a "Dev mode" fallback link
   directly on the Forgot Password page if SMTP isn't fully configured yet, so
   you're never stuck.
2. **QR email after generation** — email sending was "fire and forget" with
   errors silently swallowed. It's now awaited, and the QR Generator page shows
   a clear ✅/⚠️ banner telling you whether the email actually sent.
3. **CSV Import (Participants page)** — the frontend was manually setting
   `Content-Type: multipart/form-data` without a boundary, which silently broke
   the file upload. Removed that override so the browser sets it correctly.
   Also hardened the backend parser (handles Windows line endings, respects
   event capacity, and returns a per-row reason for anything skipped).
4. **Reports export (CSV/Excel/PDF)** — the download buttons were plain
   `<a href>` links, which can't send your login token. The backend was
   correctly rejecting them with 401 Unauthorized. Exports now go through an
   authenticated blob download instead, so they carry your session token.

## Pages (matches the document exactly)

**Public:** Home, About, Login, Register, Contact, Forgot/Reset Password

**Admin:** Dashboard, Create Event, Manage Events (with View/Edit/Delete/Close),
Participants (search-and-add, CSV import, remove), Attendance (live table +
QR scanner built in), QR Generator, Reports (stats + CSV/Excel/PDF export),
Settings (change password), Profile

**Participant:** Dashboard, My Events, My QR, Attendance (own check-in status), Profile

Note: your document's page list (section 7) doesn't include a separate "Scanner"
page even though Module 6 (QR Scanner) is a distinct workflow — so scanning is
built as a mode inside the **Attendance** page (toggle "Live Table" / "Scan QR"),
keeping the page count exactly as specified rather than adding an extra page.

## 3. Try it end-to-end
1. Register two accounts: one with role **admin**, one with role **participant**.
2. Log in as admin → **Manage Events** → **+ Create Event**.
3. Go to **Participants** → pick the event from the dropdown → search the
   participant by name/email → **Add**.
4. Go to **QR Generator** → pick the event → **Generate & Email** next to that
   participant → preview appears on the right.
5. Log in as the participant → **My Events** → **My QR** → their QR renders on screen
   (also arrives by email).
6. Log in as admin again → **Attendance** → pick the event → **Scan QR** → scan
   that QR (or open the emailed QR image on another device) → switch to
   **Live Table** to see it appear instantly.
7. **Reports** → pick the event → export CSV/Excel/PDF.
8. As the participant, check **Attendance** to see their own check-in status.

## What's implemented
Every page from your document's Public/Admin/Participant page lists (section 7)
is built, plus every module (auth, event CRUD, participants, QR generation +
encrypted payloads, scanning + duplicate-prevention, live attendance, and all
three export formats) from Phases 1–7 of the roadmap.

## Security notes already built in
- Passwords hashed with bcrypt, never stored/returned in plain text
- JWT auth + role-based middleware (`protect`, `authorize('admin')`)
- QR payloads are AES-256-GCM encrypted (not just base64) — can't be forged by
  reading the QR image
- Duplicate check-in blocked at both the app layer and a MongoDB unique index
- `.env` for all secrets, never hardcoded

## Deployment (Phase 8)
- **Backend:** Render / Railway — set the same env vars from `.env`
- **Frontend:** Netlify / Vercel — set `VITE_API_URL` to your deployed backend URL
- Update `CLIENT_URL` in the backend `.env` to your deployed frontend URL (used for CORS)
