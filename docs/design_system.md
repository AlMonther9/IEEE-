# IEEE SVU SB Design System & Usage Guide

## Typography

- **Font Family**: `Plus Jakarta Sans` (`font-sans`, applied to `body` in `app/layout.tsx`).
- **Heading Weight Cap**: **Never use `font-extrabold` (`800`) or `font-black` (`900`)** on titles or headings — extra-bold weights pinch letter counters and break the visual balance of `Plus Jakarta Sans`.
- **Approved Weight Scale**:
  - `font-bold` (`700`): Page hero titles (`h1`) and major section headings (`h2`).
  - `font-semibold` (`600`): Card headings (`h3`), form labels, primary buttons, and active tab/dropdown labels.
  - `font-medium` (`500`): Navigation links, accordion questions, and interactive controls.
  - `font-normal` (`400`): Body copy and supporting descriptions.

## Theme Architecture

- **Public, Auth (`/login`, `/create-account`, `/reset-password`), & `/profile`**: Dark theme built on a continuous midnight-navy canvas (`#030B22` → `#02040A`). Wrap multi-section pages in a single unified vertical gradient that terminates at `#02040A` so sections never show horizontal gradient banding and blend seamlessly into `<Footer />` (`bg-gradient-secondary`).
- **Admin Dashboard (`/admin/**`)**: Light & Navy theme — `#f8fafc` / `#ffffff` content surfaces paired with `#010318` sidebar and `#0917a9` / `#0c1dda` primary accents.

## Brand Colors

| Color Name         | Hex       | Usage                                | Tailwind Class                             |
| :----------------- | :-------- | :----------------------------------- | :----------------------------------------- |
| **Primary Blue**   | `#1C4ED8` | Solid Buttons, Accents, Lines, Icons | `bg-primary-blue`, `text-primary-blue`     |
| **Primary Yellow** | `#FBBF24` | Highlights, Secondary CTAs           | `bg-primary-yellow`, `text-primary-yellow` |
| **Admin Navy**     | `#010318` | Dashboard Sidebar & Primary Text     | `bg-[#010318]`, `text-[#010318]`           |
| **Admin Royal**    | `#0917A9` | Dashboard Active Nav & Primary CTA   | `bg-[#0917a9]`, `text-[#0917a9]`           |

## Gradients

### 1. CTA Buttons

- **Blue Gradient (Primary CTA)**: `#1C4ED8` → `#012DC5` (`bg-gradient-blue-cta`)
- **Yellow Gradient (Secondary CTA)**: `#FDC700` → `#F0B100` (`bg-gradient-yellow-cta`)

### 2. Text Gradients

- **Header Gradient**: `#2537F3` → `#8690F8` (`bg-gradient-header`)
  ```tsx
  <span className="bg-gradient-header bg-clip-text text-transparent">
    Gradient Headline
  </span>
  ```

### 3. Backgrounds

- **Main Background**: Top to bottom `#030B22` → `#02040A` (`bg-gradient-main`)
- **Secondary Background**: Top to bottom `#02040A` → `#061231` (`bg-gradient-secondary`)

## Editorial Accents (No Pill Badges)

- **Avoid pill badges** (`rounded-full border bg-...`) for section eyebrows, metadata tags, department lists, role indicators, or tab switches — they read as generic AI templates.
- **Use architectural lines, underlines, and side lines instead**:
  - **Centered Hero Eyebrow**: Tapered flanking hairlines + crisp bottom underline (`border-b border-primary-blue/55 pb-1`).
  - **Left-Aligned Eyebrow**: Leading horizontal rule (`h-px w-8 bg-primary-blue`) beside uppercase tracked text.
  - **Metadata / Role Labels / Lists**: Vertical accent side line (`border-l-2 border-primary-blue pl-2.5`) and `1px` vertical dividers (`h-3 w-px bg-white/15`).
  - **Tabs**: Hairline rail (`border-b border-white/12`) with an active bottom underline indicator (`after:h-0.5 after:bg-primary-yellow`).

```tsx
{/* Hero eyebrow with flanking lines and underline */}
<div className="mx-auto flex items-center justify-center gap-4">
  <span aria-hidden="true" className="h-px w-10 bg-gradient-to-r from-transparent to-[#8690F8]/75" />
  <p className="border-b border-primary-blue/55 pb-1 text-xs font-semibold tracking-[0.2em] text-blue-200/95 uppercase">
    IEEE Egypt Section · Since Nov 2013
  </p>
  <span aria-hidden="true" className="h-px w-10 bg-gradient-to-l from-transparent to-[#8690F8]/75" />
</div>

{/* Side-line accent label */}
<span className="inline-flex border-l-2 border-primary-blue pl-2 text-xs font-semibold tracking-wide text-blue-200/90">
  Super Admin
</span>
```

## Dropdowns, Selects & Menus

- Always use the reusable components in `components/ui/select.tsx` (`SelectDropdown`, re-exported as `AdminSelect`) and `components/ui/dropdown-menu.tsx` (`DropdownMenu`) instead of native `<select>`.
- **Dark Glass (`tone="dark"`)**: Matches the Login/Signup frosted glass cards (`rounded-2xl border border-white/25 bg-[#060f28]/65 backdrop-blur-xl backdrop-saturate-150`, subtle glass sheen, `bg-white/12` focused items, `bg-white/15` separators).
- **Admin Light (`tone="light"`, Figma `11:6116`)**: `#ffffff` `14px` popover, `#e2e8f0` border, `#e7e9fe` selected fill, `#071079` semibold selected text, Figma SVG chevron & checkmark.
- **Zero-Flash Positioning**: Keep `modal={false}` default on `DropdownMenu`, never apply `hover:scale-*` on popover triggers, and animate from the Radix transform origin with `fill-mode-forwards` on close.

## Performance & Motion Restraint

- Avoid continuous WebGL / heavy canvas shaders on editorial sections; prefer pure CSS radial/linear gradients and lightweight animations respecting `prefers-reduced-motion`.
- In the Admin sidebar, keep icons outlined when inactive and filled when active.
