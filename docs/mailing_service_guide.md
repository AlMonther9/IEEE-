# IEEE SVU SB — Mailing Service Integration Guide

This guide documents how transactional authentication emails work on **`ieee-svu-sb.org`** (using **Supabase Auth** + **Resend Custom SMTP**), how much volume the free tier handles, how the branded templates are maintained, and how future Web Committees can manage or hand over the setup.

---

## 1. Architecture Overview

The platform uses a **zero-backend-route** email architecture:

```text
Next.js Frontend (ieee-svu-sb.org)
   │  (signUp / resetPasswordForEmail / updateUser)
   ▼
Supabase Auth (project: ahsuotyyaxdrrgxndjjl)
   │  (renders branded HTML template + sends via Custom SMTP)
   ▼
Resend SMTP (smtp.resend.com:465)
   │  (authenticated via SPF + DKIM on ieee-svu-sb.org)
   ▼
Student Inbox  ←  From: IEEE SVU SB <noreply@ieee-svu-sb.org>
```

- **No email secrets live in the frontend repo or Vercel env vars.** The Resend API key is stored **only** inside Supabase Dashboard → Authentication → SMTP Settings.
- **No paid email mailbox is required.** Verifying `ieee-svu-sb.org` via DNS (SPF + DKIM) authorizes Resend to send from any `@ieee-svu-sb.org` address (`noreply@ieee-svu-sb.org`) for \$0. Replies and support inquiries are directed to `svu.ieee.sb@gmail.com` in the email footer.

---

## 2. Capacity, Quotas & What It Handles

### Why Custom SMTP (Resend) Is Required
Supabase's default built-in mailer is capped at **~2 emails/hour** on the Free plan and **locks** HTML template editing. Connecting Resend via Custom SMTP solves both:
1. Unlocks full HTML email template editing on the **Supabase Free** plan.
2. Replaces the generic `noreply@mail.app.supabase.io` sender with **`IEEE SVU SB <noreply@ieee-svu-sb.org>`**.
3. Dramatically increases email capacity for recruitment drives and event launches.

### Current Free Tier Capacity (Resend Free)

| Metric | Free Tier Limit | What It Means for IEEE SVU SB |
| --- | --- | --- |
| **Monthly Quota** | **3,000 emails / month** | Comfortably covers a full semester of signups, password resets, and email updates. |
| **Daily Quota** | **100 emails / day** | Up to **100** new account verifications / password resets per 24-hour window. |
| **Send Rate** | **2 emails / second** | Smooth delivery with no queue bottleneck during normal campus traffic. |
| **Custom Domains** | **1 verified domain** | `ieee-svu-sb.org` |
| **Cost** | **\$0 / month** | Free indefinitely. |

> **Recruitment Spike Note:** During a major campus recruitment day or hackathon launch where **more than 100 new students** might sign up on the **same day**, watch the **Resend → Logs / Metrics** dashboard. If you expect >100 signups in a single 24-hour window, either:
> - Upgrade Resend temporarily for that month (**Pro: \$20/mo** → 50,000 emails/month, **no daily cap**), or
> - Space out announcement waves across 2–3 days.

---

## 3. Domain & DNS Configuration (`ieee-svu-sb.org`)

