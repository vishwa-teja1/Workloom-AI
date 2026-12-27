# Workloom AI — REST API Reference

Base URL (local development): `http://127.0.0.1:8000/api`  
Interactive Swagger UI: `http://127.0.0.1:8000/docs`

## System
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Live API health, version, Python runtime, AI mode, UTC timestamp |
| `GET` | `/api/system/dashboard` | Real SQLite counts + recent workflows and executions |
| `GET` | `/api/system/ai-status` | Configured AI mode, upload/time limits, and local Ollama reachability |
| `POST` | `/api/system/cleanup-temp` | Removes orphaned temp upload files not tracked in SQLite |

## Files
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/files/upload` | Upload CSV, XLSX, XLS, or text-based PDF (multipart `file` field) |
| `POST` | `/api/files/sample/sales` | Load the bundled `sales_sample.csv` dataset for instant demo runs |
| `GET` | `/api/files` | List uploaded files with metadata and preview JSON |
| `GET` | `/api/files/{file_id}` | Fetch metadata & preview for a specific uploaded file |
| `DELETE` | `/api/files/{file_id}` | Delete uploaded file from SQLite and disk |

## Operations & Templates
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/operations` | Full metadata & parameter schemas for all 14 allowlisted operations |
| `GET` | `/api/templates` | Ready-to-use prompt templates |

## Workflows
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/workflows/generate` | Convert plain-English instruction into a validated workflow JSON (never executes automatically) |
| `POST` | `/api/workflows/validate` | Re-validate a workflow JSON definition against the allowlist and attached files |
| `GET` | `/api/workflows` | List saved workflows with latest execution status |
| `GET` | `/api/workflows/{workflow_id}` | Fetch full workflow record |
| `PUT` | `/api/workflows/{workflow_id}` | Save user edits from the React Flow editor and re-validate |
| `DELETE` | `/api/workflows/{workflow_id}` | Delete a saved workflow and its execution history |
| `POST` | `/api/workflows/{workflow_id}/execute` | Execute a workflow **only when `{"approved": true}` is sent** |

## Executions & Downloads
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/executions` | List execution history |
| `GET` | `/api/executions/{execution_id}` | Fetch detailed run summary, step logs, charts, previews, and artifact links |
| `GET` | `/api/executions/{execution_id}/download/{type}` | Safely download `csv`, `xlsx`, or `pdf` generated output |
