"""Shared helpers for safely reading CSV/Excel/PDF files and writing reports."""

from __future__ import annotations

import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
from fpdf import FPDF
from fpdf.enums import XPos, YPos
from pypdf import PdfReader


def sanitize_value(value: Any) -> Any:
    """Convert Pandas/NumPy scalars, NaN, and timestamps into JSON-safe values."""
    if value is None:
        return None
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        return None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    if hasattr(value, "item"):
        try:
            return sanitize_value(value.item())
        except Exception:
            pass
    if isinstance(value, (datetime, pd.Timestamp)):
        return value.isoformat()
    if isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def dataframe_to_preview(df: pd.DataFrame, max_rows: int = 25) -> dict[str, Any]:
    """Return a JSON-safe preview dict for frontend tables."""
    head = df.head(max_rows)
    columns = [str(col) for col in df.columns]
    rows: list[dict[str, Any]] = []
    for record in head.to_dict(orient="records"):
        rows.append({str(k): sanitize_value(v) for k, v in record.items()})
    return {
        "kind": "table",
        "columns": columns,
        "rows": rows,
        "total_rows": int(len(df)),
        "shown_rows": len(rows),
    }


def read_csv_dataframe(path: Path) -> pd.DataFrame:
    """Read a CSV file safely with UTF-8 fallback to latin-1."""
    try:
        return pd.read_csv(path, encoding="utf-8-sig")
    except UnicodeDecodeError:
        return pd.read_csv(path, encoding="latin-1")


def read_excel_dataframe(path: Path, sheet_name: str | int = 0) -> pd.DataFrame:
    """Read an XLSX or XLS spreadsheet into a DataFrame."""
    suffix = path.suffix.lower()
    engine = "xlrd" if suffix == ".xls" else "openpyxl"
    return pd.read_excel(path, sheet_name=sheet_name, engine=engine)


def extract_pdf_content(path: Path) -> dict[str, Any]:
    """Extract plain text from a PDF file using pypdf (no OCR for scanned PDFs)."""
    reader = PdfReader(str(path))
    pages_text: list[dict[str, Any]] = []
    combined_parts: list[str] = []

    for index, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        pages_text.append(
            {
                "page": index,
                "char_count": len(text),
                "text": text,
            }
        )
        if text:
            combined_parts.append(f"--- Page {index} ---\n{text}")

    full_text = "\n\n".join(combined_parts)
    warning = None
    if not full_text.strip():
        warning = (
            "No selectable text was found in this PDF. "
            "Scanned image-based PDFs are not supported in this version."
        )

    return {
        "page_count": len(reader.pages),
        "char_count": len(full_text),
        "word_count": len(full_text.split()),
        "pages": pages_text,
        "text": full_text,
        "warning": warning,
    }


def write_csv_output(df: pd.DataFrame, destination: Path) -> Path:
    destination.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(destination, index=False, encoding="utf-8-sig")
    return destination


def write_excel_output(
    df: pd.DataFrame,
    destination: Path,
    extra_sheets: dict[str, pd.DataFrame] | None = None,
) -> Path:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with pd.ExcelWriter(destination, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="Cleaned Data", index=False)
        if extra_sheets:
            for sheet_title, sheet_df in extra_sheets.items():
                safe_title = sheet_title[:31]
                sheet_df.to_excel(writer, sheet_name=safe_title, index=False)
    return destination


def _latin1_safe(text: Any) -> str:
    """Ensure strings render cleanly with built-in PDF Helvetica font."""
    return str(text).encode("latin-1", errors="replace").decode("latin-1")


