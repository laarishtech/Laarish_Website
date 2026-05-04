# laarish.com — Spec-Driven Development Specification

**Version:** 1.0
**Date:** April 2026
**Status:** Ready for Implementation
**Source of Truth:** [DEVELOPMENT_BRIEF.md](DEVELOPMENT_BRIEF.md)

> This is the engineering specification for laarish.com. It converts the Development Brief into deterministic, testable specs. Where this file conflicts with the Brief on copy or brand intent, the Brief wins. Where the Brief is silent on technical detail, this file is authoritative.

---

## 0. How to Use This Spec

1. Read Sections 1–4 first (Goals, Stack, IA, Design Tokens). Implement those before any pages.
2. Build components in Section 5 in the order listed — pages depend on them.
3. Build pages in Section 6 in the priority order: Super Teacher → Home → Journey → Programs → About → Contact.
4. Every PR must satisfy the Definition of Done in Section 11.
5. Anything ambiguous goes in Section 13 (Open Questions) — do not guess.

---

## 1. Project Goals & Success Criteria

| # | Goal | Measurable Outcome |
|---|------|---|
| G1 | Brand-faithful first impression | Visitor identifies "what Laarish is" within 5s (hero pass) |
| G2 | Capture Super Teacher waitlist signups | Form live on Day 1; submission emails reach team inbox |
| G3 | Funnel to shop subdomain | "Explore Kits" CTA persistent in nav and reachable from every page |
| G4 | Mobile-first delivery | Lighthouse Mobile Performance ≥ 90; LCP < 2s on 4G |
| G5 | SEO-ready launch | All 6 pages have unique meta tags; sitemap.xml + robots.txt submitted |

**Out of scope (explicit, do NOT build):** e-commerce/checkout, Vision Discovery app, Super Teacher LMS, blog/CMS, login/auth, multi-language. These live on subdomains or future phases.

---

## 2. Tech Stack Decision

**Chosen:** Option A — Pure HTML + CSS + JS (vanilla, no build step).

**Rationale:** Hostinger cPanel hosting, 6 static pages, no auth, no dynamic content other than two embedded forms. A build step adds complexity without payoff at this scale.

**Constraints this imposes:**
- No JSX, no SCSS preprocessor — write CSS directly with CSS custom properties.
- Reusable HTML chunks (header/footer) are hand-duplicated across pages OR included via a single `include.js` partial loader. Pick one and apply consistently.
- No npm dependencies in production. Dev tooling (e.g., Prettier, html-validate) is fine.

**File deliverables:**
```
/public_html/
  index.html              (Home /)
  programs.html           (/programs)
  journey.html            (/journey)
  super-teacher.html      (/super-teacher)
  about.html              (/about)
  contact.html            (/contact)
  404.html
  /assets/
    /css/
      tokens.css          (design tokens — Section 4)
      base.css            (reset, typography base)
      components.css      (Section 5)
      pages.css           (page-specific only)
    /js/
      main.js             (nav, scroll, partials)
      forms.js            (form validation + submission)
    /img/                 (WebP only, with PNG fallback for logo)
    /fonts/               (only if self-hosting; otherwise Google Fonts CDN)
  /favicon.ico
  /favicon.svg
  /robots.txt
  /sitemap.xml
```

---

## 3. Information Architecture

### 3.1 Routes

| Route | File | Page Title |
|---|---|---|
| `/` | `index.html` | Home |
| `/programs` | `programs.html` | Our Programs |
| `/journey` | `journey.html` | The Journey |
| `/super-teacher` | `super-teacher.html` | Super Teacher Program |
| `/super-teacher#waitlist` | anchor | Super Teacher → form |
| `/about` | `about.html` | About Us |
| `/contact` | `contact.html` | Contact |
| `/404` | `404.html` | Not Found |

> Hostinger note: configure `.htaccess` to serve `programs.html` at `/programs` (no extension). Same for the other 5 routes.

### 3.2 Global Navigation

