# Frontend Integration — GitHub Issues Pack (Tracks 1–3)

> [!IMPORTANT]
> **Strict UI Rule for All Issues:** Do **not** redesign existing components or build placeholder dashboards/pages that are waiting on the UI team. Every "Ready" issue below wires Supabase `services/` strictly into UI that already exists in the repository (or builds UI-agnostic hooks/middleware).

---

## Repo UI Readiness Audit

| Area                                            | Current State in Repo                                               | Issue Status                                                |
| :---------------------------------------------- | :------------------------------------------------------------------ | :---------------------------------------------------------- |
| `/login`, `/create-account`, `/reset-password`  | **UI built** (forms & validation ready; placeholder submit message) | **Ready Now** (Track 1)                                     |
| Auth Context & Protected Route Middleware       | Logic-only (no UI required)                                         | **Ready Now** (Track 1)                                     |
| `/events`, `/events/[id]`, Landing `LatestNews` | **UI built** (hardcoded `eventsData` & `EventHero`)                 | **Ready Now** (Track 2)                                     |
| `/sponsors`, Landing `Sponsors` marquee         | **UI built** (hardcoded `sponsorsData`)                             | **Ready Now** (Track 2)                                     |
| `Footer` Newsletter Form                        | **UI built** (`<form>` with email input & Subscribe button)         | **Ready Now** (Track 2)                                     |
| `/about` Committees Drawer                      | **UI built** (`CommitteeDetailsDrawer` with "Join us" CTA)          | **Ready Now** (Track 2)                                     |
| `Navbar` logged-in menu / notification bell     | Waiting on UI design                                                | **Deferred (`blocked-on-ui`)**                              |
| `/join` (`app/(public)/join/page.tsx`)          | Placeholder `<h1>Join Us</h1>`                                      | **Logic Hook Ready Now; Page UI `blocked-on-ui`** (Track 3) |
| `/profile` (`app/(protected)/profile/page.tsx`) | Placeholder `<h1>Profile</h1>`                                      | **Logic Hook Ready Now; Page UI `blocked-on-ui`** (Track 3) |
| `/admin` (`app/(protected)/admin/page.tsx`)     | Placeholder `<h1>Admin Dashboard</h1>`                              | **Deferred to Track 5 (`blocked-on-ui`)**                   |

---

## Track 1 — Auth, Session & Route Protection _(Ready Now)_

### `[FEAT]: Set up AuthProvider, useAuth hook, and protected route middleware`

**Labels:** `frontend` · `track-1-auth` · `integration` · `priority: high` · `ready`  
**Branch Convention:** `feat/<issue-number>/setup-auth-provider-and-middleware`  
**UI Impact:** None (logic/provider only; keeps existing layout untouched)

#### Goal

Provide a shared client-side auth state across the app and protect `/(protected)/*` routes (`/profile`, `/admin`) using Supabase SSR cookies so logged-out visitors are redirected to `/login`.

#### Files to Create / Modify

- Create `providers/authProvider.tsx` (wrap `{children}` inside `app/layout.tsx` without altering layout markup)
- Create `hooks/useAuth.ts`
- Create `proxy.ts` (or `middleware.ts` matching Next.js 16 convention) using `updateSession` from `lib/supabase/middleware.ts`

#### Services to Use

- `createClient` from `@/lib/supabase`
- `getCurrentUser`, `getMyAccessContext`, `signOut` from `@/services/auth.service`

#### Acceptance Criteria

- [ ] `AuthProvider` initializes on mount via `getCurrentUser()` and `getMyAccessContext()`, exposing `{ user, access, isLoading, signOut, refreshAuth }`.
- [ ] Subscribes to `supabase.auth.onAuthStateChange` so signing in/out updates context everywhere immediately (and unsubscribes on unmount).
- [ ] `useAuth()` throws a clear error if used outside `AuthProvider`.
- [ ] Route middleware refreshes Supabase cookies via `updateSession(request)` on matched requests and redirects unauthenticated users away from `/profile` and `/admin` to `/login?next=<pathname>`.
- [ ] Redirects authenticated users away from `/login` and `/create-account` to `/` (or `?next`).
- [ ] Does **not** break `/api-docs` in local development.
- [ ] `npx tsc --noEmit` and `npm run lint` pass with zero errors.

---

### `[FEAT]: Connect Create Account form to Supabase signUp`

