# Little Wins — Habit Tracker

A React + TypeScript weekly habit tracker with Supabase email/password authentication.

## Run locally

1. In Supabase, open **Project Settings → API** and copy the Project URL and the public publishable/anon key.
2. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_BASE_URL` with your backend API base URL (the Java backend defaults to `http://localhost:8080`).
3. In Supabase **Authentication → URL Configuration**, set the local site URL to `http://localhost:5173` and add your production URL to the redirect allow list when deploying.
4. In Supabase **Authentication → Providers → Email**, configure email/password sign-in and decide whether to require email confirmation. If confirmations are enabled, configure the email templates/SMTP for your project.
5. Run `npm run dev` and open the local URL Vite prints.

The app restores auth sessions, supports email/password sign-up and login, displays confirmation/error feedback, and has a log-out action. When email confirmation is required, the user will be asked to verify their email before logging in.

## Authenticated backend requests

Use `apiFetch` from `src/lib/api.ts` for backend calls. It attaches the current Supabase access token as `Authorization: Bearer <token>` and only accepts relative paths, keeping the token on the configured API host. `apiRequest<T>` is available for JSON responses and throws on non-success HTTP status codes. For example:

```ts
import { apiRequest } from './lib/api'

const habits = await apiRequest<Habit[]>('/api/v1/habit-tracker/habit/list')
```

The weekly tracker loads habits from `GET /api/v1/habit-tracker/habit/list`, check-ins from `GET /api/v1/habit-tracker/checkins`, and per-habit streaks from `GET /api/v1/habit-tracker/streaks?asOf=YYYY-MM-DD`. Marking and unmarking a day uses `POST /api/v1/habit-tracker/habit/{habitId}/checkins` and `DELETE /api/v1/habit-tracker/habit/{habitId}/checkins/{date}`; both mutation endpoints return that habit's refreshed streak so the client doesn't need a follow-up request. All endpoints require a valid Supabase access token and scope data to its verified user.

Daily streaks count consecutive completed days. A daily streak remains active if the most recent check-in was yesterday; it resets after a missed day. Weekly streaks count consecutive Monday-to-Sunday weeks with at least one check-in, and remain active through the current week if the prior week was completed. The API returns both current and best streaks.

Streaks are highlighted in the weekly tracker with current and best counts. The monthly view summarizes active streaks and the longest current run; the year dashboard shows active streak totals, daily/weekly personal bests, and per-habit streaks.

Configure the adjacent `habit_tracker` Spring Boot project with its Supabase database connection and JWT issuer/JWKS environment variables before starting it. The backend verifies token signatures and issuer using Supabase's JWKS endpoint and authorizes habit access by the verified user ID. Do not trust a decoded token without verifying it.

## Security and data

Only the public publishable/anon key belongs in this browser app. Never expose a Supabase `service_role`, secret key, or database password in frontend configuration. Habit definitions and check-ins are stored in the backend. On first load, check-in history from the previous browser-local format is imported for habits that still exist on the account through authenticated `POST /api/v1/habit-tracker/checkins/import`.