**Header (sticky on scroll):**
- Logo (left) → `/`
- Nav: Home · Our Programs · The Journey · Super Teacher · About Us · Contact
- CTA buttons (right):
  - **Explore Kits** → `https://shop.laarish.com` (Yellow `#FFD200` bg, Navy `#1A1433` text). Until shop is live, link to `/programs#kits`.
  - **Join Super Teacher Waitlist** → `/super-teacher#waitlist` (Teal `#00C9A7` bg, White text)

**Mobile (<768px):** hamburger menu, full-screen overlay, CTA buttons stacked at bottom of overlay.

**Footer (every page):**
- Column 1: Logo + tagline ("Play that quietly builds their future.")
- Column 2: Sitemap links (all 6 routes)
- Column 3: Contact (email, address, WhatsApp link if provided)
- Column 4: Subdomain links (shop, superteacher, app — placeholders OK)
- Bottom row: © 2026 Laarish Experiential Toys LLP · Bengaluru, India · Privacy · Terms

---

## 4. Design Tokens

All tokens live in `assets/css/tokens.css` as CSS custom properties on `:root`.

### 4.1 Colors

```css
:root {
  --color-yellow:   #FFD200;
  --color-navy:     #1A1433;
  --color-teal:     #00C9A7;
  --color-orange:   #FF6B2B;
  --color-purple:   #9B7FE8;
  --color-green:    #5BC470;
  --color-cream:    #FFF8E7;   /* default page bg */
  --color-white:    #FFFFFF;   /* cards only */

  /* Semantic aliases */
  --bg-page:        var(--color-cream);
  --bg-card:        var(--color-white);
  --text-primary:   var(--color-navy);
  --text-on-dark:   var(--color-white);
  --cta-primary-bg: var(--color-yellow);
  --cta-primary-fg: var(--color-navy);
  --cta-secondary-bg: var(--color-teal);
  --cta-secondary-fg: var(--color-white);
}
```

**Rules:**
- Page background is `--color-cream`. Pure white only on cards.
- No CSS gradients between palette colors (Brief §3.3).
- Max 3 palette colors per section (1 lead, 1 support, 1 accent).

### 4.2 Typography

