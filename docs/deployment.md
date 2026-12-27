# Workloom AI — Free-First Deployment Guide

## Recommended Free Architecture

| Layer | Free Option | Notes & Limitations |
| :--- | :--- | :--- |
| **Frontend** | GitHub Pages / Netlify / Vercel free static hosting | Build `frontend/dist/` with `VITE_API_BASE_URL` pointing to your public backend URL |
| **Backend** | Hugging Face Spaces (Docker SDK) or similar free-tier Python host | Free containers sleep when idle and have finite RAM/disk |
| **AI Mode (Public Demo)** | `AI_PROVIDER=deterministic` | **Never expose a local Ollama endpoint publicly** |
| **AI Mode (Local Dev)** | `AI_PROVIDER=ollama` with `qwen2.5:3b` | Runs 100% locally on your machine for free |
| **Database** | SQLite | Works cleanly on single-instance deployments with ephemeral/persistent disk caveats |

## Local Ollama Setup (Optional, Stage 4+)

1. Install Ollama from https://ollama.com/download
2. Pull a lightweight instruction-following model:
   ```powershell
   ollama pull qwen2.5:3b
   ```
3. Set `AI_PROVIDER=ollama` in `backend/.env` (or choose **Local Ollama** in the Create Workflow dropdown).
4. If Ollama is stopped or returns invalid JSON, Workloom AI automatically falls back to the deterministic workflow parser.

## Deploying the Backend to Hugging Face Spaces (Docker)

1. Create a new **Space** with the **Docker** SDK.
2. Push the contents of `backend/` (including `Dockerfile`) to the Space repository.
3. Configure environment variables:
   - `APP_ENV=production`
   - `AI_PROVIDER=deterministic`
   - `CORS_ORIGINS=https://<your-username>.github.io`
   - `MAX_UPLOAD_SIZE_MB=10`
4. Space serves FastAPI on port `7860` (`GET /api/health`).

## Deploying the Frontend

Set `VITE_API_BASE_URL=https://<your-space-url>` and run:
```bash
cd frontend
npm install
npm run build
```
Upload `frontend/dist/` to your static host.
