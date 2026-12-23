# Suzy Q's Navi Glow Salon & Spa

Website for **Suzy Q's Navi Glow Salon & Spa**, a beauty house in Bramalea,
Brampton, Ontario offering threading, waxing, facials, nails, massage, hair,
makeup, henna and ear piercing.

**Live site:** https://suzyq-navi-glow.pages.dev/

Built with Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS from
the Google Stitch design exports, using the "Candy" theme tokens from the
designs.

## Highlights

- **20-screen marketing site** matching the Stitch exports: home, services,
  studio, gallery, reviews, FAQ, visit/booking, contact and a custom 404.
- **11 service detail pages** generated from a single template
  (`app/services/[slug]/page.tsx`) driven by `content/services.ts`.
- **Booking flow**: a booking calendar on `/visit`, plus an admin studio to
  review, approve or decline appointments.
- **Admin studio** at `/admin` for appointments, contact details, hours, SEO,
  publish history, logs and users.
- **Static export** deployed to Cloudflare Pages - no server runtime required.

## Pages

| Route | Screen |
| --- | --- |
| `/` | Home |
| `/services` | Services landing |
| `/services/[slug]` | 11 service detail pages (threading, waxing, facials, nails, massage, hair, perms, colour, makeup, henna, ear piercing) |
| `/studio` | About the studio |
| `/gallery` | Gallery |
| `/reviews` | Customer reviews |
| `/faq` | FAQ |
| `/visit` | Visit & booking (booking calendar) |
| `/contact` | Contact |
| `/admin/*` | Admin studio (private, `noindex`) |
| 404 | Custom not-found page |

## Tech stack

- Next.js 15.5 (App Router) + React 19
- TypeScript
- Tailwind CSS 3.4 with the Stitch "Candy" theme tokens
- DM Sans via `next/font/google`, Material Symbols for icons
- Cloudflare Pages for hosting

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

## Deployment

The site is deployed to Cloudflare Pages as the `suzyq-navi-glow` project:

```bash
npm run deploy:cloudflare
```

That script builds a fully static export (`NEXT_OUTPUT=export`, see
`next.config.ts`) and uploads `out/` with Wrangler.

## Admin studio

`/admin` is a demo CMS: there is no backend yet, so appointments and settings
live in the browser's `localStorage` (see `lib/appointments.ts`). On first visit
a demo admin account is seeded. To go live with real data, replace the helpers
in `lib/appointments.ts` with API calls.

## Project structure

```
app/            Routes (public pages + /admin studio)
components/     UI, layout and feature blocks (booking, admin shell, ...)
content/        Business data, services, FAQs, reviews, gallery
lib/            Appointment storage and SEO helpers
public/         Images and assets
scripts/        Cloudflare static-export build script
```

## Content

Business details live in `content/business.ts` (address, phones, WhatsApp,
Instagram, hours). Services, FAQs, reviews and gallery entries are in the other
files under `content/`.

## Before launch

- Replace the placeholder imagery in `public/images/` with real, high-resolution
  studio photography and add a logo/brand asset.
- Replace the demo `localStorage` CMS with a real backend.
- Point the production domain in `app/layout.tsx`, `app/sitemap.ts` and
  `app/robots.ts`.
- Confirm pricing copy and the service menu count.
