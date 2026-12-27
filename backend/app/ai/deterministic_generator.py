"""Deterministic rule-based workflow generator (fallback when local Ollama is offline)."""

from __future__ import annotations

import re
from typing import Any

from app.schemas.workflow import WorkflowDefinitionSchema, WorkflowStepSchema


def _find_matching_column(text: str, columns: list[str], preferred_keywords: list[str]) -> str:
    """Match a column name mentioned in the instruction, or fall back to keyword heuristics."""
    lower = text.lower()
    # Direct mention in instruction
    for col in columns:
        if re.search(rf"\b{re.escape(col.lower())}\b", lower):
            return col
    # Preferred keyword match
    for kw in preferred_keywords:
        for col in columns:
            if kw in col.lower():
                return col
    return ""


def _pick_group_and_value_columns(text: str, columns: list[str]) -> tuple[str, str]:
    """Identify likely group_by and numeric target columns for aggregation."""
    lower = text.lower()
    group_by = ""
    value_col = ""

    # Pattern: "<metric> by <dimension>"
    by_match = re.search(r"([a-z0-9_]+)\s+by\s+([a-z0-9_]+)", lower)
    if by_match:
        metric_word, group_word = by_match.group(1), by_match.group(2)
        for col in columns:
            if group_word in col.lower() and not group_by:
                group_by = col
            if metric_word in col.lower() and not value_col:
                value_col = col

    if not group_by:
        group_by = _find_matching_column(
            text, columns, ["city", "region", "country", "category", "product", "department", "customer", "month", "date"]
        )
    if not value_col:
        value_col = _find_matching_column(
            text, columns, ["sales", "revenue", "amount", "total", "price", "cost", "quantity", "profit", "value"]
        )
    if not group_by and columns:
        group_by = columns[0]
    if value_col == group_by:
        value_col = ""
    return group_by, value_col


