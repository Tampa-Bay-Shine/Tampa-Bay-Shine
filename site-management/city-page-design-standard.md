# Tampa Bay Shine — Residential City Page Design Standard (v1)

Reference implementation: `/house-cleaning-south-tampa-fl/` (December 2, 2026).
This is the canonical **layout blueprint** for future residential city pages, not an instruction to copy South Tampa-specific text. Compare a prospective city-page migration against this page before editing.

## Design system
- Branding: navy `#0f0889`, yellow `#f4c613`, Arial/Helvetica, light-gray section backgrounds, white cards with restrained borders, rounded corners and clear contrast.
- Keep the common site header and footer, branded breadcrumbs directly above hero, and mobile sticky **See My Price** CTA.
- Content centered at ~1100px; short headings, clear visual hierarchy and 44px+ touch targets; responsive 3-column pricing desktop / stacked mobile.
- Hero: location-specific H1, one authentic service image, maximum two concise sentences, primary booking CTA and phone secondary.
- No duplicated hero H2, unnecessary link farm, stand-alone generic tips block, repeated booking banner or near-identical neighborhood listings.

## Seven-section content order (stable IDs where applicable)
1. `#hero` — location H1, short useful description, booking + phone.
2. `#service` containing `#local-overview` — 'Choose Your Cleaning', starting prices Standard $114 / Deep $199 / Move-In/Out $259, qualification note, frequency and coupon link. Prices must reflect current offers and BookingKoala. Do not claim every local configuration qualifies for the base rate.
3. `#included-services` — what's included, service scope differences, optional add-ons, concrete room-based examples.
4. `#comparison` — Standard vs Deep vs Move-Out table, full labels and booking links. Mobile horizontal scroll with visible 'Swipe to compare' hint; table remains a real HTML table.
5. `#why-choose-us` — verified trust reasons, local-specific property access considerations, one neighborhood coverage list, compact relevant resources and nearby-area links. No invented local jobs, reviews, addresses, or unsupported policies.
6. `#faq` — concise, unique local FAQs, rendered accessible native details elements; FAQPage JSON-LD must match every visible answer and question.
7. `#final-cta` — one clear See My Price & Book path, quote/contact alternative, phone.

## Technical contract
- One H1, semantic H2s/H3s, `<html lang="en">`, proper mobile viewport, unique IDs, meaningful image alt, lazy loading for nonhero images.
- The Home breadcrumb URL in JSON-LD must be `https://tampabayshine.com/` (not `#organization`); visible and JSON-LD breadcrumb hierarchy identical.
- Self-referencing canonical; WebPage `dateModified` and sitemap `lastmod` updated on substantive edits. Do not add fake LocalBusiness street addresses for service-area-only operations.
- Preserve consistent `Organization`, `WebPage`, `BreadcrumbList`, `ImageObject`, `Service`, `FAQPage` JSON-LD with no references to sections removed from the visible page. Keep site-wide business attributes accurate.
- Preserve internal links to the relevant main service, the city index `/locations/`, and a few appropriate neighboring cities; avoid irrelevant commercial link grids on residential pages.
- Minimum booking claims: RECUR30 **$100** before discount; 25OFFDEAL **$125** before discount. Do not add inconsistent offer claims to city pages.
- Validate with `git diff --check`, `tools/validate_site.py`, `tools/seo_regression.py`, and `tools/analytics_regression.py`.
- Deployment sequence: commit/push `cloudflare-production` → confirm Cloudflare live → `python tools/submit_indexnow.py --live --url /CITY-SLUG/` → request Google indexing for substantively changed URL.

## City-specific substitution checklist
- [ ] URL, city name, H1, title and meta description match local customer intent.
- [ ] Neighborhoods, road/access descriptions, service territory are accurate and not a keyword dump.
- [ ] A relevant photo with accurate alt text (avoid labeling stock imagery as a genuine customer job).
- [ ] Starting-price disclaimers and offer terms accurate.
- [ ] City-centric FAQs, visible text, and FAQ JSON-LD synchronized.
- [ ] JSON-LD `Service.areaServed`, breadcrumb and all absolute URLs updated.
- [ ] Unique local customer proof only if genuine and authorized.
- [ ] Desktop, mobile, 320px width, keyboard, table scrolling, sticky CTA, and booking tested.
- [ ] Run regression suite, review diff, and submit changed URLs post-deploy.