class _WorkloomPDF(FPDF):
    def header(self) -> None:
        self.set_font("Helvetica", "B", 11)
        self.set_text_color(15, 23, 42)
        self.cell(
            0,
            7,
            "Workloom AI - Workflow Execution Report",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.set_draw_color(226, 232, 240)
        self.line(10, self.get_y() + 1, 200, self.get_y() + 1)
        self.ln(5)

    def footer(self) -> None:
        self.set_y(-12)
        self.set_font("Helvetica", "", 8)
        self.set_text_color(100, 116, 139)
        self.cell(0, 8, f"Page {self.page_no()}", align="C")


def write_pdf_report(
    destination: Path,
    *,
    workflow_name: str,
    instruction: str,
    summary: dict[str, Any],
    step_logs: list[dict[str, Any]],
    df: pd.DataFrame | None = None,
    aggregated_df: pd.DataFrame | None = None,
    extracted_text: str | None = None,
) -> Path:
    """Generate a clean, structured PDF report from actual execution outputs."""
    destination.parent.mkdir(parents=True, exist_ok=True)
    pdf = _WorkloomPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Title
    pdf.set_font("Helvetica", "B", 18)
    pdf.set_text_color(15, 23, 42)
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(
        0,
        9,
        _latin1_safe(workflow_name),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.ln(1)

    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(71, 85, 105)
    pdf.cell(
        0,
        5,
        f"Generated UTC: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')}",
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.ln(3)

    # Instruction
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(15, 23, 42)
    pdf.cell(0, 7, "Original Instruction", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_text_color(51, 65, 85)
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(
        0,
        5.5,
        _latin1_safe(instruction),
        new_x=XPos.LMARGIN,
        new_y=YPos.NEXT,
    )
    pdf.ln(4)

    # Key metrics derived from real execution
    pdf.set_font("Helvetica", "B", 11)
    pdf.set_text_color(15, 23, 42)
    pdf.cell(0, 7, "Execution Summary", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_text_color(30, 41, 59)

    metric_lines = [
        ("Input Records", summary.get("input_rows")),
        ("Output Records", summary.get("output_rows")),
        ("Duplicates Removed", summary.get("duplicates_removed")),
        ("Missing Values Identified", summary.get("missing_values_total")),
        ("Missing Values Filled", summary.get("missing_values_filled")),
        ("PDF Pages Processed", summary.get("pdf_pages")),
    ]
    for label, value in metric_lines:
        if value is not None:
            pdf.cell(65, 6, _latin1_safe(f"{label}:"), border=0)
            pdf.set_font("Helvetica", "B", 10)
            pdf.cell(0, 6, _latin1_safe(value), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.set_font("Helvetica", "", 10)
    pdf.ln(3)

    # Missing value breakdown by column
    missing_by_col = summary.get("missing_by_column")
    if isinstance(missing_by_col, dict) and missing_by_col:
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, "Missing Values by Column", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font("Helvetica", "", 9)
        for col, count in missing_by_col.items():
            pdf.cell(80, 5.5, _latin1_safe(col), border=1)
            pdf.cell(
                35,
                5.5,
                _latin1_safe(count),
                border=1,
                new_x=XPos.LMARGIN,
                new_y=YPos.NEXT,
            )
        pdf.ln(4)

    # Step execution log
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 7, "Workflow Steps", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 9)
    for idx, step in enumerate(step_logs, start=1):
        line = (
            f"{idx}. [{step.get('status', 'unknown').upper()}] "
            f"{step.get('label', step.get('operation'))} "
            f"({step.get('duration_ms', 0)} ms) - {step.get('message', '')}"
        )
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(
            0,
            5.2,
            _latin1_safe(line),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
    pdf.ln(4)

    # Aggregated table if present
    def _render_df_table(title: str, frame: pd.DataFrame, max_rows: int = 12) -> None:
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, _latin1_safe(title), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        cols = [str(c) for c in frame.columns[:7]]
        if not cols:
            return
        usable_width = 190
        col_w = usable_width / len(cols)
        pdf.set_font("Helvetica", "B", 8)
        pdf.set_fill_color(241, 245, 249)
        for col in cols:
            pdf.cell(col_w, 6, _latin1_safe(col[:18]), border=1, fill=True)
        pdf.ln()
        pdf.set_font("Helvetica", "", 8)
        for _, row in frame.head(max_rows).iterrows():
            for col in cols:
                val = sanitize_value(row[col])
                text_val = "" if val is None else str(val)
                pdf.cell(col_w, 5.5, _latin1_safe(text_val[:20]), border=1)
            pdf.ln()
        pdf.ln(3)

    if aggregated_df is not None and not aggregated_df.empty:
        _render_df_table("Aggregated Results", aggregated_df, max_rows=15)

    if df is not None and not df.empty:
        _render_df_table("Data Preview (First 12 Rows)", df, max_rows=12)

    if extracted_text:
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(
            0,
            7,
            "Extracted PDF Text (Excerpt)",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.set_font("Helvetica", "", 8.5)
        pdf.set_x(pdf.l_margin)
        pdf.multi_cell(
            0,
            4.8,
            _latin1_safe(extracted_text[:3500]),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

    pdf.output(str(destination))
    return destination
