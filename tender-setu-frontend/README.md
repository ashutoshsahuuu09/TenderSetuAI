# TenderSetu AI frontend

Responsive React + Vite + TypeScript client for the TenderSetu FastAPI service.

## Run locally

1. Install Node.js 20+.
2. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the FastAPI origin (default `http://localhost:8000`).
3. From this directory, run `npm install` and `npm run dev`.

The API must be running separately at the configured origin. The frontend calls the `/api/v1` routes and sends bearer access tokens for authenticated requests. Tokens are persisted in browser local storage; expired access tokens are refreshed through `/auth/refresh` when possible.

The interface includes a persistent light/dark theme toggle. If no preference
has been saved, it follows the operating system theme.

## Build

Run `npm run build` to type-check the application and create the production bundle in `dist/`. Use `npm run preview` to serve that bundle locally.

## Included screens

Sign in and registration, dashboard, tender search and details, company profile, bid workspaces with document uploads and checklist generation, AI document analysis, and notifications.
