# User Roles & Capabilities (UX Reference)

This guide explains every user level in the IEEE SVU Student Branch platform in plain product/UX terms—what each person sees, what they can click, and what the database automatically enforces behind the scenes.

---

## The 6 Access Levels at a Glance

The database stores five signed-in roles (`app_role` enum), plus unauthenticated visitors. Permissions stack upward:

| Level | Database Role | Who They Are | Main App Experience |
| :--- | :--- | :--- | :--- |
| **1. Visitor** | *(signed out)* | Any student, sponsor, or guest browsing the site | Public website: browse events, committees, news, sponsors/partners, and subscribe to the newsletter |
| **2. Registered User** | `user` | Signed-in student who is not yet an IEEE SVU member | Register for events, download earned event certificates, manage profile, receive notifications, and apply to join an open committee |
| **3. Branch Member** | `member` | Accepted IEEE SVU Student Branch member | Everything a Registered User can do, **plus** access to the Member Hub (internal announcements & own member card) |
| **4. HR / Staff** | `hr` | HR & operations team managing recruitment and attendees | Everything a Member can do, **plus** the Staff Dashboard: review join applications, schedule interviews, accept members, check in event attendees, issue certificates, post internal announcements, send notifications, and view logs/subscribers |
| **5. Admin** | `admin` | Branch leadership / web & content managers | Everything HR/Staff can do, **plus** full website management: create/publish events, publish news posts, manage committees, sponsors, partners, email templates, and upload public site images |
| **6. Super Admin** | `super_admin` | Platform owner / Branch Chair | Everything an Admin can do, **plus** the exclusive power to promote or change other users' roles |

> **Frontend Tip:** Call `getMyAccessContext()` from `@/services/auth.service` to get `{ role, isMember, isStaff, isAdmin, isSuperAdmin }` for showing/hiding nav items and dashboard tabs.

---

## Feature-by-Feature Capability Matrix

### Public Website & Discovery
| Action | Visitor | User | Member | HR | Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Browse published events & event details | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View all committees & see which ones are recruiting | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Read published & archived news articles | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View active sponsors & partners | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Subscribe an email to the newsletter | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Submit a "Become a Sponsor" application (with logo & optional brand guidelines) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

### Account, Profile & Personal Inbox
| Action | Visitor | User | Member | HR | Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Create account, sign in, reset password | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View & edit own profile (name, phone, university, faculty, student ID) | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Upload own profile photo (avatar) & personal CV | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Read own notifications, mark as read, or dismiss them | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View & download own issued event certificates | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |

### Events, Registration & Attendance
| Action | Visitor | User | Member | HR | Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Register for an open published event (with seat-limit check) | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View own registrations & attendance status | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Cancel own registration *(only before check-in)* | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View draft/cancelled/completed events & event analytics | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| View all attendees, change registration status, or remove registration | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Check attendees in/out (mark attendance) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Upload & issue PDF certificates to attendees | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Create, edit, publish, cancel, or delete events (including schedule, speakers & map link) | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |

### Joining IEEE SVU & Member Hub
| Action | Visitor | User | Member | HR | Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Apply to join an open committee & track own application status | ❌ | ✅ | ❌* | ❌* | ❌* | ❌* |
| View own branch member record | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Read internal announcements (all-branch, own committee, or personal) | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Review applications, download applicant CVs, schedule interviews | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Accept or reject applicants *(accepting promotes them to Member)* | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage member directory (add, edit, remove members) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Edit anyone's committee assignment, position title, or join date | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Post, target, edit, or delete internal announcements | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |

*\*Already-accepted members (`member` and above) cannot submit a new Join Us application.*

### Branch Operations, Content & Governance
| Action | Visitor | User | Member | HR | Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| View Staff KPI overview (members, events, certificates, applications) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Broadcast in-app notifications (to individuals, committee, registrants, or all) | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| View/manage newsletter subscribers & inspect email delivery logs | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| View reusable email templates | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| Create, edit, or delete email templates | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Create, edit, or delete committees & toggle recruitment open/closed | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Write, publish, archive, or delete news articles | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Add, reorder, hide, or delete sponsors & partners | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Review, update status/notes on, or delete sponsor applications | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Upload public website images (`site-media` bucket) | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| Change another user's role (`user` / `member` / `hr` / `admin` / `super_admin`) | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## Important UX Rules & Automatic Behaviors

Designers and frontend developers should reflect these built-in backend rules in UI states (disabled buttons, helpful tooltips, and confirmation toasts):

1. **Automatic Profile Creation**
   - When a visitor creates an account, their profile is created automatically with role `user`. Pass `fullName`, `university`, and `faculty` in `signUp()` so they are pre-filled immediately.
2. **Joining a Committee ("Join Us" Flow)**
   - Hide or disable the "Apply" button for users who are already members (`isMember === true`).
   - Only show committees with `accepting_members === true` as selectable options in the application form.
   - When HR schedules an interview or changes an application's status, the applicant **automatically receives an in-app notification**.
   - Marking an application as **Active Member** (`active_member`) automatically creates/updates their branch member record and upgrades their role from `user` to `member`.
3. **Event Registration Guardrails**
   - Registration is only allowed while an event is **published**, has not ended, has not passed its `registration_deadline`, and still has remaining `capacity`.
   - Registering automatically creates an attendance entry and sends a **"Registration confirmed"** notification.
   - Once staff check an attendee in (`attended === true`), the attendee can no longer cancel their registration—hide or disable the "Cancel Registration" button in the UI.
4. **Certificates Notification**
   - When staff upload and issue a certificate for an event attendee, the attendee automatically receives a **"New certificate available"** notification linking to their certificates page.
5. **Protected Profile Fields**
   - Users cannot edit their own **Email** or **Role** directly on the Profile page (display them as read-only badges).
   - Committee assignment, position title, and member-since date are read-only for normal users and editable only in the Staff dashboard.
6. **Super Admin Lockout Protection**
   - In the Role Management UI, disable the role dropdown on the Super Admin's own row—the database prevents changing your own role so the platform can never lose its last Super Admin.

---

## File Upload Limits (UX Reference)

| Asset Type | Storage Bucket | Allowed Formats | Max Size | Who Can Upload | Who Can View |
| :--- | :--- | :--- | :---: | :--- | :--- |
| Profile photo | `avatars` | JPEG, PNG, WebP | 2 MB | Signed-in user (own) | Public |
| Applicant / Profile CV | `cvs` | PDF, DOC, DOCX | 5 MB | Signed-in user (own) | Owner & HR / Admin (signed link) |
| Event certificate | `certificates` | PDF | 10 MB | HR / Admin / Super Admin | Recipient & HR / Admin (signed link) |
| Website media (covers/logos) | `site-media` | JPEG, PNG, WebP | 5 MB | Admin / Super Admin | Public |
| Sponsor application assets | `sponsor-applications` | PNG, SVG (logo), PDF (guidelines) | 10 MB | Anyone submitting sponsor form | Admin / Super Admin (signed link) |

