"""Strict workflow validator enforcing allowlisting, DAG order, and parameter safety."""

from __future__ import annotations

import re
from collections import deque
from typing import Any

from app.schemas.workflow import (
    ValidationIssueSchema,
    ValidationResultSchema,
    WorkflowDefinitionSchema,
)
from app.workflow.registry import OPERATION_MAP

# Defense-in-depth check against code-injection patterns inside parameters
_FORBIDDEN_PATTERNS = re.compile(
    r"(__import__|eval\s*\(|exec\s*\(|os\.system|subprocess\.|open\s*\(|<script)",
    re.IGNORECASE,
)


def _scan_value_for_code_injection(value: Any) -> str | None:
    if isinstance(value, str):
        if _FORBIDDEN_PATTERNS.search(value):
            return f"Disallowed expression detected in parameter value: {value[:60]}"
    elif isinstance(value, dict):
        for v in value.values():
            err = _scan_value_for_code_injection(v)
            if err:
                return err
    elif isinstance(value, list):
        for item in value:
            err = _scan_value_for_code_injection(item)
            if err:
                return err
    return None


def _topological_sort(step_ids: list[str], deps: dict[str, list[str]]) -> list[str] | None:
    """Return topological order of steps, or None if a cycle exists."""
    indegree = {sid: 0 for sid in step_ids}
    adjacency: dict[str, list[str]] = {sid: [] for sid in step_ids}

    for sid in step_ids:
        for dep in deps.get(sid, []):
            if dep in adjacency:
                adjacency[dep].append(sid)
                indegree[sid] += 1

    queue = deque([sid for sid in step_ids if indegree[sid] == 0])
    order: list[str] = []

    while queue:
        current = queue.popleft()
        order.append(current)
        for nxt in adjacency[current]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)

    if len(order) != len(step_ids):
        return None
    return order


