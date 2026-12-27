# Workloom AI — Architecture Overview

## Core Principle

Workloom AI turns plain-English user instructions into **validated, structured, editable workflows** that run exclusively through an **allowlisted operation registry**—never by executing AI-generated Python code.

```text
USER
 ↓
REACT FRONTEND (Vite + TypeScript + Tailwind + React Flow)
 ↓
FASTAPI BACKEND (/api/*)
 ↓
AI INSTRUCTION PROCESSOR (Ollama local LLM OR deterministic fallback)
 ↓
STRUCTURED WORKFLOW GENERATOR (JSON)
 ↓
WORKFLOW VALIDATOR (Pydantic schema + allowlist + dependency checks)
 ↓
VISUAL WORKFLOW PREVIEW (User edits & inspects nodes)
 ↓
EXPLICIT USER APPROVAL
 ↓
WORKFLOW EXECUTION ENGINE (Predefined Pandas / OpenPyXL / PyMuPDF ops)
 ↓
RESULT PROCESSOR (Stats, charts, CSV/Excel/PDF exports)
 ↓
SQLITE DATABASE & DOWNLOADABLE OUTPUTS
```

## Stage 1 Scope

In Stage 1 we establish the vertical slice connecting the React frontend to the FastAPI backend:

- **Frontend (`frontend/`)**: Vite + React + TypeScript + Tailwind CSS v4 + Lucide icons. Calls `GET /api/health` via the Vite dev proxy (`/api` → `http://127.0.0.1:8000`) to avoid CORS complexity during local development while also configuring CORS properly on the backend for production or direct URL usage.
- **Backend (`backend/`)**: FastAPI application with typed configuration (`app/config.py`), Pydantic response schema (`app/schemas/health.py`), and modular health router (`app/api/health.py`).
- **Placeholder Packages**: Empty `__init__.py` packages (`ai/`, `workflow/`, `operations/`, `data_processing/`, `database/`, `services/`) establish clear boundaries for Stages 2–8 without introducing premature complexity.

## Why Separate `frontend/` and `backend/`?

1. **Free-first deployment flexibility**: The static React build can be hosted on GitHub Pages (or any free static host) while FastAPI runs separately on a Python host such as Hugging Face Spaces.
2. **Clear responsibility boundary**: The frontend focuses on UX, visual workflow editing, and result display; the backend owns validation, security enforcement, file handling, AI calls, and data processing.
3. **Research readiness**: Isolating `ai/`, `workflow/`, and `operations/` makes it straightforward in later stages to benchmark LLM-generated workflows against deterministic templates.
