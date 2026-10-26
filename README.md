# GNAG Zone 5 Association Workspace

A responsive frontend-only association workspace built with React, Vite, JavaScript, Tailwind CSS, React Router, Framer Motion and Lucide React. It starts with an empty workspace and stores records in the current browser's LocalStorage.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`, or preview that build with `npm run preview`.

## Workspace pages

- `/dashboard` — Membership, application, revenue, outstanding-bill and plot summaries
- `/members` — Search, sort, paginate, register, edit, export and remove member records
- `/applications` — Submit applications; review, approve, request corrections or reject with a reason
- `/workshops` — Maintain workshop services, specializations, qualifications and locations
- `/finance` — Create dues, levies, rent and other bills; record manual payment entries and print unique receipts
- `/land` — Maintain land and plot inventory, allocation history, and document references
- `/next-of-kin` — View and update emergency contacts linked to member profiles
- `/reports` — Filter and export membership reports with custom date ranges and view finance, application and land summaries
- `/activity` and `/settings` — Review local changes, export a JSON backup and clear local records

## Data and security limitations

This application has no backend, shared database, sign-in, access control, payment gateway, or cloud file upload. All records are stored only in the current browser profile. They are not shared across devices and may be visible to anyone with access to that browser profile. Clearing browser storage can permanently remove them.

Payments are manually recorded and are not processed or verified; printable receipts are not proof of payment. Plot allocation and ownership statuses are not proof of legal title. Do not store sensitive information or rely on this frontend as a secure system of record.

## Project structure

- `src/pages/` — Dashboard and association workflow pages
- `src/components/` — Reusable data tables, dialogs, forms, badges and cards
- `src/layouts/` — Responsive association workspace shell and navigation
- `src/hooks/AssociationProvider.jsx` — LocalStorage persistence and workspace operations
- `src/data/initial-data.js` — Empty initial workspace
- `src/utils/format.js` — GHS, date, identifier and display utilities

All application source code is JavaScript/JSX. There are no seeded records, simulated roles, backend services, or TypeScript application files.