To keep high inbox deliverability (and stay out of Gmail's Spam folder), the following DNS records from **Resend → Domains → `ieee-svu-sb.org`** must remain active in the domain's DNS panel (**Namecheap → Advanced DNS** or **Vercel DNS**, wherever nameservers are managed):

- **DKIM (`TXT` / `CNAME` records):** Cryptographically signs outgoing emails from `ieee-svu-sb.org`.
- **SPF (`TXT` record on `send` subdomain) & `MX` record:** Authorizes Resend's mail servers to send on behalf of `ieee-svu-sb.org`.
- **DMARC (`TXT` record at `_dmarc`, recommended):** `v=DMARC1; p=none;` (helps Gmail/Outlook trust the domain).

> **Important:** Do **not** delete Resend's DNS records when changing hosting or updating Vercel records, or emails will immediately start failing or landing in Spam.

---

## 4. Supabase Custom SMTP Settings

Configured in **Supabase Dashboard → Authentication → Notifications → SMTP Settings** (`Enable custom SMTP: ON`):

| Setting | Value |
| --- | --- |
| **Sender email address** | `noreply@ieee-svu-sb.org` |
| **Sender name** | `IEEE SVU SB` |
| **Host** | `smtp.resend.com` |
| **Port number** | `465` *(SSL/TLS)* |
| **Username** | `resend` *(literal string `resend`)* |
| **Password** | Resend API Key (`re_...`, **Sending access** scoped to `ieee-svu-sb.org`) |

### Supabase URL Configuration
Verify under **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://ieee-svu-sb.org`
- **Redirect URLs:**
  - `https://ieee-svu-sb.org/**`
  - `http://localhost:3000/**` *(for local development)*

---

## 5. Branded HTML Email Templates

All 3 active Supabase Auth templates are version-controlled in [`supabase/email-templates/`](../supabase/email-templates/):

| Supabase Template | Subject Line | Source File | Required Variables |
| --- | --- | --- | --- |
| **Confirm sign up** | `Verify your IEEE SVU SB account` | [`confirm-signup.html`](../supabase/email-templates/confirm-signup.html) | `{{ .ConfirmationURL }}` |
| **Reset password** | `Reset your IEEE SVU SB password` | [`reset-password.html`](../supabase/email-templates/reset-password.html) | `{{ .ConfirmationURL }}` |
| **Change email address** | `Confirm your new email address — IEEE SVU SB` | [`change-email.html`](../supabase/email-templates/change-email.html) | `{{ .ConfirmationURL }}`, `{{ .NewEmail }}` |

### Rules When Editing Templates
1. **Use table layouts + inline CSS only** — Gmail, Outlook, and Apple Mail strip Tailwind classes and most `<style>` tags.
2. **Never use `.svg` images in emails** — Gmail and Outlook block SVGs. The templates use the hosted JPEG logo at `https://ieee-svu-sb.org/images/og-emblem.jpg`.
3. **Preserve exact brand colors:**
   - Header Navy: `#030b22`
   - Primary Blue CTA: `#1c4ed8` → `#012dc5`
   - Accent Yellow: `#fbbf24`
4. **Always keep the plain-text fallback URL box** below the CTA button in case a client blocks styled buttons.
5. **Preview locally** by opening any `.html` file in a browser, then copy-paste the full HTML into **Supabase → Authentication → Emails (Templates) → Source** and click **Save changes**.

---

## 6. Season Handover & Troubleshooting Checklist

### Handing Over to a New Web Committee
1. Grant the incoming Web Master access to:
   - **Namecheap** (domain & DNS for `ieee-svu-sb.org`)
   - **Resend** (sending domain `ieee-svu-sb.org` + API keys + delivery logs)
   - **Supabase** (project `ahsuotyyaxdrrgxndjjl`)
2. **To rotate the Resend API key** (recommended at each season handover):
   - Create a new **Sending access** API key in Resend.
   - Paste it into **Supabase → Authentication → SMTP Settings → Password** and click **Save changes**.
   - Test by requesting a password reset at `https://ieee-svu-sb.org/reset-password`.
   - Delete the old API key in Resend.

### Troubleshooting
- **Emails not arriving:** Check **Resend → Logs** first — it shows exact delivery status (`Delivered`, `Bounced`, `Rate limited`) and SMTP error details.
- **Verification link opens `localhost:3000`:** Check **Supabase → Authentication → URL Configuration → Site URL** and ensure it is set to `https://ieee-svu-sb.org`.
- **Hit the 100/day limit:** Wait for the daily UTC reset or upgrade Resend to Pro for the recruitment month.
- **Want to receive emails at `contact@ieee-svu-sb.org` for free?** Enable **Namecheap Email Forwarding** (free with the domain) to forward incoming mail to `svu.ieee.sb@gmail.com`.