def generate_deterministic_workflow(
    instruction: str,
    *,
    file_types: list[str] | None = None,
    columns: list[str] | None = None,
) -> tuple[WorkflowDefinitionSchema, str]:
    """Convert a plain-English instruction into a structured, allowlisted workflow."""
    text = instruction.lower()
    cols = columns or []
    ftypes = [f.lower() for f in (file_types or [])]

    steps: list[WorkflowStepSchema] = []

    def add_step(operation: str, parameters: dict[str, Any] | None = None, label: str | None = None) -> None:
        step_id = f"step_{len(steps) + 1}"
        depends_on = [steps[-1].id] if steps else []
        steps.append(
            WorkflowStepSchema(
                id=step_id,
                operation=operation,
                parameters=parameters or {},
                depends_on=depends_on,
                label=label,
            )
        )

    is_pdf = "pdf" in ftypes or ("pdf" in text and "csv" not in ftypes and "xlsx" not in ftypes and "xls" not in ftypes)
    is_excel = any(ft in {"xlsx", "xls"} for ft in ftypes) or ("excel" in text and "csv" not in ftypes)

    if is_pdf:
        add_step("extract_pdf_text", {"file_index": 0}, "Extract PDF Text")
        add_step("generate_report", {"filename": "pdf_extraction_report.pdf"}, "Generate PDF Report")
        definition = WorkflowDefinitionSchema(
            name="PDF Text Extraction",
            description="Extract selectable text from the uploaded PDF and generate a summary report.",
            steps=steps,
        )
        explanation = (
            "Created a PDF text extraction workflow using the deterministic generator. "
            "It extracts selectable text (without OCR for scanned images) and writes a PDF summary report."
        )
        return definition, explanation

    # Tabular input step
    if is_excel:
        add_step("read_excel", {"file_index": 0, "sheet_name": ""}, "Read Excel File")
    else:
        add_step("read_csv", {"file_index": 0}, "Read CSV File")

    # Cleaning operations
    if any(k in text for k in ["duplicate", "dedup", "unique", "clean"]):
        add_step("remove_duplicates", {"subset": ""}, "Remove Duplicates")

    if any(k in text for k in ["missing", "null", "blank", "empty", "nan", "audit", "clean"]):
        add_step("identify_missing_values", {}, "Identify Missing Values")

    if any(k in text for k in ["fill", "replace missing", "impute"]):
        strategy = "zero"
        if "mean" in text or "average" in text:
            strategy = "mean"
        elif "median" in text:
            strategy = "median"
        elif "mode" in text or "frequent" in text:
            strategy = "mode"
        elif "forward" in text:
            strategy = "forward_fill"
        add_step("fill_missing_values", {"strategy": strategy, "column": ""}, f"Fill Missing ({strategy.title()})")

    if any(k in text for k in ["filter", "only", "where"]):
        col = _find_matching_column(text, cols, ["city", "region", "product", "status", "category"]) or (cols[0] if cols else "")
        if col:
            add_step("filter_rows", {"column": col, "operator": "not_null", "value": ""}, f"Filter {col}")

    if any(k in text for k in ["sort", "order by", "highest", "lowest", "top"]):
        ascending = "ascending" in text or "lowest" in text or "oldest" in text
        sort_col = _find_matching_column(text, cols, ["sales", "date", "revenue", "amount", "price", "name"]) or (cols[0] if cols else "")
        if sort_col:
            add_step("sort_data", {"column": sort_col, "ascending": ascending}, f"Sort by {sort_col}")

    # Analysis operations — ignore "sort by"/"order by" phrases when detecting grouping
    text_for_group = re.sub(r"\b(sort|order|filtered|filter)\s+by\s+[a-z0-9_]+", "", text)
    if any(k in text_for_group for k in ["by ", "group", "region", "city", "category", "monthly", "per "]):
        group_by, val_col = _pick_group_and_value_columns(text_for_group, cols)
        agg = "sum"
        if "average" in text or "mean" in text or "avg" in text:
            agg = "mean"
        elif "count" in text or "how many" in text:
            agg = "count"
        elif "max" in text or "maximum" in text:
            agg = "max"
        elif "min" in text or "minimum" in text:
            agg = "min"
        if group_by:
            add_step(
                "group_and_aggregate",
                {"group_by": group_by, "column": val_col, "aggregation": agg},
                f"{agg.title()} by {group_by}",
            )

    if any(k in text for k in ["total", "average", "sum", "totals"]):
        add_step("calculate_totals_and_averages", {"column": ""}, "Calculate Totals & Averages")

    if any(k in text for k in ["stat", "summary", "overview", "describe", "report", "analy"]):
        add_step("generate_summary_statistics", {}, "Summary Statistics")

    # Export operations — ensure users always receive useful downloadable files
    wants_csv = "csv" in text
    wants_excel = "excel" in text or "xlsx" in text or "spreadsheet" in text
    wants_pdf = "pdf" in text or "report" in text

    if not (wants_csv or wants_excel or wants_pdf):
        add_step("export_csv", {"filename": "cleaned_data.csv"}, "Export CSV")
        add_step("export_excel", {"filename": "cleaned_data.xlsx"}, "Export Excel")
        add_step("generate_report", {"filename": "workloom_report.pdf"}, "Generate PDF Report")
    else:
        add_step("export_csv", {"filename": "cleaned_data.csv"}, "Export CSV")
        add_step("export_excel", {"filename": "cleaned_data.xlsx"}, "Export Excel")
        if wants_pdf:
            add_step("generate_report", {"filename": "workloom_report.pdf"}, "Generate PDF Report")

    # Derive crisp title
    if "sales" in text:
        name = "Sales Data Cleaning & Analysis"
    elif "missing" in text:
        name = "Missing Value Audit Workflow"
    elif "duplicate" in text:
        name = "Duplicate Removal Workflow"
    else:
        name = "Automated Data Workflow"

    definition = WorkflowDefinitionSchema(
        name=name,
        description=instruction.strip()[:280],
        steps=steps,
    )
    explanation = (
        f"Generated {len(steps)} allowlisted steps using the deterministic parser "
        f"based on your instruction"
        + (f" and detected columns ({', '.join(cols[:5])})." if cols else ".")
        + " Review and edit any step before approving execution."
    )
    return definition, explanation