Load from Google Fonts in `<head>` of every page:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@700;800&family=Poppins:wght@400;500;600&family=Playfair+Display:ital@1&display=swap" rel="stylesheet">
```

```css
:root {
  --font-heading: 'Nunito', system-ui, sans-serif;
  --font-body:    'Poppins', system-ui, sans-serif;
  --font-accent:  'Playfair Display', Georgia, serif;

  /* Type scale (desktop; clamp() for fluid) */
  --fs-h1:   clamp(2.5rem, 5vw, 4.5rem);     /* 40–72px */
  --fs-h2:   clamp(2rem, 3.5vw, 3rem);       /* 32–48px */
  --fs-h3:   clamp(1.5rem, 2.5vw, 2rem);     /* 24–32px */
  --fs-body: 1rem;                            /* 16px */
  --fs-body-lg: 1.125rem;                     /* 18px */
  --fs-button: 1rem;
  --fs-caption: 0.875rem;                     /* 14px */
  --fs-quote: clamp(1.25rem, 2vw, 1.5rem);   /* 20–24px */

  --lh-tight: 1.2;
  --lh-body:  1.6;
}
```

**Usage rules:**
- H1: Nunito ExtraBold (800), `--lh-tight`, `--text-primary`
- H2/H3: Nunito Bold (700)
- Body: Poppins Regular (400), `--lh-body`
- Buttons: Poppins SemiBold (600)
- Pull quotes / taglines: Playfair Display 400 italic — **never** body copy

### 4.3 Spacing & Layout

```css
:root {
  --space-1: 0.25rem;   /*  4px */
  --space-2: 0.5rem;    /*  8px */
  --space-3: 1rem;      /* 16px */
  --space-4: 1.5rem;    /* 24px */
  --space-5: 2rem;      /* 32px */
  --space-6: 3rem;      /* 48px */
  --space-7: 4rem;      /* 64px */
  --space-8: 6rem;      /* 96px */

  --container-max: 1280px;
  --container-pad: clamp(1rem, 4vw, 2rem);

  --radius-sm: 0.5rem;    /*  8px — buttons, inputs */
  --radius-md: 1rem;      /* 16px — cards */
  --radius-lg: 1.5rem;    /* 24px — hero panels */

  --shadow-card: 0 4px 20px rgba(26, 20, 51, 0.08);
}
```

### 4.4 Breakpoints

Mobile-first; min-width media queries.

| Token | Min width | Target device |
|---|---|---|
| `--bp-sm` | 480px | large phone |
| `--bp-md` | 768px | tablet |
| `--bp-lg` | 1024px | small laptop |
| `--bp-xl` | 1280px | desktop |

Design verified on: 375 (iPhone SE), 768 (iPad), 1280+ (desktop).

### 4.5 Motion

- Default transition: `200ms ease-out` for hover, focus, expand/collapse.
- Respect `prefers-reduced-motion: reduce` — disable all non-essential transitions and the Infinity Loop animation.

---

## 5. Component Specifications

Components live in `assets/css/components.css`. Each component below has: purpose, markup contract, states, and acceptance criteria.

### 5.1 Button

**Variants:** `.btn--primary` (Yellow/Navy), `.btn--secondary` (Teal/White), `.btn--orange` (Orange/White, Super Teacher only), `.btn--ghost` (transparent, Navy border).

**Markup contract:**
```html
<a class="btn btn--primary" href="...">Explore Kits</a>
<button class="btn btn--secondary" type="submit">Join Waitlist</button>
```

**States:** default, hover (lift 2px + darker shade), focus (4px outline `--color-navy` at 50% opacity), active (no lift), disabled (50% opacity, `cursor: not-allowed`).

**Acceptance:**
- Min tap target 44×44px (mobile).
- Visible focus ring — never `outline: none` without replacement.
- Label uses Poppins SemiBold 16px.

### 5.2 Header / Nav

**Behavior:**
- Sticky on scroll; adds `.is-scrolled` class after 8px scroll → applies subtle shadow, slightly reduced height.
- Active route gets `.is-active` on the matching nav link (Navy underline 2px).
- Mobile: hamburger toggles `.nav-open` on `<body>`; full-screen overlay; ESC closes; focus trap while open.

**Acceptance:**
- Hamburger has `aria-expanded` and `aria-controls`.
- Nav links readable against Cream bg; sufficient contrast (WCAG AA).
- Sticky header does not cover anchor targets — use `scroll-margin-top: 96px` on `[id]` targets.

### 5.3 Stage Card (used in Journey + Home Section C)

A card representing one of the 5 developmental stages.

**Data shape (per stage):**
```js
{
  id: 'toddlers' | 'dream-makers' | 'mini-makers' | 'inventors' | 'legends',
  number: 1..5,
  name: 'Toddlers',
  ageBand: '0–4 yrs',
  leadColor: '--color-orange',     // see table below
  productExample: 'Keekoo sensory boards',
  tagline: 'Touch the world. Know it is yours.',
  skills: ['Sensory play', 'Motor skills', 'Colour recognition'],
}
```

**Lead colors (locked):**

| # | Stage | Lead Color (token) |
|---|---|---|
| 1 | Toddlers | `--color-orange` |
| 2 | Dream Makers | `--color-yellow` |
| 3 | Mini Makers | `--color-teal` |
| 4 | Inventors | `--color-purple` |
| 5 | Legends | `--color-navy` |

> Note: the Brief §2 lists multi-color palettes per stage; for single-card lead color use the table above (matches Home Section C wording in Brief §5.1).

**Markup contract:**
```html
<article class="stage-card" data-stage="toddlers" style="--stage: var(--color-orange)">
  <span class="stage-card__number">01</span>
  <h3 class="stage-card__name">Toddlers</h3>
  <p class="stage-card__age">0–4 yrs</p>
  <p class="stage-card__product">Keekoo sensory boards</p>
  <p class="stage-card__tagline">Touch the world. Know it is yours.</p>
