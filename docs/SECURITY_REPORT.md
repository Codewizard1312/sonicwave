# SonicWave — Security & Privacy Report

- **Security Headers (`next.config.ts`)**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`.
- **Input Validation**: Zod schemas on Next.js POST routes; Pydantic models on FastAPI.
- **Database Security**: RLS enabled across all 35 tables in `supabase/migrations/001_sonicwave_schema.sql` with `auth.uid()` owner isolation and server-side `is_admin()`.
- **Privacy & Compliance**: JSON data export, account deletion, zero secrets committed, legal Audius streams only, no copyrighted scraping, PWA SW excludes external audio caching.
- **Auth Disclosure**: OAuth buttons stay disabled without configured credentials; production multi-user auth activates once Supabase Auth env vars are supplied.