## Scope of this standard
This is a reusable **design and information-architecture standard**, not a promise that every city page has been migrated. Future city pages should be updated individually, retaining their real local information and existing working schema/booking functionality.

## Shared split-hero implementation — December 2, 2026 (v2)
- Reuse `/assets/css/residential-city-split-hero.css` on residential city pages.
- Hero must have **solid navy background** `#0c0a64`, white heading/body, yellow eyebrow and primary CTA. NO gradient or text overlay on the image.
- Desktop: split grid, text LEFT and rounded **photo RIGHT**, similar to `/services/`. Mobile: text and buttons first, photo below; never overlay the wording on the photo.
- Reuse the optimized photo assets `/assets/images/residential-city-house-cleaning/tbs-city-house-cleaning-hero-{480,768,1280}.webp` with responsive `srcset`, 1280x713 intrinsic ratio, descriptive generic alt; photograph is illustrative and **must not be represented as an actual customer job**.
- Per-city H1 and introduction must be local and unique. Keep existing canonical, breadcrumbs, schema areaServed, pricing/disclosures, visible FAQs and their JSON-LD; update primaryImage schema URL/dimensions when changing hero media.
- These eight cities share this visual hero: South Tampa, Downtown Tampa, Brandon, Riverview, Wesley Chapel, Apollo Beach, Ruskin, Sun City Center. Other city/content sections can be migrated to the seven-section standard individually after visual review.


### Wesley Chapel compatibility guard (December 2, 2026)
- Wesley Chapel historically used a single `.wrap` around the entire main content. The shared split hero **must be placed before** that content wrapper (the wrapper reopens immediately before `#service`), as on Apollo Beach and other city pages. This prevents a boxed, overly narrow navy hero.
- Older Wesley Chapel page CSS contains `#house-cleaning-wesley-chapel p` and `li` rules, which take precedence over the generic shared hero color selectors. Scoped fixes in `assets/css/pages/house-cleaning-wesley-chapel-fl.css` enforce a yellow eyebrow and white paragraph/benefits text; do not change the site's body-copy defaults.
- Future city-page installations should verify **computed contrast and container width** at desktop/mobile sizes, not simply the presence of the shared stylesheet or markup. The hero must be edge-to-edge like Apollo Beach, not nested inside a max-width `.wrap`.

## Seven-city synchronized content layout — December 2, 2026
- South Tampa is the reference for the residential body sequence; seven other city pages use the same below-hero layout and shared CSS `/assets/css/residential-city-content-standard.css`.
- Maintain **city-unique** hero text, service intro, specific neighborhoods, property/access considerations and nearby service links. Avoid templated locality claims and invented reviews.
- Required order: `#hero`, `#service` (pricing), `#included-services`, `#comparison`, `#why-choose-us` (unique neighborhoods), `#faq` (original local questions and answers), `#final-cta`.
- Hero stylesheet remains `/assets/css/residential-city-split-hero.css`; the body-specific stylesheet MUST NOT change the hero.
- Preserve real comparison tables and current FAQPage JSON-LD; no structured-data ItemLists for removed old sections. Ensure WebPage.hasPart lists only surviving sections.
- Future city edits: test unique IDs, one H1, FAQ question alignment, 320px mobile table scrolling, all booking links, canonical, and validation scripts.
- No ZIP extraction required for this content-only update; image assets already exist in production.


## Final small refinements — December 2, 2026
- The seven-section city layout remains the reference; keep every city's real neighborhoods, FAQ answers, local access details, canonical and service URLs distinct.
- In the **final** `#final-cta`, the `/book/` button label should read **See My Price & Book** (the hero uses the same wording). Do not change booking URLs or rename structured-data actions solely for this copy change.
- Where an optional `data-tbs-deep-move-link="1"` heavy-buildup notice exists, keep it in `#comparison` after the service comparison, not beneath the final CTA. Retain its established deep move-in/out URL and actual disclosure.
- Contextual local guides or resource links that previously followed the final CTA should appear **before** `#final-cta`, never after it. Preserve the distinct links; do not add duplicate city-specific text.
- Shared typography for city supporting links and comparison notes is managed in `assets/css/residential-city-visual.css`. Ensure readable supporting links on desktop/mobile and maintain yellow CTA contrast.
- Regression check: every city has one canonical H1, visible FAQs match FAQPage JSON-LD, `#final-cta` follows optional supporting sections and booking URLs are unchanged.