</article>
```

**States:** default, hover/focus (expands to reveal skills list), `:focus-visible` ring.

### 5.4 Stage Journey Visual (the hero of the site)

The horizontal progression: Toddlers → Dream Makers → Mini Makers → Inventors → Legends.

**Spec:**
- Desktop (≥1024px): horizontal flex row, 5 stage cards with connecting line/path. Hover reveals expanded card.
- Tablet (768–1023px): horizontal scroll-snap carousel; one full card visible, peek of next.
- Mobile (<768px): scroll-snap carousel, one card per viewport, dots indicator.
- The connecting line shifts color in segments matching each stage's lead color.
- A subtle Infinity Loop SVG sits in the section background at 8% opacity.

**Acceptance:**
- Keyboard navigable: arrow keys cycle stages on desktop; tab order is left-to-right.
- `prefers-reduced-motion`: disable carousel auto-scroll if any.
- All 5 stage cards render before JS hydrates (progressive enhancement).

### 5.5 Pillar Card (Home Section D)

3 cards: Vision Discovery, Experiential Kits, Super Teacher Program.

| Pillar | Card BG | Title color | CTA |
|---|---|---|---|
| Vision Discovery | `--color-teal` | White | "Learn More" → `/programs#vision` |
| Experiential Kits | `--color-yellow` | Navy | "Explore Kits" → `shop.laarish.com` (or `/programs#kits`) |
| Super Teacher | `--color-orange` | White | "Join Waitlist" → `/super-teacher#waitlist` |

**Acceptance:**
- Equal heights in a row (CSS grid `1fr 1fr 1fr`).
- Mobile: stack vertically, full width.
- Each card is one click target (entire card linked).

### 5.6 Problem Card (Home Section B)

Navy background, Yellow accent, single headline per card.

```html
<article class="problem-card">
  <span class="problem-card__index">01</span>
  <h3 class="problem-card__text">Screens everywhere, skills nowhere.</h3>
</article>
```

3 cards in a row (desktop), stacked (mobile).

### 5.7 How It Works Step (Home Section E)

Numbered circle (Yellow bg, Navy number), step text, optional icon. 3 steps, horizontal flow → vertical on mobile.

### 5.8 Form Field

**Markup contract:**
```html
<div class="field">
  <label class="field__label" for="ws-email">Email Address <span aria-hidden="true">*</span></label>
  <input class="field__input" id="ws-email" name="email" type="email" required autocomplete="email">
  <p class="field__error" id="ws-email-error" role="alert" hidden></p>
</div>
```

**Acceptance:**
- Every input has a programmatic label (`<label for>`).
- Required fields marked visually AND with `required` attribute.
- Error messages tied to input via `aria-describedby`.
- Min height 44px; padding `var(--space-3)`.
- Focus ring uses `--color-navy` outline.

### 5.9 Section Wrapper

Every page section uses a consistent wrapper:

```html
<section class="section section--cream" id="problem">
  <div class="section__container">
    <h2 class="section__title">...</h2>
    <div class="section__body">...</div>
  </div>
</section>
```

Modifiers: `--cream` (default), `--white`, `--navy` (light text), `--yellow`.

Vertical padding: `var(--space-7)` mobile, `var(--space-8)` desktop.

### 5.10 Infinity Loop Motif

A reusable inline SVG, placed in section backgrounds at `opacity: 0.08`. Color inherits from section context (Teal default).

```html
<svg class="motif-loop" aria-hidden="true" focusable="false" viewBox="0 0 200 100">
  <!-- infinity path -->
</svg>
```

Subtle horizontal drift animation (60s linear infinite); paused under `prefers-reduced-motion`.

---

## 6. Page Specifications

For each page: goal, sections (with content + acceptance), and SEO meta.

### 6.1 Home (`/` — `index.html`)

**Goal:** Within 5s, visitor understands what Laarish is; drives to "Explore Kits" or "Join Waitlist."

