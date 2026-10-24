# MechanicsText

MechanicsText is a responsive public website and browser-based management workspace for the **National Association of Garages, Zone 5, Ghana**. Its public information architecture includes the homepage, About, Events, Gallery, Executives and Contact. The separate workspace preview provides linked membership, applications, workshops, land, bills, payment records, documents, requests, announcements, reports and public-content management.

The association directory and workspace data are fictional starter records. Public event coverage links to cited reporting, and the current Zone 5 executive roster remains unverified until the association provides confirmed details.

This release is frontend-only. Changes are stored in the current browser; there is no authentication, shared server storage, legal ownership verification, real payment processing, or server-side file upload. Public visitors can browse event and executive information but cannot edit it. Event, executive and gallery management are in the admin workspace preview, where changes remain local to that browser and are not official or shared. Do not use it for sensitive or live association records until a secured backend is connected.

## Run locally

```bash
npm install
npm run dev
```

Public website routes:

- `/` — Association website homepage
- `/about` — Association overview and publicly reported sector priorities
- `/events` — Read-only event announcements and sourced historical coverage
- `/gallery` — Read-only association photographs; displays an honest curation state until verified images are added
- `/executives` — Read-only Zone 5 executive directory with clearly labeled historical national references
- `/contact` — Official GNAG contact link and an explicit note where Zone 5 details have not been verified

Workspace routes share client-side state, an administration sidebar, and responsive member navigation:

- `/portal/admin/dashboard`
- `/portal/member/dashboard`

Other workspace sections are available from the sidebar or member mobile navigation.

## Architecture

- **App Router:** `app/page.tsx` is the public website; `app/portal/[role]/[section]/page.tsx` renders implemented admin and member sections.
- **Public website:** `components/public-website.tsx`, `components/public-information-pages.tsx`, `components/public-site-chrome.tsx`, `components/gallery-page.tsx`, and `public/gnag-zone5-logo.png` provide the GNAG Zone 5 site shell, public pages and supplied logo.
- **Public-content management:** Admin workspace sections manage events, executives and browser-local gallery images. Public routes are read-only; see `components/events-page.tsx`, `components/executives-page.tsx` and `components/gallery-page.tsx`.
- **Workspace:** `components/portal-workspace.tsx` and `components/portal-provider.tsx` contain the operations interface and shared browser state.
- **Domain models:** `types/index.ts` contains strict TypeScript records for association events, Zone 5 executives, gallery images, members, workshops, applications, plots, bills, payments, payment plans, documents, announcements, activity and requests.
- **Starter data:** `lib/mock-data/index.ts` contains fictional association records and sourced public-event summaries; website copy links back to publishers.
- **Future service seam:** `lib/api/mock-service.ts` marks where frontend mock functions can later be replaced with API calls; there are currently no endpoints or server actions.
- **State and persistence:** `PortalProvider` owns shared client state and stores edits in browser `localStorage`. Settings can export the current workspace as JSON or restore the starting records.
- **Styling and motion:** Tailwind CSS provides the responsive design system; Framer Motion is used for restrained page, card, drawer, and dialog transitions; Lucide React supplies icons.

## Public sources consulted

- GNAG public description of its trade community: [GNAG](https://www.gnag.nerasolgh.com/)
- Ghana News Agency report on GNAG leadership discussions about apprenticeship, technical training, innovation and modernising auto repair: [GNA, 15 July 2026](https://gna.org.gh/2026/07/ashanti-regional-minister-engages-leadership-of-gnag-on-auto-industry-development/)
- Historical national leadership reference (not a current Zone 5 roster): [GOIL, 23 March 2023](https://goil.com.gh/executives-of-the-ghana-national-association-of-garagesgnag-call-on-group-ceo-md-of-goil/)
- Zone 5 graduation coverage summaries and publisher links are listed on `/events`; article publication dates are not represented as ceremony dates when the source did not confirm them.

## Demo safety

Role selection changes the interface only; it is not authentication or access control. The workspace link is temporary and must be replaced with an authenticated entry point before production. Allocations are not proof of legal ownership. Payment entries and printable receipts are unverified records, not proof of payment. Gallery photos, files and all other changes stay in the current browser.

## Validation

```bash
npm run typecheck
npm run build
```
