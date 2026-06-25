# Codex Project Guide

SalesForceIA/BUBU is a Renewal & Retention Agent MVP.

- Backend: Node.js + Express in `backend/`.
- Frontend: React + Vite in `frontend/`.
- Data: customer histories, contracts, policies, generated findings, and assignments live under `backend/data/`.

## Setup And Commands

Backend:

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
npm run build
```

The frontend proxies `/api` to `http://localhost:3001`. Backend defaults to port `3001`; frontend defaults to port `5173`.

There are currently no automated test scripts. Use `npm run build` in `frontend/` as the main local verification for UI changes, and use focused backend smoke checks when changing API/data behavior.

## Environment

Backend secrets belong in `backend/.env`, which is gitignored. Never commit real API keys.

Supported AI providers are configured in `backend/.env.example`:

- `ACTIVE_PROVIDER`: `openai`, `geai`, or `deepseek`.
- OpenAI: `OPENAI_API_KEY`, `OPENAI_MODEL`.
- Globant GEAI: `GEAI_API_KEY`, `GEAI_BASE_URL`, `GEAI_MODEL`.
- DeepSeek: `DEEPSEEK_API_KEY`, optional `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`.
- `OPENAI_JSON_MODE=false` can be used when an OpenAI-compatible proxy does not support native JSON mode.

## Backend Notes

- Entry point: `backend/src/index.js`.
- API routes: `backend/src/routes/`.
- Business/data helpers: `backend/src/lib/`.
- Provider abstraction: `backend/src/lib/providers.js`.
- Customer-scoped QA skill: `backend/src/lib/skills/customerScopedQa.js` plus markdown instructions in `backend/src/lib/skills/`.
- Generated findings are written to `backend/data/findings/` and ignored by git.
- Portfolio assignments are stored in `backend/data/assignments.json` and ignored by git.
- A customer history should not be deleted as part of normal portfolio workflows. "Release customer" means releasing assignment so another user can claim it.

## Frontend Notes

- Main app entry: `frontend/src/main.jsx`.
- App shell/workspace views: `frontend/src/workspace/`.
- Shared API client: `frontend/src/api.js`.
- Styles: `frontend/src/styles.css`.
- Internationalization: `frontend/src/i18n.jsx`.

All new visible UI text must go through `t("key")` and be added to both `es` and `en` dictionaries. Missing keys render visibly as raw keys.

## UI Rules

- The app supports light and dark themes via `data-theme` on `<html>`.
- Use existing CSS tokens such as `var(--border)`, `var(--panel)`, `var(--muted)`, `var(--win-shadow)`, etc. Avoid hardcoded colors unless adding a new token intentionally.
- When touching styles, check both light and dark themes, especially borders, dividers, shadows, and muted text contrast.
- Do not use emojis or Unicode glyphs as icons. Use SVG icons with `stroke="currentColor"` and consistent sizing/stroke.
- Icon-only buttons need an `aria-label`.
- Keep UI consistent with the desktop/workspace metaphor already present in `frontend/src/workspace/`.

## BUBU Navigation

BUBU can open windows using `[[GO:/ruta]]` markers. The route sitemap is in `backend/src/lib/routes.js`. `backend/src/routes/ai.js` has a fallback route inference path if the model omits the marker.

## Working Guidance For Codex

- Prefer small, scoped edits that match the existing module boundaries.
- Do not overwrite user changes in this repo; there may be an active dirty worktree.
- Before changing behavior, inspect the relevant route/lib/component and the data shape it consumes.
- If backend behavior changes, mention that the user needs to restart the backend.
- Do not start long-running backend/frontend dev servers unless the user asks for a runnable local session.
