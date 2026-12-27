"""Ready-to-use workflow templates shown in the Dashboard and Templates pages."""

TEMPLATES = [
    {
        "id": "sales-clean-analyze",
        "title": "Sales Data Cleaning & City Report",
        "category": "Data Cleaning",
        "file_hint": "CSV or Excel (sales dataset)",
        "instruction": (
            "Remove duplicate records, identify missing values, calculate total sales by city, "
            "compute totals and averages, and generate a PDF report."
        ),
        "operations": [
            "read_csv",
            "remove_duplicates",
            "identify_missing_values",
            "group_and_aggregate",
            "calculate_totals_and_averages",
            "export_excel",
            "generate_report",
        ],
    },
    {
        "id": "missing-value-audit",
        "title": "Missing Value Audit & Fill",
        "category": "Data Quality",
        "file_hint": "CSV or Excel",
        "instruction": (
            "Identify missing values in my dataset, fill missing numeric values with the mean, "
            "remove duplicates, and export a cleaned Excel file."
        ),
        "operations": [
            "read_csv",
            "remove_duplicates",
            "identify_missing_values",
            "fill_missing_values",
            "export_excel",
        ],
    },
    {
        "id": "regional-summary",
        "title": "Regional Sales Summary",
        "category": "Analytics",
        "file_hint": "CSV or Excel",
        "instruction": (
            "Calculate average sales by region, sort by sales descending, "
            "generate summary statistics, and create a PDF report."
        ),
        "operations": [
            "read_csv",
            "group_and_aggregate",
            "sort_data",
            "generate_summary_statistics",
            "generate_report",
        ],
    },
    {
        "id": "pdf-text-extraction",
        "title": "PDF Invoice Text Extraction",
        "category": "Documents",
        "file_hint": "PDF (text-based)",
        "instruction": (
            "Extract text information from my uploaded PDF invoice file and generate a PDF summary report."
        ),
        "operations": [
            "extract_pdf_text",
            "generate_report",
        ],
    },
]