**Sections (in order):**

| ID | Section | Component(s) | Acceptance |
|---|---|---|---|
| A | Hero | H1, subhead, 2 CTAs, image, Infinity Loop motif | Headline copy verbatim from Brief §5.1A; LCP image preloaded |
| B | The Problem | 3× Problem Card (Navy bg, Yellow accent) | Headline + 3 cards from Brief §5.1B |
| C | The Journey | Stage Journey Visual (5.4) | All 5 stages render; matches stage table 5.3 |
| D | Three Pillars | 3× Pillar Card (5.5) | Each card links per the table 5.5 |
| E | How It Works | 3× How It Works Step (5.7) | Steps verbatim from Brief §5.1E |
| F | Super Teacher Waitlist Banner | Navy bg, Yellow headline, embedded form OR anchor CTA | Tested form submission goes through |
| G | Trust Signals | Plain text block | No fake logos / no fake testimonials |

**SEO:**
- `<title>`: `Laarish — Experiential Learning Kits & Journeys for Children`
- `<meta name="description">`: per Brief §6.4
- OG image: 1200×630, hero composition.

### 6.2 Our Programs (`/programs`)

**Goal:** Present Vision Discovery + Kits + Super Teacher as one ecosystem.

| ID | Section | Component(s) |
|---|---|---|
| Intro | One-paragraph eco-system statement | Brief §5.2 intro verbatim |
| #vision | Vision Discovery | what it is, how it works, QR-to-journey, privacy note |
| #kits | Experiential Kits by Stage | Re-use Stage Journey Visual (5.4); each stage links to `shop.laarish.com/<stage>` |
| #superteacher | Super Teacher Program overview | CTA to `/super-teacher#waitlist` |

**SEO:** title + description per Brief §6.4 row "Programs".

### 6.3 The Journey (`/journey`)

**Goal:** Show the 5-stage developmental arc as a full emotional story.

5 full-width sections, each one stage:

| Stage | Background | Tagline | Skills |
|---|---|---|---|
| Toddlers | Orange | Touch the world. Know it is yours. | Sensory play, motor skills, color recognition |
| Dream Makers | Yellow | See it. Make it. Own it. | Creative play, spatial thinking, early career curiosity |
| Mini Makers | Teal | Be the architect. Be the farmer. Be the engineer. | Profession kits, real-world skills, identity exploration |
| Inventors | Purple | Build what doesn't exist yet. | STEM depth, project-based learning, design thinking |
| Legends | Navy + Warm Cream accent | Lead. Mentor. Build the next generation. | Community, mentorship, entrepreneurship |

Acceptance: each section is full viewport height on desktop; tagline rendered in Playfair Display Italic.

### 6.4 Super Teacher (`/super-teacher`) — PRIMARY CONVERSION PAGE

**Goal:** Highest priority. Capture waitlist signups. Build first.

| ID | Section | Component(s) | Acceptance |
|---|---|---|---|
| A | Hero | Headline, subtext, Orange CTA | Copy verbatim from Brief §5.4A |
| B | What Teachers Learn | Bullet list | 4 items from Brief §5.4B |
| C | Why Schools Choose | Bullet list | 3 items from Brief §5.4C |
| D | `#waitlist` Form | Form (see §7.1) | Submission emails reach team; success message shown |

### 6.5 About (`/about`)

5 sections from Brief §5.5: Origin Story, Mission & Vision, Founding Team (Abdulkhadeer Shirhatti — Founder & CTO; Maaz Ahmed — COO), Our Journey (Milestone Timeline — only confirmed milestones), What We Are Building.

### 6.6 Contact (`/contact`)

| Element | Spec |
|---|---|
| Form fields | Name, Email, Phone, "Who are you" (radio: Parent / Teacher / School / Investor / Other), Message |
| Static info | Email (placeholder until provided), Address: No. 50, Third Floor, Gold Towers, Residency Road, Bengaluru, Karnataka, India |
| Optional | WhatsApp community button (only if URL provided — see §13) |

