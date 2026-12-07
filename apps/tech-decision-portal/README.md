# React + TypeScript + Node.js

## SharePoint Sources

The React app keeps MSAL sign-in for the user experience. SharePoint list data is read or written only through the local FastAPI service; the browser no longer sends Graph requests or contains list IDs. App-only credentials belong in `backend/.env`, never in frontend settings. Frontend settings use `APP_*` names; existing environment keys remain supported as aliases.

The backend allow-list maps these logical source keys to the verified site lists:

| Source key | Screens | Allowed operations |
| --- | --- | --- |
| `decisionframeworkquestions` | Submit, My Submissions, Submissions, Review, Prioritize, Portfolio, Budget, SharePoint Update Test | GET; manual POST and PATCH |
| `blueprintquestions` | Submit question bank, Blueprint Knowledge Administration | GET only |
| `knowledgesources` | Blueprint Knowledge Administration | GET; manual POST and PATCH |
| `questionknowledgemapping` | Blueprint Knowledge Administration | GET; manual POST and PATCH |
| `assesmentsynopsis` | Blueprint Documents | GET only |
| `pjsquestions` | Home page, Submit page, and SharePoint Site Data (`/sharepoint`) | GET only |

There is no DELETE route. API callers can provide only a logical source key; arbitrary site, list, or item URLs are not accepted. The dashboard, Knowledge Hub, confirmation, team, settings, and fallback routes do not load source records directly. Knowledge Hub still uses its existing fallback data and legacy Shared Documents links. Blueprint Documents shows synopsis records only: the verified synopsis list has no document-library type or confirmed file URL field.

## Configuration

Copy `backend/.env.example` to `backend/.env` and fill in `TENANT_ID`, `CLIENT_ID`, and `CLIENT_SECRET`. Preserve any existing runtime `.env` values while updating it. `SHAREPOINT_HOSTNAME` must be a hostname only, and `SHAREPOINT_SITE_PATH` is relative to that host. `FRONTEND_ORIGIN` defaults to `http://localhost:5173`; `ENVIRONMENT=development` enables the read-only source metadata endpoint.

The backend app registration requires Microsoft Graph **Application** permission `Sites.Selected`, admin consent, and a site-level `write` grant for the configured SharePoint site (the API includes manual create/update routes). Current endpoints use app-only credentials and do **not** validate the signed-in user's token or enforce user/role authorization. This is local-development scaffolding, not production authorization; do not expose or deploy the service until that boundary is implemented.

The five list IDs live only in `backend/app/sharepoint_sources.py`. UI field mappings remain in `src/lib/sharepoint-config.ts`; display-name-based mappings and `field_1` through `field_78` must be confirmed against live metadata before production writes. Lookup serialization uses the corresponding SharePoint lookup ID.

## Run Locally

Install dependencies once from `apps/tech-decision-portal`:

```powershell
npm install
python -m pip install -r backend/requirements.txt
```

Then start both the backend and frontend in one PowerShell terminal:

```powershell
npm run dev:all
```

Open `http://localhost:5173/`. Keep the terminal open while using the app; press `Ctrl+C` to stop both services. The API listens locally at `http://127.0.0.1:8000`.

To run either service manually, start the backend from the `backend` folder:

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Or, from `apps/tech-decision-portal`, start only the frontend:

```powershell
node scripts/server.mjs --watch
```

The frontend runs on Node.js: `node scripts/server.mjs --watch` builds and serves during development, `node scripts/build.mjs` creates a production build, and `node scripts/server.mjs` serves that build.

Safe read checks are `GET /api/health` and `GET /api/sharepoint/{source-key}/items` for each of the five keys above. Do not test POST or PATCH against production data. Source metadata is development-only. A successful MSAL sign-in does not prove that the backend app registration has SharePoint access.

## Legacy References And Follow-Up

The legacy `DecisionFrameworkQuestionaire` spelling remains in `.env.local`; do not replace it globally. Its old list ID was not found in current source/config, and the backend no longer reads a single-list environment variable. Any existing `SHAREPOINT_LIST_ID` entry in `backend/.env` is now unused; it was left untouched. The Settings page retains its legacy destination label/link with a verification TODO. Stale generated `dist` output may contain older references; it is not authoritative until rebuilt.

The existing Knowledge Hub fallback and hard-coded Shared Documents URLs are preserved pending a separately verified document-library API. No file URL is inferred from `assesmentsynopsis` records.

## Frontend Tooling

The frontend uses Rollup, TypeScript transpilation, PostCSS, and a Node.js HTTP server.

Currently, two official plugins are available:


## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      ...tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      ...tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      ...tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Validation

### Available Checks

For quick validation without running the full build:

```bash
# Type check
npm run check:fast

# Type check and production build
npm run check
```

Available scripts:
- `npm run check:fast` - TypeScript check
- `npm run check` - TypeScript check and Node build