**Labels:** `frontend` · `track-1-auth` · `integration` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-create-account-signup`  
**UI Impact:** Existing UI only — keep all inputs, icons, and styling in `components/auth/CreateAccountForm.tsx` unchanged.

#### Goal

Replace the placeholder `"All validations passed. Ready for backend integration."` handler in `CreateAccountForm` with a live call to `signUp()`.

#### Files to Modify

- `components/auth/CreateAccountForm.tsx`

#### Services to Use

- `signUp`, `resendConfirmationEmail` from `@/services/auth.service`
- Built-in callback route: `/auth/confirm` (`app/auth/confirm/route.ts`)

#### Acceptance Criteria

- [ ] On valid submit, calls `signUp({ email, password, fullName, university, faculty, emailRedirectTo: `${window.location.origin}/auth/confirm?next=/` })`.
- [ ] Note: Passing `fullName`, `university`, and `faculty` automatically populates `public.profiles` via the `handle_new_user` database trigger with role `'user'`.
- [ ] Adds `isSubmitting` loading state: disables submit button and shows `"Creating Account..."` while request is in flight.
- [ ] Displays normalized `error.message` in red text if Supabase returns an error (e.g., email already registered).
- [ ] Handles both Supabase email-confirmation modes cleanly:
  - If `data.session` exists → redirect to `/` (or `/profile`) via `useRouter()`.
  - If `data.session` is `null` (email confirmation required) → show a clear confirmation message instructing the user to check their inbox, plus a lightweight `"Resend confirmation email"` action calling `resendConfirmationEmail(email, `${window.location.origin}/auth/confirm?next=/`)`.
- [ ] Verify clicking the confirmation email activates the session via `/auth/confirm` and redirects to `/`.

---

### `[FEAT]: Connect Login form to Supabase signIn`

**Labels:** `frontend` · `track-1-auth` · `integration` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-login-signin`  
**UI Impact:** Existing UI only — keep `components/auth/LoginForm.tsx` layout and styling unchanged.

#### Goal

Replace the placeholder `"Credentials are valid. Ready for backend login integration."` handler in `LoginForm` with a live call to `signIn()`.

#### Files to Modify

- `components/auth/LoginForm.tsx`

#### Services to Use

- `signIn` from `@/services/auth.service`

#### Acceptance Criteria

- [ ] On valid submit, calls `signIn({ email: values.email, password: values.password })`.
- [ ] Adds `isSubmitting` loading state on the **Sign In** button (`"Signing in..."`) and prevents double submission.
- [ ] Renders `error.message` cleanly in red styling when credentials are invalid or email is unconfirmed.
- [ ] Reads `?error=confirmation_failed` query parameter (redirected from `/auth/confirm` if an email link expired/failed) and displays an inline message prompting the user to sign in or request a new link.
- [ ] On success, reads optional `?next=` query parameter (falling back to `/`), calls `router.push(nextUrl)` and `router.refresh()` so Server Components immediately see the new session cookie.
- [ ] Confirmed working end-to-end with `/api-docs` → **Load Active Session JWT** button after signing in.

---

### `[FEAT]: Connect Reset Password form to requestPasswordReset and recovery callback`

**Labels:** `frontend` · `track-1-auth` · `integration` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-reset-password`  
**UI Impact:** Existing UI only — keep `components/auth/ResetPasswordForm.tsx` styling consistent.

#### Goal

Replace the mocked success text in `ResetPasswordForm` with a live call to `requestPasswordReset()` and support completing the password update when a user returns from the Supabase recovery email link.

#### Files to Modify

- `components/auth/ResetPasswordForm.tsx`

#### Services to Use

- `requestPasswordReset`, `updatePassword` from `@/services/auth.service`
- `createClient` from `@/lib/supabase` (to detect `PASSWORD_RECOVERY` auth event)
- Built-in callback route: `/auth/confirm` (`app/auth/confirm/route.ts`)

#### Acceptance Criteria

- [ ] Submitting the email form calls `requestPasswordReset(email, `${window.location.origin}/auth/confirm?next=${encodeURIComponent('/reset-password?recovery=1')}`)`.
- [ ] Adds `isSubmitting` state and displays error or success feedback cleanly.
- [ ] When redirected back from `/auth/confirm` with `?recovery=1` (or when Supabase fires `PASSWORD_RECOVERY`), switches the form into "Set New Password" mode reusing the existing `Input` and yellow CTA button styles, validates password strength (matching `CreateAccountForm` rules), calls `updatePassword(newPassword)`, and redirects to `/login` on success.
- [ ] Requires `http://localhost:3000/**` to be added in Supabase Auth Redirect URLs (manual setup in Supabase Dashboard).

