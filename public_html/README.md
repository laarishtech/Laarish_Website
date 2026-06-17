# laarish.com

Static website for Laarish Experiential Toys LLP. Vanilla HTML/CSS/JS, no build step. Hosted on Hostinger.

**Source of truth:**
- [`../DEVELOPMENT_BRIEF.md`](../DEVELOPMENT_BRIEF.md) — brand and content brief
- [`../SPEC.md`](../SPEC.md) — engineering specification

## Local preview

No build needed. Serve the folder over any static server:

```bash
# from public_html/
python3 -m http.server 8000
# then open http://localhost:8000
```

> Note: clean URLs (`/programs` instead of `/programs.html`) only work behind Apache via `.htaccess`. For local dev, navigate with the `.html` extension.

## File structure

```
public_html/
├── index.html              Home (/)
├── programs.html           Our Programs (/programs)
├── journey.html            The Journey (/journey)
├── super-teacher.html      Super Teacher (/super-teacher)
├── about.html              About Us (/about)
├── contact.html            Contact (/contact)
├── 404.html                Not found page
├── sitemap.xml
├── robots.txt
├── favicon.svg
├── .htaccess               Apache config (clean URLs, HTTPS, caching)
└── assets/
    ├── css/
    │   ├── tokens.css      Design tokens (colors, type, spacing)
    │   ├── base.css        Reset + typography defaults
    │   └── components.css  All UI components
    ├── js/
    │   ├── main.js         Nav, sticky header, mobile menu
    │   └── forms.js        Form validation + submission
    └── img/                (add WebP images here)
```

## Deploying to Hostinger

1. Upload everything inside `public_html/` to your Hostinger `public_html/` folder via File Manager or FTP.
2. Make sure `.htaccess` uploads (it's a hidden file — enable "show hidden files" in File Manager).
3. Enable SSL in Hostinger Dashboard → SSL.
4. Verify clean URLs work: visit `https://laarish.com/programs` (no `.html`).
5. Submit `https://laarish.com/sitemap.xml` to Google Search Console.

## Forms

The Contact form on `/contact` posts to FormSubmit.co's AJAX endpoint and delivers messages to `laarish@laarish.com`. First-ever submission triggers a one-time confirmation email to that inbox; once confirmed, all submissions land directly. If the endpoint is cleared, the form falls back to a `mailto:` to the same address.

**Before launch**, choose one of:

**Option A — Google Forms embed (Brief default).** Replace the `<form>` block with the Google Forms iframe code.

**Option B — Native form + serverless endpoint.** Set the form's `data-endpoint="..."` attribute to a Formspree, Web3Forms, or Hostinger PHP mailer URL. Existing client-side validation, honeypot, and success state work as-is.

See [`../SPEC.md` §7](../SPEC.md) for the full forms contract.

## Open items before launch

Tracked in [`../SPEC.md` §13](../SPEC.md). Highlights:
- Form backend choice (Google Forms vs. native + endpoint)
- Hero image asset (`assets/img/hero-home.webp`)
- Founder photos (optional)
- Real milestone dates for About → Our Journey
- Logo SVG/PNG variants
- Analytics tool (GA4 or Plausible)
- WhatsApp community link (optional, Contact page)
