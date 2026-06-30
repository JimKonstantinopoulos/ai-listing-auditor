# AI Listing Auditor

Upload a short-term-rental listing's photos and copy, and get an AI audit with specific, actionable fixes that increase bookings. A live, multimodal demo of using Claude's vision model on real images.

> This is the hosted demo version of a larger Python tool. It analyzes the photos and copy you provide. It does not scrape Airbnb or any other site.

## What it does

```
Upload listing photos + title + description
        │
        ▼
   CLAUDE (vision + text)
        │   reviews each photo (lighting, staging, angles, hero shot)
        │   scores the title and description
        │   suggests a stronger title and missing keywords
        ▼
   Audit in the browser:
     - per-photo recommendations (weak photos flagged)
     - title and description scores
     - rewritten title + missing keywords
     - prioritized action summary (HIGH / MEDIUM / LOW)
```

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | React + Tailwind CSS |
| AI | Anthropic Claude (multimodal: vision + text) |
| Deploy | Vercel |

Photos are downscaled in the browser before upload to keep the request small and the AI cost low. Nothing is stored; each audit is a single stateless request.

## Run it locally

1. Install:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your Anthropic key:
   ```bash
   ANTHROPIC_API_KEY=...
   AUDIT_MODEL=claude-sonnet-4-6
   ```
3. Start:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000, add a few listing photos, and run the audit.

## Project layout

```
src/
  app/
    page.tsx            UI
    api/audit/route.ts  receives photos + copy, returns the audit
  components/
    Auditor.tsx         upload, form, and results
  lib/
    anthropic.ts        the multimodal Claude call + parsing
```

## Notes

- **Model:** defaults to `claude-sonnet-4-6` (vision-capable, cost-friendly). Set `AUDIT_MODEL=claude-opus-4-8` for maximum quality.
- **Server-only key:** the Anthropic key lives in the server route, never in the browser.

---

Built by Dimitris Konstantinopoulos.