---

## Track 2 — Public Pages Live Data Integration _(Ready Now — Existing UI Only)_

### `[FEAT]: Configure Supabase image host and connect live Sponsors & Partners`

**Labels:** `frontend` · `track-2-public` · `integration` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-sponsors-and-partners`  
**UI Impact:** Existing UI only — preserve exact visual layout of `app/(public)/sponsors/page.tsx` and `components/landing/Sponsors.tsx`.

#### Goal

Allow `next/image` to load images hosted in Supabase Storage and replace hardcoded arrays in `/sponsors` and the Home page sponsors marquee with live Supabase data.

#### Files to Modify

- `next.config.ts`
- `app/(public)/sponsors/page.tsx`
- `components/landing/Sponsors.tsx`

#### Services to Use

- `createServerSupabaseClient` from `@/lib/supabase/server`
- `getActiveSponsors`, `getActivePartners` from `@/services/sponsors.service`

#### Schema-to-UI Mapping Notes

- Database `sponsors.tier` enum uses `"platinum" | "gold" | "silver"` whereas the existing UI `tierConfig` uses `"premium" | "gold" | "silver"`. Map `"platinum"` → `"premium"` styling (or display `"Platinum Sponsor"` while keeping the exact same yellow highlight styles).
- Wrap each `SponsorCard` / partner logo in `<a href={website_url} target="_blank" rel="noreferrer">` when `website_url` is non-null.

#### Acceptance Criteria

- [ ] Add `images: { remotePatterns: [{ protocol: "https", hostname: "ahsuotyyaxdrrgxndjjl.supabase.co", pathname: "/storage/v1/object/public/**" }] }` to `next.config.ts`.
- [ ] `/sponsors` fetches `getActiveSponsors(undefined, supabase)` and `getActivePartners(supabase)` on the server, grouping sponsors by tier (`platinum`, `gold`, `silver`).
- [ ] Empty states handled gracefully (e.g., hide empty tier sections instead of rendering broken grids; keep static fallback or clean empty message when DB has 0 rows).
- [ ] Home page `components/landing/Sponsors.tsx` renders active sponsor & partner names/logos from Supabase (with smooth marquee duplication preserved).
- [ ] `npm run build` succeeds without `next/image` hostname errors.

---

### `[FEAT]: Connect Events catalog and landing LatestNews to live published events`

**Labels:** `frontend` · `track-2-public` · `integration` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-events-catalog`  
**UI Impact:** Existing UI only — preserve `app/(public)/events/page.tsx`, `components/events/EventCard.tsx`, `components/events/FilterBar.tsx`, and `components/landing/LatestNews.tsx` designs.

#### Goal

Replace static `eventsData` imports with live published events fetched from `getPublishedEvents()`.

#### Files to Modify

- `app/(public)/events/page.tsx`
- `components/events/EventCard.tsx`
- `components/events/FilterBar.tsx`
- `components/landing/LatestNews.tsx`

#### Services to Use

- `getPublishedEvents` from `@/services/events.service`

#### Schema-to-UI Mapping Notes

- `EventRow` fields: `id`, `slug`, `title`, `description`, `category` (`"event" | "workshop" | "competition"`), `cover_image_url`, `location`, `starts_at`, `ends_at`, `registration_deadline`, `capacity`.
- Format `starts_at` cleanly for the date line on `EventCard` (e.g., `Intl.DateTimeFormat("en-US", { dateStyle: "medium" })`), and provide a safe fallback cover image (e.g. `/event/EventCover.jpg`) when `cover_image_url` is `null`.
- Map `category` badges: `"workshop"` → `"Workshop"`, `"competition"` → `"Competition"`, `"event"` → `"Event"` (add `"Event"` badge style matching `Workshop`).
- Derive `Upcoming` vs `Past` filter by comparing `new Date(event.ends_at ?? event.starts_at) >= new Date()`.
- **Important:** The `events` table does **not** have a `committee_id` column yet — keep the Committee dropdown cleanly hidden/disabled (with a `TODO` note) rather than breaking filtering.
- Link `EventCard` and `LatestNews` cards to `/events/${event.slug}` (or `/events/${event.id}` — coordinate with Issue 7).

