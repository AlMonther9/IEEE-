# IEEE SVU SB — Supabase Auth Email Templates & Resend SMTP Setup

## 1. Connect Resend to `ieee-svu-sb.org` (Free Tier: 3,000 emails/mo)

1. Sign up / log in at https://resend.com and go to **Domains → Add Domain**.
2. Enter `ieee-svu-sb.org` (or `mail.ieee-svu-sb.org` if you prefer a subdomain — apex `ieee-svu-sb.org` lets you send from `noreply@ieee-svu-sb.org`).
3. Copy the DNS records Resend shows (**MX**, **TXT / SPF**, and **DKIM CNAMEs**) into **Namecheap → Domain List → Manage → Advanced DNS** (or Vercel DNS if your nameservers point to Vercel).
4. Click **Verify DNS Records** in Resend until status turns **Verified** (usually 2–5 minutes).
5. Go to **Resend → API Keys → Create API Key** (permission: **Sending access**, domain: `ieee-svu-sb.org`) and copy the `re_...` key.

## 2. Configure Custom SMTP in Supabase

Go to **Supabase Dashboard → Authentication → Notifications → SMTP Settings** and toggle **Enable Custom SMTP** on:

| Field | Value |
| --- | --- |
| **Sender email** | `noreply@ieee-svu-sb.org` |
| **Sender name** | `IEEE SVU SB` |
| **Host** | `smtp.resend.com` |
| **Port number** | `465` *(or `587`)* |
| **Username** | `resend` *(literal word `resend`)* |
| **Password** | `re_...` *(your Resend API key)* |

Click **Save**.

## 3. Paste the Branded HTML Templates into Supabase

Go to **Supabase Dashboard → Authentication → Emails (Templates)** and paste each file:

| Supabase Template | Recommended Subject | HTML File |
| --- | --- | --- |
| **Confirm signup** | `Verify your IEEE SVU SB account` | `confirm-signup.html` |
| **Reset password** | `Reset your IEEE SVU SB password` | `reset-password.html` |
| **Change email address** | `Confirm your new email address — IEEE SVU SB` | `change-email.html` |

## 4. Verify Redirect URLs in Supabase

Under **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://ieee-svu-sb.org`
- **Redirect URLs:** `https://ieee-svu-sb.org/**`

