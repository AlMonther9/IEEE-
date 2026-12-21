---
name: design-system
description: >-
  IEEE SVU SB visual design system rules covering typography weights, dark vs.
  admin light themes, hairline/underline accents instead of pill badges, frosted
  glass dropdowns, and motion/performance standards. Load whenever creating,
  styling, or updating any UI page or component in this repository.
---

# IEEE SVU SB Design System Skill

Follow these mandatory UI and visual rules whenever authoring or modifying components in this repository. The canonical human-readable reference lives in [docs/design_system.md](../../../docs/design_system.md).

## 1. Typography Rules (`Plus Jakarta Sans`)

- **NEVER use `font-extrabold` (`800`) or `font-black` (`900`)** on titles, headings, or display text. Extra-bold weights distort the letterforms of `Plus Jakarta Sans`.
- Use **`font-bold` (`700`)** as the maximum weight for `h1` and `h2` display headings.
- Use **`font-semibold` (`600`)** for `h3` card/section titles, form labels, and active UI indicators; **`font-medium` (`500`)** for nav links, accordion questions, and controls.

## 2. Editorial Lines Over Pill Badges

- **Do NOT use rounded pill badges** (`rounded-full border bg-... px-3 py-1`) for section eyebrows, metadata chips, department lists, role tags, or tab groups — they read as generic AI slop.
- Prefer **hairlines, underlines, and vertical side lines**:
  - Centered eyebrows: tapered horizontal flanking rules (`h-px`) + crisp bottom underline (`border-b border-primary-blue/55 pb-1`).
  - Left-aligned eyebrows: leading horizontal accent line (`h-px w-8 bg-primary-blue` or `bg-primary-yellow`).
  - Role labels, metadata groups, and track cards: vertical left accent lines (`border-l-2`) and `1px` dividers (`w-px` / `divide-y divide-white/10`).
  - Tabs: hairline bottom rail (`border-b border-white/12`) with a crisp active underline bar (`after:h-0.5`).

## 3. Theme Separation & Seamless Canvas Blending

- **Public pages, Auth (`/login`, `/create-account`, `/reset-password`), & `/profile`**: Always Dark. Wrap multi-section dark pages in **one continuous vertical gradient** (`#030B22` → `#02040A`) rather than repeating `bg-gradient-main` on each section so there are zero horizontal seams and the page flows cleanly into `<Footer />` (`bg-gradient-secondary`, starting at `#02040A`).
- **Admin Dashboard (`/admin/**`)**: Light surfaces (`#f8fafc` / `#ffffff`) paired with Deep Navy sidebar (`#010318`) and Royal Blue (`#0917a9` / `#0c1dda`) active states. Keep sidebar icons outlined when inactive and filled when active.

## 4. Reusable Dropdown & Glass System

- Never introduce native `<select>` elements. Always use `SelectDropdown` / `AdminSelect` (`components/ui/select.tsx`) or `DropdownMenu` (`components/ui/dropdown-menu.tsx`).
- **`tone="dark"` (Public & Navbar)**: Match the Login/Signup frosted glass system (`rounded-2xl border-white/25 bg-[#060f28]/65 backdrop-blur-xl backdrop-saturate-150`, subtle glass sheen, `bg-white/12` item focus states, `bg-white/15` dividers).
- **`tone="light"` (Admin Dashboard — Figma `11:6116`)**: White `#ffffff` surface, `#e2e8f0` border, `#e7e9fe` selected fill, `#071079` semibold text, Figma SVG icons.
- **Zero-flash behavior**: Keep `DropdownMenu` `modal={false}` by default, never put `hover:scale-*` on popover/dropdown triggers, and keep `right-scroll-bar-position` on fixed full-width headers.

## 5. Performance & Visual Restraint

- Do not add continuous CPU/GPU-heavy WebGL shaders or full-screen animation loops to content sections; use pure CSS gradients, subtle radial glows, or static assets.
- Always honor `prefers-reduced-motion` (`motion-reduce:*` / `useReducedMotion()`).

## Quick Verification Checklist

Before finishing any UI change, verify:
1. Zero `font-extrabold` or `font-black` classes introduced.
2. No decorative pill badges used where hairlines, underlines, or side lines fit.
3. No native `<select>` elements or unstyled dropdowns introduced.
4. `npx.cmd tsc --noEmit` and `npm.cmd run lint` exit 0.