#### Acceptance Criteria

- [ ] `/events` fetches live published events via `getPublishedEvents()`, with loading skeleton/indicator and error state.
- [ ] Category tabs (`All`, `Workshops`, `Competitions`, `Events`), search input, `Upcoming`/`Past` dropdown, and `Load More` pagination all work on live data.
- [ ] Home page `components/landing/LatestNews.tsx` fetches up to 3 latest published events via `getPublishedEvents({ limit: 3 })` and links to `/events/[slug]`.
- [ ] Graceful empty state when no events match filters or no published events exist yet.

---

### `[FEAT]: Connect Event Details page and Register Now button to Supabase`

**Labels:** `frontend` · `track-2-public` · `integration` · `priority: high` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-event-details-registration`  
**UI Impact:** Existing UI only — keep `components/events/EventHero.tsx` layout, sidebar, and button styling intact.

#### Goal

Make `/events/[id]` dynamically load the selected event from Supabase (by UUID or slug) and wire the existing **Register Now** button in the sidebar to real event registration & cancellation.

#### Files to Modify

- `app/(public)/events/[id]/page.tsx`
- `components/events/EventHero.tsx`

#### Services to Use

- `getEventById`, `getEventBySlug`, `registerForEvent`, `cancelMyEventRegistration`, `getMyEventRegistrations` from `@/services/events.service`
- `useAuth` from Track 1 (or `getCurrentUser` from `@/services/auth.service`)

#### Schema-to-UI Mapping Notes

- Populate Hero cover (`cover_image_url` with fallback `/event/EventCover.jpg`), category pill (`category`), title (`title`), **About Event** (`description`), sidebar **Date** (`starts_at`), **Time** (`starts_at` – `ends_at`), **Location** (`location`), and **Capacity** (`capacity` or `"Unlimited spots"`).
- **Do NOT invent new sections or break existing ones:** Since `schedule` and `speakers` tables do not exist in Supabase yet, keep the existing Event Schedule & Speakers sections as static fallback (or hide only if explicitly decided with UI lead).
- Wire the **Share** button (`Share2` icon) to `navigator.share` / clipboard copy with brief feedback.

#### Registration Button States (Using the Existing Sidebar Button)

1. **Not signed in:** Clicking **Register Now** redirects to `/login?next=/events/<param>`.
2. **Registration closed / event ended** (`registration_deadline < now` or `(ends_at ?? starts_at) < now`): Disable button with label `"Registration Closed"`.
3. **Signed in & not registered:** Clicking calls `registerForEvent(event.id)`; shows loading state and surfaces DB errors cleanly (e.g., `"Event is full"` from `check_event_capacity` trigger).
4. **Already registered & not yet checked in (`attended === false`):** Show registered confirmation + allow cancelling via `cancelMyEventRegistration(registration.id)`.
5. **Already checked in (`attended === true`):** Show `"Attended ✓"` badge and disable cancellation (enforced by RLS).

#### Acceptance Criteria

- [ ] `app/(public)/events/[id]/page.tsx` reads `params.id`, resolves the event via `getEventBySlug` or `getEventById`, and calls `notFound()` if no published event matches.
- [ ] All 5 registration button states above work cleanly and persist across page reloads.
- [ ] Uses existing `components/events/EventHeroSkeleton.tsx` during loading.

---

### `[FEAT]: Connect Footer newsletter form to subscribeToNewsletter`

**Labels:** `frontend` · `track-2-public` · `integration` · `good first issue` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-footer-newsletter`  
**UI Impact:** Existing UI only — uses the `<form>` already built in `components/layout/Footer.tsx`.

#### Goal

Make the existing **Stay Updated** email form in the site footer actually subscribe users into `public.email_subscribers`.

#### Files to Modify

- `components/layout/Footer.tsx` (extract a small `"use client"` `NewsletterForm` component so `Footer` itself can remain a Server Component!)

#### Services to Use

- `subscribeToNewsletter` from `@/services/newsletter.service`

#### Acceptance Criteria

