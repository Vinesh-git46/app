# GDOT Blueprint Technology Decision Framework

A guided portal for submitting, reviewing, prioritizing, and tracking transportation technology ideas.

## Technology

- **Frontend:** React 19, TypeScript, React Router, and a custom Rollup/PostCSS build.
- **Frontend server:** Node.js HTTP server provided by the project scripts.
- **Backend:** Python FastAPI service, run with Uvicorn.
- **Integrations:** Microsoft Entra ID authentication via MSAL, SharePoint through the backend, and configured Copilot/Power Automate and Azure AI Search integrations.

The frontend and backend are kept together in the existing application folder. The backend has its own Python dependency list; the frontend has npm and Bun lockfiles. The documented local workflow uses npm.

## Prerequisites

- Node.js and npm
- Python and pip
- A Microsoft Entra app registration and any external integration configuration required for the features you use

## Local setup

From the repository root, enter the application folder:

```powershell
cd apps/tech-decision-portal
npm install
python -m pip install -r backend/requirements.txt
```

Use the existing environment templates as references:

- Frontend: `apps/tech-decision-portal/.env.example`
- Backend: `apps/tech-decision-portal/backend/.env.example`

Create or update local environment files only as needed. Do not overwrite an existing `.env.local` or `backend/.env` without preserving its contents, and never commit credentials or tokens. Frontend settings use the `APP_*` names documented in the frontend template and build script. Backend settings include `TENANT_ID`, `CLIENT_ID`, `CLIENT_SECRET`, `SHAREPOINT_HOSTNAME`, `SHAREPOINT_SITE_PATH`, `FRONTEND_ORIGIN`, and `ENVIRONMENT`.

## Development

From `apps/tech-decision-portal`, start the frontend and local API together:

```powershell
npm run dev:all
```

The frontend is served at `http://localhost:5173/`; the local FastAPI service listens at `http://127.0.0.1:8000`. To run only the frontend, use `npm run dev`. The backend can also be started from its directory with:

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

## Build and checks

Run these commands from `apps/tech-decision-portal`:

```powershell
npm run check
npm run build
```

`npm run check` performs the TypeScript check and production build. The build output is written to `dist/`. `npm run build` runs the existing production build directly.

The backend includes a standard-library `unittest` test. From `apps/tech-decision-portal/backend`, run:

```powershell
python -m unittest -v test_sharepoint_concurrency.py
```

## Repository layout

```text
apps/tech-decision-portal/
  src/                 React application, routes, components, and integrations
  public/              Static assets
  app-gen-sdk/         Generated application data and RPC SDK
  backend/             FastAPI service, SharePoint integration, and tests
  scripts/             Existing build, server, and local orchestration scripts
  package.json         Frontend scripts and dependencies
  package-lock.json    npm lockfile
  bun.lock             Bun lockfile
data-model/            Data-model assets
docs/                  Project overview and scope
project.json           Project metadata
```

## Deployment considerations

There is no deployment configuration in this repository. The frontend build produces static assets, while the FastAPI backend is a separate service; a hosting setup must serve the frontend and backend and configure the API URL, CORS origin, OAuth redirect URLs, and integration settings for the deployed domains.

The existing backend documentation notes that API requests do not yet validate the signed-in user's token or enforce user/role authorization. Do not expose the backend publicly until the required authorization boundary is implemented and reviewed.

The build script replaces configured frontend values into browser-delivered JavaScript. Treat frontend configuration as public: do not configure secrets such as an Azure AI Search API key in client-side settings. Keep app-only credentials in the backend environment, never in the repository.

No CI/CD or deployment workflow is currently included. A future CI workflow could run the existing frontend check/build and backend unittest; deployment should be configured separately after the target hosting platform and production security requirements are decided.
