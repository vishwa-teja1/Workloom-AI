"""Allowlisted operation implementations executed by the Workloom AI engine."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import pandas as pd

from app.data_processing.io_helpers import (
    extract_pdf_content,
    read_csv_dataframe,
    read_excel_dataframe,
    sanitize_value,
    write_csv_output,
    write_excel_output,
    write_pdf_report,
)
from app.database.models import UploadedFile
from app.services.file_service import resolve_uploaded_path


@dataclass
class ExecutionContext:
    """Mutable state passed safely between predefined workflow steps."""

    execution_id: str
    workflow_name: str
    instruction: str
    input_files: list[UploadedFile]
    output_dir: Path

    df: pd.DataFrame | None = None
    cleaned_df: pd.DataFrame | None = None
    aggregated_df: pd.DataFrame | None = None
    summary_stats_df: pd.DataFrame | None = None
    extracted_text: str | None = None

    summary: dict[str, Any] = field(default_factory=dict)
    artifacts: dict[str, dict[str, Any]] = field(default_factory=dict)
    charts: list[dict[str, Any]] = field(default_factory=list)
    step_logs: list[dict[str, Any]] = field(default_factory=list)


def _pick_input_file(ctx: ExecutionContext, params: dict[str, Any], allowed: set[str]) -> UploadedFile:
    if not ctx.input_files:
        raise ValueError("This step requires an uploaded input file, but none were attached.")
    index = int(params.get("file_index", 0) or 0)
    if index < 0 or index >= len(ctx.input_files):
        index = 0
    candidate = ctx.input_files[index]
    if candidate.file_type.lower() not in allowed:
        # Try finding any matching attached file gracefully
        for item in ctx.input_files:
            if item.file_type.lower() in allowed:
                return item
        expected = "/".join(sorted(allowed)).upper()
        raise ValueError(
            f"Expected a {expected} file, but received '{candidate.original_name}' ({candidate.file_type.upper()})."
        )
    return candidate


def _require_df(ctx: ExecutionContext) -> pd.DataFrame:
    if ctx.df is None:
        raise ValueError("No tabular dataset is loaded yet. Add a Read CSV or Read Excel step first.")
    return ctx.df


def _safe_filename(raw: Any, default: str, required_ext: str) -> str:
    name = Path(str(raw or default)).name.strip()
    if not name:
        name = default
    if not name.lower().endswith(required_ext):
        name = f"{Path(name).stem}{required_ext}"
    return name


def _op_read_csv(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    file_rec = _pick_input_file(ctx, params, {"csv"})
    path = resolve_uploaded_path(file_rec.stored_name)
    df = read_csv_dataframe(path)
    ctx.df = df
    ctx.cleaned_df = df.copy()
    ctx.summary["input_rows"] = int(len(df))
    ctx.summary["input_columns"] = int(len(df.columns))
    ctx.summary["source_file"] = file_rec.original_name
    return (
        f"Loaded {len(df)} rows and {len(df.columns)} columns from {file_rec.original_name}.",
        {"rows": int(len(df)), "columns": [str(c) for c in df.columns]},
    )


def _op_read_excel(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    file_rec = _pick_input_file(ctx, params, {"xlsx", "xls"})
    path = resolve_uploaded_path(file_rec.stored_name)
    sheet_raw = str(params.get("sheet_name") or "").strip()
    sheet: str | int = sheet_raw if sheet_raw else 0
    df = read_excel_dataframe(path, sheet_name=sheet)
    ctx.df = df
    ctx.cleaned_df = df.copy()
    ctx.summary["input_rows"] = int(len(df))
    ctx.summary["input_columns"] = int(len(df.columns))
    ctx.summary["source_file"] = file_rec.original_name
    return (
        f"Loaded {len(df)} rows and {len(df.columns)} columns from {file_rec.original_name}.",
        {"rows": int(len(df)), "columns": [str(c) for c in df.columns]},
    )


def _op_extract_pdf_text(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    file_rec = _pick_input_file(ctx, params, {"pdf"})
    path = resolve_uploaded_path(file_rec.stored_name)
    info = extract_pdf_content(path)
    ctx.extracted_text = info["text"]
    ctx.summary["pdf_pages"] = info["page_count"]
    ctx.summary["pdf_words"] = info["word_count"]
    ctx.summary["pdf_chars"] = info["char_count"]
    ctx.summary["source_file"] = file_rec.original_name
    if info["warning"]:
        ctx.summary["pdf_warning"] = info["warning"]

    msg = f"Extracted {info['word_count']} words across {info['page_count']} PDF page(s)."
    if info["warning"]:
        msg = f"{msg} Warning: {info['warning']}"
    return msg, {
        "page_count": info["page_count"],
        "word_count": info["word_count"],
        "warning": info["warning"],
    }


def _op_remove_duplicates(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    before = len(df)
    subset_col = str(params.get("subset") or "").strip()
    if subset_col:
        if subset_col not in df.columns:
            raise ValueError(f"Column '{subset_col}' was not found in the dataset.")
        cleaned = df.drop_duplicates(subset=[subset_col]).reset_index(drop=True)
    else:
        cleaned = df.drop_duplicates().reset_index(drop=True)

    removed = before - len(cleaned)
    ctx.df = cleaned
    ctx.cleaned_df = cleaned.copy()
    ctx.summary["duplicates_removed"] = int(ctx.summary.get("duplicates_removed", 0)) + int(removed)
    ctx.summary["output_rows"] = int(len(cleaned))
    return (
        f"Removed {removed} duplicate row(s); {len(cleaned)} unique row(s) remain.",
        {"duplicates_removed": int(removed), "remaining_rows": int(len(cleaned))},
    )


def _op_identify_missing_values(ctx: ExecutionContext, _params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    counts = {str(col): int(cnt) for col, cnt in df.isna().sum().to_dict().items()}
    total_missing = sum(counts.values())
    non_zero = {col: cnt for col, cnt in counts.items() if cnt > 0}
    ctx.summary["missing_values_total"] = total_missing
    ctx.summary["missing_by_column"] = non_zero

    if non_zero:
        ctx.charts.append(
            {
                "id": "missing_values",
                "title": "Missing Values by Column",
                "type": "bar",
                "x_key": "label",
                "y_key": "value",
                "data": [{"label": col, "value": cnt} for col, cnt in non_zero.items()],
            }
        )

    return (
        f"Found {total_missing} missing value(s) across {len(non_zero)} column(s).",
        {"total_missing": total_missing, "by_column": non_zero},
    )


def _op_fill_missing_values(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx).copy()
    strategy = str(params.get("strategy") or "zero").lower()
    col_name = str(params.get("column") or "").strip()
    constant_value = params.get("value", "Unknown")

    if col_name and col_name not in df.columns:
        raise ValueError(f"Column '{col_name}' was not found in the dataset.")

    targets = [col_name] if col_name else list(df.columns)
    before_missing = int(df[targets].isna().sum().sum())

    if strategy == "forward_fill":
        df[targets] = df[targets].ffill()
    elif strategy == "zero":
        for col in targets:
            if pd.api.types.is_numeric_dtype(df[col]):
                df[col] = df[col].fillna(0)
            else:
                df[col] = df[col].fillna("0")
    elif strategy == "mean":
        for col in targets:
            if pd.api.types.is_numeric_dtype(df[col]) and not df[col].dropna().empty:
                df[col] = df[col].fillna(round(float(df[col].mean()), 2))
    elif strategy == "median":
        for col in targets:
            if pd.api.types.is_numeric_dtype(df[col]) and not df[col].dropna().empty:
                df[col] = df[col].fillna(float(df[col].median()))
    elif strategy == "mode":
        for col in targets:
            mode_vals = df[col].mode(dropna=True)
            if not mode_vals.empty:
                df[col] = df[col].fillna(mode_vals.iloc[0])
    elif strategy == "constant":
        df[targets] = df[targets].fillna(constant_value)
    else:
        raise ValueError(f"Unsupported fill strategy: '{strategy}'.")

    after_missing = int(df[targets].isna().sum().sum())
    filled = max(0, before_missing - after_missing)
    ctx.df = df
    ctx.cleaned_df = df.copy()
    ctx.summary["missing_values_filled"] = int(ctx.summary.get("missing_values_filled", 0)) + filled
    return (
        f"Filled {filled} missing cell(s) using '{strategy}' strategy.",
        {"filled_count": filled, "strategy": strategy},
    )


def _op_filter_rows(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    column = str(params.get("column") or "").strip()
    operator = str(params.get("operator") or "equals").lower()
    raw_value = params.get("value", "")

    if not column or column not in df.columns:
        raise ValueError(f"Filter column '{column}' was not found in the dataset.")

    series = df[column]
    before = len(df)

    if operator == "not_null":
        filtered = df[series.notna()]
    elif operator == "is_null":
        filtered = df[series.isna()]
    elif operator == "contains":
        filtered = df[series.astype(str).str.contains(str(raw_value), case=False, na=False)]
    elif operator in {"greater_than", "less_than", "greater_equal", "less_equal"}:
        numeric_target = float(raw_value)
        numeric_series = pd.to_numeric(series, errors="coerce")
        if operator == "greater_than":
            filtered = df[numeric_series > numeric_target]
        elif operator == "less_than":
            filtered = df[numeric_series < numeric_target]
        elif operator == "greater_equal":
            filtered = df[numeric_series >= numeric_target]
        else:
            filtered = df[numeric_series <= numeric_target]
    elif operator in {"equals", "not_equals"}:
        if pd.api.types.is_numeric_dtype(series):
            try:
                num_val = float(raw_value)
                mask = series == num_val
            except (TypeError, ValueError):
                mask = series.astype(str).str.lower() == str(raw_value).lower()
        else:
            mask = series.astype(str).str.lower() == str(raw_value).lower()
        filtered = df[mask] if operator == "equals" else df[~mask]
    else:
        raise ValueError(f"Unsupported filter operator: '{operator}'.")

    filtered = filtered.reset_index(drop=True)
    ctx.df = filtered
    ctx.cleaned_df = filtered.copy()
    ctx.summary["output_rows"] = int(len(filtered))
    return (
        f"Filtered '{column}' ({operator} {raw_value}): kept {len(filtered)} of {before} row(s).",
        {"before_rows": before, "after_rows": int(len(filtered))},
    )


def _op_sort_data(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    column = str(params.get("column") or "").strip()
    ascending = bool(params.get("ascending", True))
    if not column or column not in df.columns:
        raise ValueError(f"Sort column '{column}' was not found in the dataset.")

    sorted_df = df.sort_values(by=column, ascending=ascending, na_position="last").reset_index(drop=True)
    ctx.df = sorted_df
    ctx.cleaned_df = sorted_df.copy()
    order = "ascending" if ascending else "descending"
    return f"Sorted {len(sorted_df)} row(s) by '{column}' ({order}).", {"column": column, "ascending": ascending}


def _op_group_and_aggregate(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    group_by = str(params.get("group_by") or "").strip()
    target_col = str(params.get("column") or "").strip()
    agg = str(params.get("aggregation") or "sum").lower()

    if not group_by or group_by not in df.columns:
        raise ValueError(f"Group-by column '{group_by}' was not found in the dataset.")
    if agg not in {"sum", "mean", "count", "min", "max"}:
        raise ValueError(f"Unsupported aggregation '{agg}'.")

    if agg == "count" and not target_col:
        result = df.groupby(group_by, dropna=False).size().reset_index(name="count")
        value_col = "count"
    else:
        if not target_col or target_col == group_by:
            numeric_cols = [c for c in df.select_dtypes(include="number").columns.tolist() if c != group_by]
            if not numeric_cols:
                if target_col == group_by:
                    result = df.groupby(group_by, dropna=False).size().reset_index(name="count")
                    value_col = "count"
                    target_col = ""
                else:
                    raise ValueError("No numeric column found for aggregation.")
            else:
                target_col = numeric_cols[0]
        if target_col:
            if target_col not in df.columns:
                raise ValueError(f"Aggregation column '{target_col}' was not found in the dataset.")

            value_col = f"{agg}_{target_col}"
            grouped = (
                df.groupby(group_by, dropna=False)[target_col]
                .agg(agg)
                .reset_index(name=value_col)
            )
            if pd.api.types.is_numeric_dtype(grouped[value_col]):
                grouped[value_col] = grouped[value_col].round(2)
            result = grouped.sort_values(by=value_col, ascending=False).reset_index(drop=True)

    ctx.aggregated_df = result
    ctx.summary["aggregation_label"] = f"{agg.title()} of {target_col or 'rows'} by {group_by}"

    chart_data = [
        {"label": str(sanitize_value(row[group_by]) or "Missing"), "value": sanitize_value(row[value_col]) or 0}
        for _, row in result.head(15).iterrows()
    ]
    ctx.charts.append(
        {
            "id": f"agg_{group_by}_{value_col}",
            "title": f"{agg.title()} {target_col or 'rows'} by {group_by}",
            "type": "bar",
            "x_key": "label",
            "y_key": "value",
            "data": chart_data,
        }
    )

    return (
        f"Grouped {len(df)} row(s) by '{group_by}' ({agg} of {target_col or 'rows'}) into {len(result)} group(s).",
        {"groups": int(len(result)), "value_column": value_col},
    )


def _op_calculate_totals_and_averages(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    target = str(params.get("column") or "").strip()
    if target:
        if target not in df.columns:
            raise ValueError(f"Column '{target}' was not found in the dataset.")
        numeric_cols = [target]
    else:
        numeric_cols = df.select_dtypes(include="number").columns.tolist()

    if not numeric_cols:
        raise ValueError("No numeric columns available to calculate totals and averages.")

    totals: dict[str, Any] = {}
    averages: dict[str, Any] = {}
    rows: list[dict[str, Any]] = []
    for col in numeric_cols:
        s = pd.to_numeric(df[col], errors="coerce")
        total = round(float(s.sum()), 2)
        avg = round(float(s.mean()), 2) if not s.dropna().empty else 0.0
        totals[str(col)] = total
        averages[str(col)] = avg
        rows.append({"column": str(col), "total": total, "average": avg})

    ctx.summary["totals"] = totals
    ctx.summary["averages"] = averages
    ctx.summary_stats_df = pd.DataFrame(rows)

    if not ctx.charts:
        ctx.charts.append(
            {
                "id": "numeric_totals",
                "title": "Totals by Numeric Column",
                "type": "bar",
                "x_key": "label",
                "y_key": "value",
                "data": [{"label": k, "value": v} for k, v in totals.items()],
            }
        )

    return f"Calculated totals and averages for {len(numeric_cols)} numeric column(s).", {
        "totals": totals,
        "averages": averages,
    }


def _op_generate_summary_statistics(ctx: ExecutionContext, _params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = _require_df(ctx)
    stats_rows: list[dict[str, Any]] = []
    for col in df.select_dtypes(include="number").columns:
        s = pd.to_numeric(df[col], errors="coerce")
        stats_rows.append(
            {
                "column": str(col),
                "count": int(s.count()),
                "missing": int(s.isna().sum()),
                "mean": round(float(s.mean()), 2) if not s.dropna().empty else None,
                "min": round(float(s.min()), 2) if not s.dropna().empty else None,
                "max": round(float(s.max()), 2) if not s.dropna().empty else None,
                "sum": round(float(s.sum()), 2),
            }
        )

    ctx.summary_stats_df = pd.DataFrame(stats_rows)
    ctx.summary["summary_statistics"] = stats_rows
    ctx.summary["output_rows"] = int(len(df))
    ctx.summary["output_columns"] = int(len(df.columns))
    return f"Generated descriptive statistics for {len(stats_rows)} numeric column(s).", {
        "columns_analyzed": len(stats_rows)
    }


def _op_export_csv(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = ctx.cleaned_df if ctx.cleaned_df is not None else _require_df(ctx)
    filename = _safe_filename(params.get("filename"), "cleaned_data.csv", ".csv")
    dest = ctx.output_dir / filename
    write_csv_output(df, dest)
    ctx.artifacts["csv"] = {
        "type": "csv",
        "filename": filename,
        "path": str(dest),
        "size_bytes": dest.stat().st_size,
        "mime_type": "text/csv",
    }
    return f"Exported cleaned dataset to {filename} ({len(df)} rows).", {"filename": filename}


def _op_export_excel(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    df = ctx.cleaned_df if ctx.cleaned_df is not None else _require_df(ctx)
    filename = _safe_filename(params.get("filename"), "cleaned_data.xlsx", ".xlsx")
    dest = ctx.output_dir / filename
    extras: dict[str, pd.DataFrame] = {}
    if ctx.aggregated_df is not None and not ctx.aggregated_df.empty:
        extras["Aggregated Summary"] = ctx.aggregated_df
    if ctx.summary_stats_df is not None and not ctx.summary_stats_df.empty:
        extras["Statistics"] = ctx.summary_stats_df
    write_excel_output(df, dest, extra_sheets=extras or None)
    ctx.artifacts["xlsx"] = {
        "type": "xlsx",
        "filename": filename,
        "path": str(dest),
        "size_bytes": dest.stat().st_size,
        "mime_type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }
    return f"Exported Excel workbook to {filename} ({1 + len(extras)} sheet(s)).", {"filename": filename}


def _op_generate_report(ctx: ExecutionContext, params: dict[str, Any]) -> tuple[str, dict[str, Any]]:
    filename = _safe_filename(params.get("filename"), "workloom_report.pdf", ".pdf")
    dest = ctx.output_dir / filename
    write_pdf_report(
        dest,
        workflow_name=ctx.workflow_name,
        instruction=ctx.instruction,
        summary=ctx.summary,
        step_logs=ctx.step_logs,
        df=ctx.cleaned_df if ctx.cleaned_df is not None else ctx.df,
        aggregated_df=ctx.aggregated_df,
        extracted_text=ctx.extracted_text,
    )
    ctx.artifacts["pdf"] = {
        "type": "pdf",
        "filename": filename,
        "path": str(dest),
        "size_bytes": dest.stat().st_size,
        "mime_type": "application/pdf",
    }
    return f"Generated PDF report '{filename}'.", {"filename": filename}


OPERATION_HANDLERS = {
    "read_csv": _op_read_csv,
    "read_excel": _op_read_excel,
    "extract_pdf_text": _op_extract_pdf_text,
    "remove_duplicates": _op_remove_duplicates,
    "identify_missing_values": _op_identify_missing_values,
    "fill_missing_values": _op_fill_missing_values,
    "filter_rows": _op_filter_rows,
    "sort_data": _op_sort_data,
    "group_and_aggregate": _op_group_and_aggregate,
    "calculate_totals_and_averages": _op_calculate_totals_and_averages,
    "generate_summary_statistics": _op_generate_summary_statistics,
    "export_csv": _op_export_csv,
    "export_excel": _op_export_excel,
    "generate_report": _op_generate_report,
}