- [ ] Submitting a valid email calls `subscribeToNewsletter(email)`.
- [ ] Works for **both** signed-out visitors (`anon`) and signed-in users (`authenticated`) without RLS errors (`subscribeToNewsletter` already handles `user_id` and omits `.select()`).
- [ ] Disables the button while submitting (`"Subscribing..."`).
- [ ] Shows concise inline success feedback (`"Subscribed! Thanks for joining."`) and resets the input, or displays an inline error message on failure.
- [ ] Visual layout and Tailwind classes of the footer remain identical.

---

### `[FEAT]: Connect live committee recruitment status to About committees drawer`

**Labels:** `frontend` · `track-2-public` · `integration` · `ready`  
**Branch Convention:** `feat/<issue-number>/integrate-committees-drawer-status`  
**UI Impact:** Existing UI only — preserves `components/about/OrganizationalArchitectureSection.tsx` and `components/about/CommitteeDetailsDrawer.tsx` layouts.

#### Goal

Fetch live committee records from `getCommittees()` to sync recruitment availability (`accepting_members`) and wire the existing **Join us** button inside `CommitteeDetailsDrawer`.

#### Files to Modify

- `components/about/OrganizationalArchitectureSection.tsx`
- `components/about/CommitteeDetailsDrawer.tsx`

#### Services to Use

- `getCommittees` from `@/services/committees.service`
- `useAuth` (to check `access?.isMember`)

#### Schema-to-UI Mapping Notes

- Static `committeeDetails.ts` holds UI copy not yet stored in Supabase (`tasks`, `achievements`, `stats`), while Supabase `committees` holds authoritative `(id, name, description, accepting_members)`.
- Match DB rows to static drawer data by normalized committee name (case-insensitive / code lookup), using DB `description` if non-null and falling back to static copy otherwise.

#### Acceptance Criteria

- [ ] Fetches `getCommittees()` once when `OrganizationalArchitectureSection` loads.
- [ ] Passes live `committeeId` and `acceptingMembers` boolean into `CommitteeDetailsDrawer`.
- [ ] Existing **Join us** CTA button behavior:
  - If `acceptingMembers === false` → disabled with label `"Applications Closed"`.
  - If user is already a branch member (`isMember === true`) → disabled with label `"Already a Member"`.
  - Otherwise → navigates to `/join?committee=<committeeId>` (or `/create-account` if unauthenticated).
- [ ] If DB has no matching committee rows yet, falls back gracefully without crashing the drawer.

---

## Next 6 Ready-to-Work Issues (After Issues #43–#51 — Zero UI-Team Conflicts)

> [!NOTE]
> All 6 issues below are **100% ready to assign right now** while the UI team finishes Figma designs for `/join`, `/profile`, `/member`, `/admin`, and the logged-in `Navbar`. None of them invent unapproved page layouts—they build the shared UX feedback layer, RBAC guards, and typed headless hooks so plugging in final UI takes minutes once designs land.

---

### `[FEAT]: Build friendly Supabase error mapper and custom Tailwind ToastProvider`

**Labels:** `frontend` · `ux` · `infrastructure` · `priority: high` · `ready`  
**Branch Convention:** `feat/<issue-number>/add-error-mapper-and-toast-provider`  
**UI Impact:** Reusable lightweight Tailwind toast overlay only (styled with existing `docs/design_system.md` tokens — does not modify any page layout).

#### Goal

Stop leaking raw Supabase/Postgres jargon (like `"Invalid login credentials"` or `42501`) to students, and give every form and mutation a consistent, auto-dismissing toast feedback system using a lightweight custom Tailwind `ToastProvider` (zero external toast packages)—including handling `?verified=1` after email confirmation.

#### Files to Create / Modify

- Create `lib/supabase/error-messages.ts` — maps `ServiceError` (`code` / `message`) to warm, plain-English UX copy
- Create `providers/toastProvider.tsx` & `hooks/useToast.ts` (lightweight custom Tailwind provider matching our dark/glass theme)
- Create `components/auth/AuthVerifiedToast.tsx` — listens for `?verified=1` on landing/auth redirects, shows a celebratory `"Email verified! Welcome to IEEE SVU."` toast, and cleans `?verified=1` from the URL
- Modify `app/layout.tsx` — wrap children with `<ToastProvider>` and mount `<AuthVerifiedToast />`

#### Error Mappings to Cover

