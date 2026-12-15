# CLAUDE.md — Western Sales Club Website

## Project

**Western Sales Club (WSC)** — student-run sales org at Western University.

- **Live site**: westernsalesclub.ca
- **Repo**: https://github.com/UWO-TSI/wsc-website
- **Deployment**: Vercel + GoDaddy domain
- **Affiliation**: Tethos (formerly TSI, Tech for Social Impact)

**Pages**: Home, About, Executive Team, Events, Partners (Sponsors), Contact, Terms, Privacy Policy
**Protected**: `/admin` is sign-in only (Google OAuth plus mandatory TOTP 2FA) and opens the site in edit mode; `/admin/settings` holds admin accounts, roles and areas. Invite-only by Google email; access does not expire. See `supabase/README.md`.

---

## Design System — read before ANY UI work

The site is being rebuilt on **WSC Floor**, which lives in `design-system/`.

| File | What |
| ---- | ---- |
| `design-system/floor.html` | The live visual reference. **Open it in a browser first.** Palette, type, corners, elevation, all eleven motion sequences running, the signature texture, a card per component. |
| `design-system/README.md` | The four rules, colour, type, corners, elevation, layout, alignment, the texture, and the protocol for extending the system. |
| `design-system/tokens.css` | What the app consumes. Replaces the `@theme` block in `src/app/globals.css`. |
| `design-system/motion.md` | The eleven named motion sequences with code, and the two loops. |
| `design-system/components.md` | Component inventory, mapped to the files in `src/components/`. |
| `design-system/adoption.md` | **Start here for code.** What the app already provides: token utilities, the primitives in `src/components/ui/`, how to run a sequence, and the data decisions taken during adoption. |

**Never design a component freehand.** When something you need is not in the system: compose it from existing components, spend only existing tokens, reuse one of the eleven sequences, then add its card to `floor.html` in the same change. Do not invent a colour, a radius, a duration, or a one-off animation. Do not add a border to separate anything.

Headline rules: one theme (Showroom, white and velvet), no borders anywhere (the focus ring is the only outline), the accent is velvet, four type roles only, every title is Archivo all-caps, sections are full-width containers 2px apart, and motion arrives and stops.

---

## Tech Stack

| Layer | Technology |
| ----- | ---------- |
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 — CSS-first `@theme` in `globals.css`, **no `tailwind.config.js`** |
| Animation | Framer Motion + Lenis. GSAP was removed: it was only ever used for Scroll Scrub, which the site no longer spends. Reinstall it on the one route that needs it if that changes. |
| Backend | Supabase |
| Contact | EmailJS (`service_qwpe0fl` / `template_lt8anmn`) |

---

## Design Language
Moved verbatim to `docs/CLAUDE-reference.md` (same heading). Read it before working in this area.

## Supabase — Critical Rules

### Storage Buckets

| Bucket | Purpose | DB Column |
| ------ | ------- | --------- |
| `headshots` | Executive portraits | `executives.headshot_path` |
| `sponsor-logos` | Sponsor logos | `sponsors.logo_path` |
| `gallery` | Gallery photos (no page shows them; no editor) | `gallery_photos.image_path` |
| `site-images` | The photo slots in `src/lib/image-slots.ts`, and the home format card photos | `site_images.object_name`, `event_formats.image_path` |

### Tables

| Table | Visibility column |
| ----- | ----------------- |
| `events` | `published` |
| `sponsors` | `active` |
| `executives` | `visible` |
| `gallery_photos` | `visible` |
| `site_stats` | `visible` |
| `event_formats` | `visible` |

Also `site_content` (every editable string, admins UPDATE `value` only), `site_images` (slot to object), `exec_groups` (roles), `admins`, `admin_invites`, `admin_audit`.

### Hard Rules

1. **Never touch `supabase/`** — production migrations, RLS, security policies
2. **Object names only in DB** — always call `getPublicUrl(bucket, objectName)` at runtime, never store full URLs
3. **`deleteContentItem` is storage-first** — delete storage file before DB row; 3-retry on DB delete. Do not change order.
4. **Public pages read on the server; edit mode and `/admin` read in the browser.** Public reads go through `src/lib/content/server.ts` only: tagged fetches cached for 5 minutes, and Publish calls `/api/revalidate` to rebuild the pages that read the tables it wrote. Each page passes the rows to its client view as `initialData`. A failed read throws; never render a stand-in value.
5. **`is_admin()` RPC is the only admin check** — never replace with JWT claims or localStorage
6. **RLS stays enabled** — do not disable or bypass
7. **Anon key only**, in the browser and on the server. Never use the service role key in the app.
8. **The database value is the only value shown.** No compiled-in fallbacks for copy, lists or photos. `SITE_CONTENT[key].value` in `src/lib/site-content-defaults.ts` is the seed for a new key's row and is never rendered.

### Environment Variables

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=
```

---

## Skills

| Skill | When to use |
| ----- | ----------- |
| `/frontend-design` | Building or significantly modifying any UI component or page |
| `/responsive` | After any component is built; anytime layout/nav/grid work is done |
| `/animate` | Adding micro-interactions, scroll reveals, hover states |
| `/motion` | Working with Framer Motion or GSAP directly |
| `/audit` | Comprehensive accessibility, performance, responsive audit |
| `/polish` | Final alignment, spacing, and consistency pass |
| `/harden` | Error handling, empty states, edge cases (missing images, network failures) |
| `/optimize` | Bundle size, image loading, render perf — target Lighthouse 90+ |
| `/critique` | UX critique on a completed page |