### 6.7 404 (`/404.html`)

Cream bg, Navy heading "Page not found.", playful Infinity Loop motif, link to `/`.

---

## 7. Forms Specification

### 7.1 Super Teacher Waitlist Form

**URL:** `/super-teacher#waitlist`

**Fields (all required unless noted):**

| Field | Type | Validation | autocomplete |
|---|---|---|---|
| Full Name | text | min 2 chars | `name` |
| Email Address | email | RFC 5322 regex + HTML5 `type=email` | `email` |
| Mobile Number | tel | E.164 or 10-digit Indian; strip spaces/dashes | `tel` |
| School / Institution | text | min 2 chars | `organization` |
| City | text | min 2 chars | `address-level2` |
| Role | select | Teacher / Curriculum Lead / Principal / Other | — |
| How did you hear about us? | text (optional) | max 200 chars | — |

**Implementation choice (pick ONE, document in PR):**

- **A. Google Forms embed** (recommended for Day 1 launch per Brief §7.1). Pros: zero backend. Cons: branded iframe styling limits.
- **B. Native HTML form** posting to a serverless endpoint (Formspree / Web3Forms / Hostinger PHP mailer). Pros: full styling control. Cons: requires endpoint config + spam mitigation (honeypot + rate limit).

If B is chosen:
- POST endpoint must be HTTPS.
- Include a honeypot field `<input name="company" type="text" hidden tabindex="-1" autocomplete="off">` — reject if filled.
- Client-side validation runs first; server validation is the final gate.
- Submission success → replace form with success message: *"You're on the list. We will reach out before the program opens. Thank you for believing in better classrooms."*
- Submission failure → show inline error, do NOT clear the form.

**Acceptance:**
- Test submission lands in `laarishtechteam@gmail.com` (or designated team inbox).
- Form works without JS (native HTML submit fallback).
- No form data persists to localStorage.

### 7.2 Contact Form

Same backend approach as 7.1.

Fields: Name, Email, Phone, Who are you (radio: Parent / Teacher / School / Investor / Other), Message (textarea, min 10 chars, max 2000).

---

## 8. Performance Budget

| Metric | Target | How to verify |
|---|---|---|
| LCP (mobile 4G) | < 2.0s | PageSpeed Insights — Mobile |
| CLS | < 0.1 | PageSpeed Insights |
| TBT | < 200ms | PageSpeed Insights |
| Total JS (compressed) | < 50 KB | Network tab |
| Total CSS (compressed) | < 40 KB | Network tab |
| Largest image | < 200 KB | File audit |
| Lighthouse Performance | ≥ 90 mobile | Lighthouse CI (or manual) |

**Required techniques:**
- All images WebP with width/height attributes (prevent CLS).
- Hero image: `<link rel="preload" as="image">` + `fetchpriority="high"`.
- Below-fold images: `loading="lazy" decoding="async"`.
- Google Fonts: `display=swap`.
- No render-blocking JS — all `<script>` either `defer` or at end of `<body>`.

---

## 9. Accessibility Specification

Target: **WCAG 2.1 Level AA**.

**Mandatory:**
- All interactive elements reachable by keyboard; visible `:focus-visible` ring.
- Color contrast ≥ 4.5:1 for body text, 3:1 for large text. Validate Yellow/Navy and Teal/White combinations.
- Every `<img>` has meaningful `alt` text (or `alt=""` for decorative).
- Form inputs have programmatic labels and `aria-describedby` for errors.
- Skip-to-content link as first focusable element in `<body>`.
- Logical heading order (one `<h1>` per page; no skipping levels).
- `prefers-reduced-motion` respected on all animations.
- Page language declared: `<html lang="en">`.

**Testing:** axe DevTools clean run on every page before launch.

---

## 10. SEO & Analytics

### 10.1 Meta tags (every page)

