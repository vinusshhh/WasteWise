# WasteWise

WasteWise is a React-based waste disposal guide with a lightweight API layer. Users enter a waste item and get disposal steps, safety notes, and Reduce/Reuse/Recycle guidance.

## Features

- React-based single-page interface
- Waste search API at `/api/search`
- Local dataset plus optional OpenAI fallback for unknown items
- Better matching for natural phrases and common typos
- Vercel-friendly layout with serverless API routes

## Run locally

1. Install Node.js from https://nodejs.org
2. Open PowerShell in this folder.
3. Run:

```powershell
npm start
```

4. Open `http://localhost:3000`

## Deploy on Vercel

1. Push this folder to GitHub.
2. Import the repo into Vercel.
3. Set the framework preset to `Other`.
4. Root directory should stay as the repository root.
5. Add an environment variable named `OPENAI_API_KEY` if you want AI fallback for unknown waste items.
6. Deploy.
7. After deployment, test:

```text
https://your-domain.vercel.app/api/search?q=broken charger
https://your-domain.vercel.app/api/search?q=where do i throw used cooking oil
```

## How search works

- Known items are served from `data/waste-guide.json`.
- `/api/search` first tries the local guide.
- If no strong match is found and `OPENAI_API_KEY` exists, the API asks OpenAI for generic disposal guidance.
- The matcher also normalizes typos, removes filler words, and understands broader phrases like `how to throw old battery`.

## Connect to ChatGPT

1. Deploy the app.
2. Replace the server URL in `openapi.yaml` with your real deployed domain.
3. In ChatGPT, create a custom GPT and add an Action using `openapi.yaml`.
4. The GPT can then call your hosted `/api/search` endpoint directly.

## Important note

AI fallback gives broad best-practice guidance, but disposal rules can vary by city. For hazardous or medical waste, local regulations should still be checked.
