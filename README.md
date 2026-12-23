# Suzy Q's Navi Glow Salon & Spa

A production-ready Next.js implementation of the Google Stitch design exports for
**Suzy Q's Navi Glow Salon & Spa**, Brampton, Ontario.

**Live site:** https://suzyq-navi-glow.pages.dev/ (Cloudflare Pages)

The original Stitch export archive lives next to this folder and was **not modified**.

## Stack

- Next.js 15 (App Router) + React 19
- TypeScript
- Tailwind CSS 3.4 with the exact "Candy" theme tokens from the Stitch exports
- DM Sans via `next/font/google`; Material Symbols Outlined for icons
- No booking forms or calendars: booking is WhatsApp and telephone only

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm start
```

Deploy (Cloudflare Pages, project `suzyq-navi-glow`):

```bash
npm run deploy:cloudflare
```

## Routes

| Route | Source screen |
| --- | --- |
| `/` | 01_homepage_desktop |
| `/services` | 02_services_landing_desktop |
| `/services/threading` … `/services/ear-piercing` | 03–13 service screens (11 routes) |
| `/studio` | 14_our_studio_about_desktop |
| `/gallery` | 15_gallery_desktop |
| `/reviews` | 16_customer_reviews_desktop |
| `/faq` | 17_faq_desktop |
| `/visit` | 18_visit_booking_desktop |
| `/contact` | 19_contact_desktop |
| 404 | 20_custom_404_desktop (`app/not-found.tsx`) |

Service detail pages are generated from `content/services.ts` through one
template (`app/services/[slug]/page.tsx`).

## Content & decisions

- **Business data** lives in `content/business.ts`: address, both phone numbers,
  hours, WhatsApp and Instagram.
- **Booking policy:** every "Book Now" points to `/visit`, which offers WhatsApp
  and telephone booking. No forms or fake calendars exist anywhere.
- **Routes:** the Studio screen is served at `/studio` (the export's nav linked
  to a never-designed `/about`), and booking is `/visit` (the 404 export linked
  a never-designed `/book`).
- **Service slugs** follow the requested route list. The exports' alias links
  (`/services/facials`, `/services/mani-pedi`, `/services/massage`) were
  normalised to the canonical slugs.
- **Ritual count:** the export showed a "Nine" stat while the menu lists 11
  services; the implementation shows **11** to match the service menu. Please
  confirm.
- **Copyright:** 2026 (the exports said 2025).

## Images

All 48 images were extracted from the Stitch exports into `public/images/`
(512 px wide AI-generated placeholders from the design). They are **placeholders**:
replace them with real, high-resolution studio photography before launch.
Dimensions are recorded in `public/images.manifest.json`.

## Before launch

- Replace placeholder imagery and add a real logo/brand asset.
- Confirm the "Nine vs 11" rituals detail and any pricing copy.
- Point the domain in `app/layout.tsx`, `app/sitemap.ts` and `app/robots.ts`.
- Deployment: static export deployed to Cloudflare Pages at
  https://suzyq-navi-glow.pages.dev/ (`npm run deploy:cloudflare`).
