"""Optional local Ollama integration for schema-constrained workflow generation."""

from __future__ import annotations

import json
from typing import Any

import httpx

from app.config import settings
from app.schemas.workflow import WorkflowDefinitionSchema
from app.workflow.registry import OPERATIONS


def check_ollama_status() -> dict[str, Any]:
    """Safely check whether a local Ollama server is reachable (development mode)."""
    try:
        with httpx.Client(timeout=2.5) as client:
            resp = client.get(f"{settings.ollama_base_url.rstrip('/')}/api/tags")
            if resp.status_code == 200:
                models = [m.get("name", "") for m in resp.json().get("models", [])]
                return {
                    "available": True,
                    "base_url": settings.ollama_base_url,
                    "configured_model": settings.ollama_model,
                    "installed_models": models,
                }
            return {
                "available": False,
                "base_url": settings.ollama_base_url,
                "configured_model": settings.ollama_model,
                "reason": f"Ollama returned HTTP {resp.status_code}.",
            }
    except Exception:
        return {
            "available": False,
            "base_url": settings.ollama_base_url,
            "configured_model": settings.ollama_model,
            "reason": "Local Ollama server is not running. Deterministic fallback is active.",
        }


def _build_system_prompt(file_types: list[str], columns: list[str]) -> str:
    allowed_ops = "\n".join(
        f"- {op.id}: {op.description} (required: {op.required_params})"
        for op in OPERATIONS
    )
    return (
        "You are Workloom AI's workflow planner.\n"
        "Convert the user's plain-English task into a valid JSON workflow.\n"
        "NEVER output Python code or shell commands. ONLY use these allowlisted operations:\n"
        f"{allowed_ops}\n\n"
        f"Attached file types: {file_types or ['unknown']}\n"
        f"Available columns: {columns or ['unknown']}\n\n"
        "Return strict JSON matching this schema:\n"
        "{\n"
        '  "name": "Short workflow name",\n'
        '  "description": "One-line description",\n'
        '  "steps": [\n'
        '    {"id": "step_1", "operation": "read_csv", "parameters": {}, "depends_on": []}\n'
        "  ]\n"
        "}\n"
    )


def generate_with_ollama(
    instruction: str,
    *,
    file_types: list[str] | None = None,
    columns: list[str] | None = None,
) -> tuple[WorkflowDefinitionSchema, str]:
    """Call local Ollama with JSON mode and validate against WorkflowDefinitionSchema."""
    prompt = _build_system_prompt(file_types or [], columns or [])
    payload = {
        "model": settings.ollama_model,
        "system": prompt,
        "prompt": instruction,
        "stream": False,
        "format": "json",
        "options": {"temperature": 0.1},
    }

    with httpx.Client(timeout=settings.ollama_timeout_seconds) as client:
        response = client.post(
            f"{settings.ollama_base_url.rstrip('/')}/api/generate",
            json=payload,
        )
        response.raise_for_status()
        body = response.json()
        raw_text = body.get("response", "").strip()
        parsed = json.loads(raw_text)
        definition = WorkflowDefinitionSchema.model_validate(parsed)

    explanation = (
        f"Generated {len(definition.steps)} steps using local Ollama model "
        f"'{settings.ollama_model}' and validated against the Workloom AI schema."
    )
    return definition, explanation
