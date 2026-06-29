# Portive Lead Page

Single-page LinkedIn landing page for collecting live demo leads.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- shadcn-style component path: `components/ui`

This app does not currently include a shadcn `components.json` file, but it uses the standard `components/ui` folder so future shadcn components can be added without moving existing UI.

## Lead Capture

Submissions post to `/api/leads`, which forwards the lead to Formspree. Formspree has a free tier, stores submissions in its dashboard, and can email new submissions to the address attached to the form endpoint.

Create a Formspree form for `moiz67932@gmail.com`, then add the endpoint to `.env.local`:

```bash
FORMSPREE_ENDPOINT=https://formspree.io/f/YOUR_FORM_ID
```

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
