"""Unified workflow generator combining Ollama (optional) and deterministic fallback."""

from __future__ import annotations

from app.ai.deterministic_generator import generate_deterministic_workflow
from app.ai.ollama_client import generate_with_ollama
from app.config import settings
from app.schemas.workflow import ValidationResultSchema, WorkflowDefinitionSchema
from app.workflow.validator import validate_workflow


def generate_workflow(
    instruction: str,
    *,
    file_types: list[str] | None = None,
    columns: list[str] | None = None,
    prefer_ai: str = "auto",
) -> tuple[WorkflowDefinitionSchema, str, str, ValidationResultSchema]:
    """
    Generate and validate a structured workflow.

    Returns: (definition, generator_mode, explanation, validation_result)
    """
    should_try_ollama = (
        prefer_ai == "ollama"
        or (prefer_ai == "auto" and settings.ai_provider.lower() == "ollama")
    )

    if should_try_ollama:
        try:
            definition, explanation = generate_with_ollama(
                instruction,
                file_types=file_types,
                columns=columns,
            )
            validation = validate_workflow(
                definition,
                available_columns=columns,
                attached_file_types=file_types,
            )
            if validation.is_valid:
                return definition, "ollama", explanation, validation
            fallback_note = (
                "Ollama produced a workflow with validation errors, so Workloom AI "
                "switched to the reliable deterministic generator. "
            )
        except Exception:
            fallback_note = (
                "Local Ollama is unavailable, so Workloom AI switched to the "
                "deterministic workflow generator. "
            )
    else:
        fallback_note = ""

    definition, explanation = generate_deterministic_workflow(
        instruction,
        file_types=file_types,
        columns=columns,
    )
    validation = validate_workflow(
        definition,
        available_columns=columns,
        attached_file_types=file_types,
    )
    mode = "deterministic_fallback" if fallback_note else "deterministic"
    return definition, mode, fallback_note + explanation, validation