```html
<title>{Page-specific from Brief §6.4}</title>
<meta name="description" content="{Page-specific from Brief §6.4}">
<link rel="canonical" href="https://laarish.com{path}">
<meta property="og:title" content="...">
<meta property="og:description" content="...">
<meta property="og:image" content="https://laarish.com/assets/img/og-{page}.jpg">
<meta property="og:url" content="https://laarish.com{path}">
<meta name="twitter:card" content="summary_large_image">
```

### 10.2 Required artifacts

- `sitemap.xml` listing all 6 routes.
- `robots.txt` allowing all, pointing to sitemap.
- Favicon (`.ico` + `.svg`) + Apple touch icon.
- JSON-LD `Organization` schema in homepage `<head>`.

### 10.3 Analytics

- Install Google Analytics 4 (or Plausible if privacy-preferred — confirm with stakeholder, see §13).
- Track form submission events: `super_teacher_waitlist_submit`, `contact_form_submit`.
- Track CTA clicks: `cta_explore_kits`, `cta_join_waitlist`.

---

## 11. Definition of Done

A page/component is **Done** when ALL of the following are true:

- [ ] Renders correctly at 375px, 768px, 1280px, 1920px.
- [ ] All copy matches Brief §5 (no Lorem Ipsum, no invented testimonials/logos).
- [ ] Brand colors and fonts only — no off-palette colors, no other typefaces.
- [ ] Lighthouse Mobile Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.
- [ ] axe DevTools shows 0 violations.
- [ ] Validates as HTML5 (html-validate or W3C validator).
- [ ] All links resolve (no 404s; external links open in new tab with `rel="noopener"`).
- [ ] `prefers-reduced-motion` honored.
- [ ] Tested in Chrome, Safari, Firefox, Edge — current versions.
- [ ] If a form: a real submission was received in the team inbox during QA.

---

## 12. Build Order & Milestones

**Sprint 1 (Days 1–4): Foundations**
1. Set up file structure (Section 2).
2. Implement `tokens.css`, `base.css` (Section 4).
3. Build Header, Footer, Button, Section Wrapper (5.1, 5.2, 5.9).
4. Build Form Field component (5.8).

**Sprint 2 (Days 5–8): Conversion-critical**
5. Super Teacher page (6.4) — full build incl. form.
6. Verify a live waitlist submission lands in team inbox. **Gate before Sprint 3.**

**Sprint 3 (Days 9–14): Content pages**
7. Stage Journey Visual (5.4) — the hero component.
8. Home page (6.1).
9. Journey page (6.3).
10. Programs page (6.2).

**Sprint 4 (Days 15–18): Closeout**
11. About (6.5), Contact (6.6), 404 (6.7).
12. SEO artifacts (sitemap, robots, OG images, JSON-LD).
13. Analytics install.
14. Pre-launch checklist (Brief §10) walked end-to-end.

**Launch Day:** SSL verified, domain pointed, sitemap submitted to Google Search Console.

---

## 13. Open Questions (Block until answered)

These must be confirmed with stakeholders (Maaz / Abdulkhadeer) before the relevant section ships. Do not guess.

1. **Form backend:** Google Forms embed (Brief §7.1 default) or native HTML + serverless? → §7.1.
2. **Team inbox** for waitlist + contact submissions: confirm `laarishtechteam@gmail.com` or a different address.
3. **WhatsApp community link** for Contact page (Brief §5.6) — is there a real link? If not, omit the button.
4. **Founders' photos** — provided or skip Section 3 of About (Brief §5.5)?
5. **Real milestones** for About → Our Journey timeline (Brief §5.5 Section 4). Need confirmed dates.
6. **Hero photograph** — which image is the "child building a kit" hero? Source asset.
7. **Logo files** — final SVG + PNG variants (Navy and full-color).
8. **Analytics tool** — GA4 or Plausible?
9. **Shop subdomain status** at launch — live or placeholder? Affects "Explore Kits" CTA destination.
10. **Subdomain DNS** — who configures `shop.`, `superteacher.`, `app.` records on Hostinger?

---

## 14. Change Log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-04-27 | Tech | Initial spec derived from DEVELOPMENT_BRIEF.md v1.0 |