- `"Invalid login credentials"` → `"Incorrect email or password. Please double-check and try again."`
- `"Email not confirmed"` → `"Please verify your email first—check your inbox (and spam folder)."`
- `"User already registered"` → `"An account with this email already exists. Try signing in instead."`
- `"Event is full"` → `"Sorry, this event has reached full capacity."`
- Postgres `23505` (unique violation) → context-friendly duplicate message (e.g., already registered / already subscribed)
- Postgres `42501` (RLS/permission denied) → `"You don't have permission to perform this action."`
- Rate limit (`429` / `"over_email_send_rate_limit"`) → `"Too many requests. Please wait a minute and try again."`

#### Acceptance Criteria

- [ ] `getFriendlyErrorMessage(error: ServiceError, context?: string): string` handles Auth, PostgREST, Storage, and network errors cleanly with safe fallback text.
- [ ] `useToast()` exposes `toast.success(...)`, `toast.error(...)`, `toast.info(...)` with auto-dismiss (~5s) and manual close button.
- [ ] Visiting `/?verified=1` triggers a success toast once and strips `verified` from the URL via `router.replace`.
- [ ] Accessible (`aria-live="polite"` / `role="status"` for success, `role="alert"` for error).
- [ ] `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with zero errors.

---

### `[FEAT]: Build RoleGuard components and server-side RBAC portal guards`

**Labels:** `frontend` · `security` · `track-3-portal` · `priority: high` · `ready`  
**Branch Convention:** `feat/<issue-number>/add-role-guard-and-server-rbac`  
**Depends On:** `useAuth` (Issue #43 / PR #60) for client guard; standalone on server.  
**UI Impact:** None — pure authorization wrapper components and server helpers.

#### Goal

Enforce the 6-level role hierarchy documented in `ROLES_AND_PERMISSIONS.md` (`Visitor`, `user`, `member`, `hr`, `admin`, `super_admin`) consistently on both Server Components and Client Components before `/profile`, `/member`, and `/admin` UI screens are built.

#### Files to Create

- Create `lib/auth/roles.ts` — pure role hierarchy helpers (`hasMinRole(role, minRole)`, `ROLE_LABELS`, `ROLE_LEVELS`)
- Create `lib/auth/server-guard.ts` — `requireServerAuth(redirectTo?)` and `requireServerRole(minRole, fallbackPath?)` using `createServerSupabaseClient()` + `getMyAccessContext()` + Next.js `redirect()`
- Create `components/auth/RoleGuard.tsx` — client guard `<RoleGuard minRole="staff" fallback={...}>` and lightweight conditional UI helper `<RequireRole minRole="admin">` for hiding/showing buttons and tabs

#### Services to Use

- `createServerSupabaseClient` from `@/lib/supabase/server`
- `getCurrentUser`, `getMyAccessContext` from `@/services/auth.service`

#### Acceptance Criteria

- [ ] `hasMinRole` strictly mirrors Supabase helpers: `member` (`member+`), `hr` (`hr+` = `isStaff`), `admin` (`admin+`), `super_admin` (`super_admin` only).
- [ ] `requireServerRole("hr")` redirects signed-out visitors to `/login?next=...` and redirects signed-in non-staff users safely to `/` (or `/profile`).
- [ ] `<RoleGuard>` handles loading state cleanly without flashing protected content before `access` resolves.
- [ ] Includes concise JSDoc and unit/type usage examples matching `ROLES_AND_PERMISSIONS.md`.
- [ ] `npx tsc --noEmit` and `npm run lint` pass cleanly.

---

### `[FEAT]: Build headless Join Us application and Member Hub hooks`

**Labels:** `frontend` · `track-3-portal` · `hooks` · `ready`  
**Branch Convention:** `feat/<issue-number>/build-join-and-member-hub-hooks`  
**UI Impact:** None — pure TypeScript hooks in `hooks/`, zero JSX/page changes.

#### Goal

Build the complete client state and validation logic for the **Join Us** application flow and the **Member Hub** so the moment UI delivers `/join` and `/member` designs, components only need to bind props.

#### Files to Create

- Create `hooks/useJoinApplication.ts`
- Create `hooks/useMemberHub.ts`

#### Services to Use

- `getCommittees` from `@/services/committees.service`
- `getMyApplications`, `submitMembershipApplication`, `getMyMemberRecord` from `@/services/membership.service`
- `uploadMyCv`, `getCvSignedUrl` from `@/services/storage.service`
- `getInternalAnnouncements` from `@/services/announcements.service`
- `getMyAccessContext` from `@/services/auth.service`

#### Acceptance Criteria

- [ ] `useJoinApplication()` loads `openCommittees` (`getCommittees({ acceptingOnly: true })`), `myApplications`, and `canApply` (`!isMember && openCommittees.length > 0`).
- [ ] `submitApplication({ committeeId, cvFile? })` validates CV files client-side before upload (**max 5 MB**; **PDF, DOC, DOCX** per `ROLES_AND_PERMISSIONS.md`), uploads via `uploadMyCv()`, calls `submitMembershipApplication()`, and refreshes `myApplications`.
- [ ] Exposes `openCv(path)` returning a temporary signed URL via `getCvSignedUrl()`.
- [ ] `useMemberHub()` loads the member's `memberRecord` (`getMyMemberRecord`) and `announcements` (`getInternalAnnouncements`), with filter support by `audience` (`all | committee | selected_members`) and safe handling when called by non-members.
- [ ] `npx tsc --noEmit` and `npm run lint` pass with zero errors.

---

### `[FEAT]: Build headless Profile, My Events, and My Certificates hooks`

**Labels:** `frontend` · `track-3-portal` · `hooks` · `ready`  
**Branch Convention:** `feat/<issue-number>/build-profile-and-activities-hooks`  
**UI Impact:** None — pure TypeScript hooks in `hooks/`, zero JSX/page changes.

#### Goal

Encapsulate all authenticated user portal data—profile editing, avatar/CV uploads, registered events with cancel guardrails, and downloadable PDF certificates—into clean, reusable hooks ready for `/profile`.

#### Files to Create

- Create `hooks/useProfilePortal.ts`
- Create `hooks/useMyActivities.ts`

#### Services to Use

- `getMyProfile`, `updateMyProfile` from `@/services/profiles.service`
- `uploadAvatar`, `uploadMyCv`, `getCvSignedUrl`, `getCertificateSignedUrl` from `@/services/storage.service`
- `getMyEventRegistrations`, `cancelMyEventRegistration` from `@/services/events.service`
- `getMyCertificates` from `@/services/certificates.service`

#### Acceptance Criteria

- [ ] `useProfilePortal()` exposes `{ profile, isLoading, isSaving, error, saveProfile, changeAvatar, changeCv, openCv, refetch }`.
- [ ] `saveProfile` strictly accepts `ProfileSelfUpdatePayload` (never touches read-only `email`, `role`, `committee_id`, `position_title`, or `member_since`).
- [ ] `changeAvatar(file)` validates **max 2 MB** & **JPEG/PNG/WebP**, uploads via `uploadAvatar()`, then persists `avatar_url` via `updateMyProfile()`.
- [ ] `useMyActivities()` exposes `{ registrations, certificates, isLoading, error, cancelRegistration, downloadCertificate, refetch }`.
- [ ] Each registration item includes derived `canCancel` (`!item.event_attendance?.attended`), preventing UI calls that RLS would reject after check-in, and `downloadCertificate(fileUrl)` resolves a fresh signed PDF URL via `getCertificateSignedUrl()`.
- [ ] `npx tsc --noEmit` and `npm run lint` pass cleanly.

---

### `[FEAT]: Build headless Notifications inbox and live unread badge hook`

**Labels:** `frontend` · `track-3-portal` · `hooks` · `ready`  
**Branch Convention:** `feat/<issue-number>/build-notifications-hook`  
**UI Impact:** None — pure TypeScript hook in `hooks/`, zero JSX/page changes.

#### Goal

Power both the upcoming Navbar notification bell badge and the Profile notifications inbox with optimistic read/dismiss actions and live updates when new notifications arrive.

#### Files to Create

- Create `hooks/useNotifications.ts`

#### Services to Use

- `getMyNotifications`, `getUnreadNotificationCount`, `markNotificationRead`, `markAllNotificationsRead`, `deleteMyNotification` from `@/services/notifications.service`
- `createClient` from `@/lib/supabase` (for optional Realtime channel / focus refetch)

#### Acceptance Criteria

- [ ] Exposes `{ notifications, unreadCount, isLoading, error, markRead, markAllRead, dismiss, refetch }`.
- [ ] `markRead(id)`, `markAllRead()`, and `dismiss(id)` update local state and `unreadCount` optimistically and roll back cleanly if Supabase returns an error.
- [ ] Only fetches when the user is authenticated (cleanly resets to `[]` and `0` when signed out).
- [ ] Refreshes unread count on window focus (and optionally subscribes to Postgres Changes on `notification_recipients` filtered by `user_id=eq.<uid>`, properly unsubscribing on unmount).
- [ ] `npx tsc --noEmit` and `npm run lint` pass cleanly.

---

### `[FEAT]: Build headless Staff/HR Dashboard hooks (KPIs, Recruitment, Attendance & Broadcasts)`

**Labels:** `frontend` · `track-5-admin` · `hooks` · `ready`  
**Branch Convention:** `feat/<issue-number>/build-staff-dashboard-hooks`  
**UI Impact:** None — pure TypeScript hooks in `hooks/admin/`, zero JSX/page changes.

#### Goal

Prepare the data and mutation hooks for the upcoming Staff/HR & Admin Dashboard (`/admin`) so the team can wire KPI cards, recruitment review, event check-in, certificate issuance, and targeted broadcasts as soon as Dashboard Figma screens are finalized.

#### Files to Create

- Create `hooks/admin/useDashboardStats.ts` — wraps `getDashboardStats()` and `getEventAdminStats()`
- Create `hooks/admin/useRecruitmentManager.ts` — wraps `getAllApplications`, `reviewApplication`, `deleteApplication`, `getCvSignedUrl`, `getMembers`, `createMember`, `updateMember`, `deleteMember`, `updateProfileAsStaff`
- Create `hooks/admin/useEventOperations.ts` — wraps `getEventRegistrations`, `updateRegistrationStatus`, `markEventAttendance`, `getCertificatesByEvent`, `uploadCertificatePdf` (10 MB PDF validation), `issueCertificate`, `deleteCertificate`
- Create `hooks/admin/useCommunicationsManager.ts` — wraps `createAnnouncement`, `updateAnnouncement`, `deleteAnnouncement`, `sendNotification`, `getEmailSubscribers`, `setSubscriberStatus`, `getEmailLogs`

#### Acceptance Criteria

- [ ] Every hook exposes typed `{ data, isLoading, isMutating, error, refetch, ...actions }` using types from `@/types/database.types` and `@/services`.
- [ ] `useRecruitmentManager` supports filtering applications by `status` & `committeeId` and updates local state cleanly after `reviewApplication` (noting that setting `status: "active_member"` auto-promotes the applicant via DB trigger).
- [ ] `useEventOperations` validates certificate uploads (**max 10 MB**, `application/pdf`) before calling `uploadCertificatePdf(userId, file)` → `issueCertificate(...)`, and toggles attendance cleanly via `markEventAttendance()`.
- [ ] `useCommunicationsManager` validates `sendNotification` required target fields (`userIds` for `individual`, `committeeId` for `committee`, `eventId` for `event_registrants`) before invoking the RPC.
- [ ] `npx tsc --noEmit` and `npm run lint` pass cleanly.

---

## Deferred UI-Wiring Issues (`blocked-on-ui` — Unlock After UI Handoff)

- `[FEAT]: Wire final UI designs for /join, /profile, /member, and logged-in Navbar` *(uses Hooks from Issues above + `RoleGuard` + `useToast`)*
- `[FEAT]: Wire final UI designs for Staff/HR & Admin Dashboard (/admin)` *(uses `hooks/admin/*` + `RoleGuard` + `useToast`)*

---

## Recommended Parallel Assignment Plan (Next 6 Issues)

| Dev | Assign Next (Zero File Conflicts) |
| :--- | :--- |
| **Dev 1** | `[FEAT]: Build friendly Supabase error mapper and global Toast feedback system` |
| **Dev 2** | `[FEAT]: Build RoleGuard components and server-side RBAC portal guards` |
| **Dev 3** | `[FEAT]: Build headless Join Us application and Member Hub hooks` |
| **Dev 4** | `[FEAT]: Build headless Profile, My Events, and My Certificates hooks` |
| **Dev 5** | `[FEAT]: Build headless Notifications inbox and live unread badge hook` |
| **Dev 6** | `[FEAT]: Build headless Staff/HR Dashboard hooks (KPIs, Recruitment, Attendance & Broadcasts)` |
