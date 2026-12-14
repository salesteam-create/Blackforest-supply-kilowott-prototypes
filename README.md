# Blackforest Supply website redesign prototype

Presales prototype by Kilowott for Blackforest Supply (thebfsupply.com). It follows three inputs:

- **Proposal:** lead-generation site, one page per product category with technical detail and its own quote form, every lead traced to its source.
- **SEO audit:** name the brands (ATAS, Central States, CENTRIA, S-5!) everywhere, lead with exterior building systems, target the high-demand category terms, and structure content for AI answers (FAQ schema, plain answers).
- **UI/UX report:** Smart Product & Solution Finder as the flagship, a project portfolio and consultation booking.

Visual direction follows the IronGrid Webflow template: dark industrial surfaces, a single signal-orange accent, corner-bracket frames, hairline stat rows, a tabbed "quote to delivery" sequence and a comparison block.

## Pages

| Page | File |
|---|---|
| Home | `site/index.html` |
| 6 category pages | `metal-wall-panels`, `metal-roof-panels`, `snow-retention-roof-attachments`, `architectural-rainscreen-panels`, `louvers-sunshades-screening`, `soffits-trim` |
| About | `site/about.html` |
| Contact, quote and consultation booking | `site/contact.html` |
| Thank you, 404, privacy | `thank-you.html`, `404.html`, `privacy.html` |

Category pages come from one template (`src/templates/category.html`) and `src/data/categories.json`. To add a category or brand page, add an entry to the JSON (and a Finder rule in `build.py`), then run `python3 build.py`.

## Motion

GSAP + ScrollTrigger and Lenis are bundled locally in `src/assets/js/vendor`, with no CDN. The site includes:

- a preloader (first visit only) and a masked word-by-word headline reveal
- a Ken Burns hero slideshow and smooth scrolling
- a pinned, scroll-driven "quote to delivery" sequence
- count-ups, stat lines that draw in, clip-path image reveals and parallax
- magnetic buttons, card tilt, a custom cursor, an animated FAQ and a footer wordmark reveal

Everything falls back to a static layout under `prefers-reduced-motion`.

## Lead tracking

Every form carries hidden fields filled by `main.js`: form name, product category, page, landing page, referrer, UTM parameters, gclid and first-touch source. Submissions, Finder use, spec requests, phone clicks and email clicks are pushed to `dataLayer` for GTM/GA4/Google Ads. To test it, open `index.html?utm_source=google&utm_medium=cpc&gclid=TEST`, use the Finder, send the shortlist and submit.

## Images

- Blackforest Supply's own site images (`bf-*.webp`) are used for markets, pillars and category cards.
- Larger, moodier shots are free Unsplash images (Unsplash License), carried over from the earlier prototype.
- No AI-generated images were added. Replace the stock images with client project photography when available.

## Placeholders to confirm before launch

- Phone `(614) 555-0142` and email `quotes@thebfsupply.com` are placeholders.
- The brand list (the audit says "Sentria"; it is assumed to be CENTRIA), the categories, specs, gauges, finishes, warranties and the spec-sheet downloads all come from general industry knowledge. Confirm them against the client's product lines.
- The "Recent projects" section is labelled sample content. The "1 business day" quote target needs client sign-off.
- The service area beyond Columbus, OH is not confirmed.
- Remove the `noindex` meta tag in `src/templates/base.html` at launch.

## Build

```bash
python3 build.py
```
