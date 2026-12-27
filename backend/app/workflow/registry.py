"""Single source of truth for all allowlisted Workloom AI operations."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class OperationSpec:
    id: str
    label: str
    category: str  # input | clean | analyze | export
    description: str
    input_type: str  # none | dataframe | text | any
    output_type: str  # dataframe | text | report | file
    required_params: list[str] = field(default_factory=list)
    parameters: list[dict[str, Any]] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "label": self.label,
            "category": self.category,
            "description": self.description,
            "input_type": self.input_type,
            "output_type": self.output_type,
            "required_params": self.required_params,
            "parameters": self.parameters,
        }


OPERATIONS: list[OperationSpec] = [
    OperationSpec(
        id="read_csv",
        label="Read CSV",
        category="input",
        description="Load rows and columns from an uploaded CSV dataset.",
        input_type="none",
        output_type="dataframe",
        parameters=[
            {"name": "file_index", "type": "number", "label": "File index", "default": 0},
        ],
    ),
    OperationSpec(
        id="read_excel",
        label="Read Excel",
        category="input",
        description="Load tabular data from an uploaded XLSX or XLS workbook.",
        input_type="none",
        output_type="dataframe",
        parameters=[
            {"name": "sheet_name", "type": "string", "label": "Sheet name (optional)", "default": ""},
            {"name": "file_index", "type": "number", "label": "File index", "default": 0},
        ],
    ),
    OperationSpec(
        id="extract_pdf_text",
        label="Extract PDF Text",
        category="input",
        description="Extract selectable text from an uploaded PDF file (no OCR for scanned PDFs).",
        input_type="none",
        output_type="text",
        parameters=[
            {"name": "file_index", "type": "number", "label": "File index", "default": 0},
        ],
    ),
    OperationSpec(
        id="remove_duplicates",
        label="Remove Duplicates",
        category="clean",
        description="Drop exact duplicate rows (or duplicates on selected columns).",
        input_type="dataframe",
        output_type="dataframe",
        parameters=[
            {"name": "subset", "type": "column_optional", "label": "Specific column (blank = all columns)", "default": ""},
        ],
    ),
    OperationSpec(
        id="identify_missing_values",
        label="Identify Missing Values",
        category="clean",
        description="Scan every column and record counts of missing or blank cells.",
        input_type="dataframe",
        output_type="dataframe",
        parameters=[],
    ),
    OperationSpec(
        id="fill_missing_values",
        label="Fill Missing Values",
        category="clean",
        description="Replace missing cells using an explicit, user-approved strategy.",
        input_type="dataframe",
        output_type="dataframe",
        required_params=["strategy"],
        parameters=[
            {
                "name": "strategy",
                "type": "select",
                "label": "Fill strategy",
                "default": "zero",
                "options": ["zero", "mean", "median", "mode", "forward_fill", "constant"],
            },
            {"name": "column", "type": "column_optional", "label": "Column (blank = eligible columns)", "default": ""},
            {"name": "value", "type": "string", "label": "Constant value (if strategy=constant)", "default": "Unknown"},
        ],
    ),
    OperationSpec(
        id="filter_rows",
        label="Filter Rows",
        category="clean",
        description="Keep only rows that match a safe, structured column condition.",
        input_type="dataframe",
        output_type="dataframe",
        required_params=["column", "operator"],
        parameters=[
            {"name": "column", "type": "column", "label": "Column", "default": ""},
            {
                "name": "operator",
                "type": "select",
                "label": "Condition",
                "default": "equals",
                "options": [
                    "equals",
                    "not_equals",
                    "greater_than",
                    "less_than",
                    "greater_equal",
                    "less_equal",
                    "contains",
                    "not_null",
                    "is_null",
                ],
            },
            {"name": "value", "type": "string", "label": "Comparison value", "default": ""},
        ],
    ),
    OperationSpec(
        id="sort_data",
        label="Sort Data",
        category="clean",
        description="Sort rows in ascending or descending order by a column.",
        input_type="dataframe",
        output_type="dataframe",
        required_params=["column"],
        parameters=[
            {"name": "column", "type": "column", "label": "Sort column", "default": ""},
            {
                "name": "ascending",
                "type": "boolean",
                "label": "Ascending order",
                "default": True,
            },
        ],
    ),
    OperationSpec(
        id="group_and_aggregate",
        label="Group & Aggregate",
        category="analyze",
        description="Group rows by a category column and compute sum, mean, count, min, or max.",
        input_type="dataframe",
        output_type="dataframe",
        required_params=["group_by", "aggregation"],
        parameters=[
            {"name": "group_by", "type": "column", "label": "Group by column", "default": ""},
            {"name": "column", "type": "column_optional", "label": "Numeric column to aggregate", "default": ""},
            {
                "name": "aggregation",
                "type": "select",
                "label": "Aggregation",
                "default": "sum",
                "options": ["sum", "mean", "count", "min", "max"],
            },
        ],
    ),
    OperationSpec(
        id="calculate_totals_and_averages",
        label="Calculate Totals & Averages",
        category="analyze",
        description="Compute column totals and averages across numeric fields.",
        input_type="dataframe",
        output_type="dataframe",
        parameters=[
            {"name": "column", "type": "column_optional", "label": "Target column (blank = all numeric)", "default": ""},
        ],
    ),
    OperationSpec(
        id="generate_summary_statistics",
        label="Summary Statistics",
        category="analyze",
        description="Generate count, mean, std, min, max, and missing-value statistics.",
        input_type="dataframe",
        output_type="dataframe",
        parameters=[],
    ),
    OperationSpec(
        id="export_csv",
        label="Export CSV",
        category="export",
        description="Save the processed dataset as a downloadable CSV file.",
        input_type="dataframe",
        output_type="file",
        parameters=[
            {"name": "filename", "type": "string", "label": "Output filename", "default": "cleaned_data.csv"},
        ],
    ),
    OperationSpec(
        id="export_excel",
        label="Export Excel",
        category="export",
        description="Save cleaned data (and summary sheet if available) as an XLSX workbook.",
        input_type="dataframe",
        output_type="file",
        parameters=[
            {"name": "filename", "type": "string", "label": "Output filename", "default": "cleaned_data.xlsx"},
        ],
    ),
    OperationSpec(
        id="generate_report",
        label="Generate PDF Report",
        category="export",
        description="Create a formatted PDF report with summary metrics, steps, and preview tables.",
        input_type="any",
        output_type="report",
        parameters=[
            {"name": "filename", "type": "string", "label": "Report filename", "default": "workloom_report.pdf"},
        ],
    ),
]

OPERATION_MAP: dict[str, OperationSpec] = {op.id: op for op in OPERATIONS}


def list_operations() -> list[dict[str, Any]]:
    return [op.to_dict() for op in OPERATIONS]