def validate_workflow(
    definition: WorkflowDefinitionSchema,
    *,
    available_columns: list[str] | None = None,
    attached_file_types: list[str] | None = None,
) -> ValidationResultSchema:
    """Validate a structured workflow definition before preview/approval/execution."""
    issues: list[ValidationIssueSchema] = []
    seen_ids: set[str] = set()
    step_ids = [s.id for s in definition.steps]
    deps_map: dict[str, list[str]] = {}

    for step in definition.steps:
        if step.id in seen_ids:
            issues.append(
                ValidationIssueSchema(
                    severity="error",
                    step_id=step.id,
                    code="DUPLICATE_STEP_ID",
                    message=f"Duplicate step id '{step.id}'. Every step must have a unique ID.",
                )
            )
        seen_ids.add(step.id)

        spec = OPERATION_MAP.get(step.operation)
        if spec is None:
            issues.append(
                ValidationIssueSchema(
                    severity="error",
                    step_id=step.id,
                    code="UNSUPPORTED_OPERATION",
                    message=(
                        f"Operation '{step.operation}' is not in the allowlisted registry. "
                        "Arbitrary code or unknown operations are rejected."
                    ),
                )
            )
            deps_map[step.id] = step.depends_on
            continue

        # Scan parameters for unsafe expressions
        unsafe = _scan_value_for_code_injection(step.parameters)
        if unsafe:
            issues.append(
                ValidationIssueSchema(
                    severity="error",
                    step_id=step.id,
                    code="UNSAFE_PARAMETER",
                    message=unsafe,
                )
            )

        # Required parameter check
        for req in spec.required_params:
            val = step.parameters.get(req)
            if val is None or (isinstance(val, str) and not val.strip()):
                issues.append(
                    ValidationIssueSchema(
                        severity="error",
                        step_id=step.id,
                        code="MISSING_PARAMETER",
                        message=f"Step '{spec.label}' requires parameter '{req}'.",
                    )
                )

        # Validate column references when known from uploaded file
        if available_columns:
            col_set = set(available_columns)
            for param_spec in spec.parameters:
                if param_spec["type"] in {"column", "column_optional"}:
                    p_name = param_spec["name"]
                    val = step.parameters.get(p_name)
                    if isinstance(val, str) and val.strip() and val.strip() not in col_set:
                        issues.append(
                            ValidationIssueSchema(
                                severity="warning",
                                step_id=step.id,
                                code="UNKNOWN_COLUMN",
                                message=(
                                    f"Column '{val}' does not match columns in the attached file "
                                    f"({', '.join(available_columns[:6])}). Please verify before running."
                                ),
                            )
                        )

        # Dependency existence checks
        valid_deps: list[str] = []
        for dep_id in step.depends_on:
            if dep_id == step.id:
                issues.append(
                    ValidationIssueSchema(
                        severity="error",
                        step_id=step.id,
                        code="SELF_DEPENDENCY",
                        message=f"Step '{step.id}' cannot depend on itself.",
                    )
                )
            elif dep_id not in step_ids:
                issues.append(
                    ValidationIssueSchema(
                        severity="error",
                        step_id=step.id,
                        code="MISSING_DEPENDENCY",
                        message=f"Step '{step.id}' references missing dependency '{dep_id}'.",
                    )
                )
            else:
                valid_deps.append(dep_id)
        deps_map[step.id] = valid_deps

    # Cycle detection & topological order
    order = _topological_sort(step_ids, deps_map)
    if order is None:
        issues.append(
            ValidationIssueSchema(
                severity="error",
                code="CYCLIC_DEPENDENCY",
                message="Workflow contains a circular dependency between steps.",
            )
        )
        order = step_ids

    # Check data availability across ordered steps
    has_dataframe = False
    has_text = False
    for sid in order:
        step = next((s for s in definition.steps if s.id == sid), None)
        if step is None:
            continue
        spec = OPERATION_MAP.get(step.operation)
        if spec is None:
            continue

        if spec.input_type == "dataframe" and not has_dataframe:
            issues.append(
                ValidationIssueSchema(
                    severity="error",
                    step_id=step.id,
                    code="MISSING_DATA_INPUT",
                    message=(
                        f"'{spec.label}' needs tabular data. Place a 'Read CSV' or "
                        "'Read Excel' step before it."
                    ),
                )
            )
        if spec.input_type == "any" and not (has_dataframe or has_text):
            issues.append(
                ValidationIssueSchema(
                    severity="warning",
                    step_id=step.id,
                    code="NO_PRIOR_OUTPUT",
                    message=f"'{spec.label}' runs best after reading a CSV, Excel, or PDF file.",
                )
            )

        if step.operation in {"read_csv", "read_excel"}:
            has_dataframe = True
        elif step.operation == "extract_pdf_text":
            has_text = True

        # File compatibility warning
        if attached_file_types is not None and len(attached_file_types) > 0:
            types_set = {ft.lower() for ft in attached_file_types}
            if step.operation == "read_csv" and "csv" not in types_set:
                issues.append(
                    ValidationIssueSchema(
                        severity="warning",
                        step_id=step.id,
                        code="FILE_TYPE_MISMATCH",
                        message="Step expects a CSV file, but no CSV file is currently attached.",
                    )
                )
            if step.operation == "read_excel" and not ({"xlsx", "xls"} & types_set):
                issues.append(
                    ValidationIssueSchema(
                        severity="warning",
                        step_id=step.id,
                        code="FILE_TYPE_MISMATCH",
                        message="Step expects an Excel file (.xlsx/.xls), but none is attached.",
                    )
                )
            if step.operation == "extract_pdf_text" and "pdf" not in types_set:
                issues.append(
                    ValidationIssueSchema(
                        severity="warning",
                        step_id=step.id,
                        code="FILE_TYPE_MISMATCH",
                        message="Step expects a PDF file, but no PDF is currently attached.",
                    )
                )

    has_errors = any(issue.severity == "error" for issue in issues)
    return ValidationResultSchema(
        is_valid=not has_errors,
        issues=issues,
        execution_order=order,
    )
