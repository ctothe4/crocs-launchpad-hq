# Crocs Academy — technical rules

- Multi-page site via react-router with a shared `components/ca/Layout` (header + footer) — every public route renders inside it.
- The official crest is served from `public/brand/crocs-academy-crest.png` (CDN pointer failed to load on the live site), exposed only through `brand.crest` in `src/lib/site.ts`. Never re-draw or type out the wordmark.
- Unconfirmed facts (timeline, entry years, grades) live in `placeholders` in `src/lib/site.ts` so they can be replaced in one place.
- Expression-of-interest and application forms use `components/ca/AdmissionsForm` → `submit-admissions-form` → private Lovable Cloud tables with owner notification, so submissions are validated and stored; visit/contact still share `components/ca/EnquiryForm` with its Formspree placeholder.
- Photography in `src/assets/photo` is illustrative (`data-placeholder="illustrative"`) and must be replaced with real Academy photos.
- `/admin` is the only route outside `Layout`; access is enforced in the database (`user_roles` + `has_role` policies, column-limited updates), and `useAdminAuth` only decides what to show — never gate submissions in the browser alone.
- AI model calls run only in Lovable Cloud functions through `@lovable.dev/ai-gateway` (types in `supabase/functions/_shared/ai-gateway`); `summarise-submission` checks the caller's admin role, reads the row as that caller, and sends only what `review.ts` selects — never names, contact details or dates of birth.
