"""End-to-end backend tests covering files, validation, AI fallback, and execution."""

from io import BytesIO
import pandas as pd
from fastapi.testclient import TestClient
from fpdf import FPDF

from app.main import app


def _make_sample_xlsx_bytes() -> bytes:
    df = pd.DataFrame(
        [
            {"city": "Hyderabad", "sales": 1000, "qty": 2},
            {"city": "Hyderabad", "sales": 1000, "qty": 2},
            {"city": "Mumbai", "sales": None, "qty": 4},
            {"city": "Bengaluru", "sales": 2500, "qty": 5},
        ]
    )
    buf = BytesIO()
    df.to_excel(buf, index=False, engine="openpyxl")
    return buf.getvalue()


def _make_sample_pdf_bytes() -> bytes:
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", size=12)
    pdf.cell(0, 10, "Invoice INV-2026-001 Total Amount 4500 USD")
    return bytes(pdf.output())


def test_operations_and_templates_endpoints() -> None:
    with TestClient(app) as client:
        ops = client.get("/api/operations")
        assert ops.status_code == 200
        op_ids = {op["id"] for op in ops.json()["operations"]}
        assert len(op_ids) == 14
        assert "remove_duplicates" in op_ids
        assert "generate_report" in op_ids

        tpl = client.get("/api/templates")
        assert tpl.status_code == 200
        assert len(tpl.json()["templates"]) >= 3


def test_file_upload_security_validation() -> None:
    with TestClient(app) as client:
        # Reject disguised executable extension
        bad_ext = client.post(
            "/api/files/upload",
            files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
        )
        assert bad_ext.status_code == 400

        # Reject fake PDF header
        fake_pdf = client.post(
            "/api/files/upload",
            files={"file": ("invoice.pdf", b"not a real pdf", "application/pdf")},
        )
        assert fake_pdf.status_code == 400

        # Reject fake binary CSV
        fake_csv = client.post(
            "/api/files/upload",
            files={"file": ("data.csv", b"col1,col2\n\x00\x01\x02", "text/csv")},
        )
        assert fake_csv.status_code == 400


def test_validator_blocks_unsafe_operations_and_cycles() -> None:
    with TestClient(app) as client:
        bad_op = client.post(
            "/api/workflows/validate",
            json={
                "definition": {
                    "name": "Evil",
                    "steps": [{"id": "s1", "operation": "run_python_code", "parameters": {}}],
                }
            },
        )
        assert bad_op.status_code == 200
        assert bad_op.json()["is_valid"] is False
        assert any(i["code"] == "UNSUPPORTED_OPERATION" for i in bad_op.json()["issues"])

        cycle = client.post(
            "/api/workflows/validate",
            json={
                "definition": {
                    "name": "Cycle",
                    "steps": [
                        {"id": "s1", "operation": "read_csv", "parameters": {}, "depends_on": ["s2"]},
                        {"id": "s2", "operation": "remove_duplicates", "parameters": {}, "depends_on": ["s1"]},
                    ],
                }
            },
        )
        assert cycle.status_code == 200
        assert cycle.json()["is_valid"] is False
        assert any(i["code"] == "CYCLIC_DEPENDENCY" for i in cycle.json()["issues"])

        injection = client.post(
            "/api/workflows/validate",
            json={
                "definition": {
                    "name": "Injection",
                    "steps": [
                        {"id": "s1", "operation": "read_csv", "parameters": {}},
                        {
                            "id": "s2",
                            "operation": "fill_missing_values",
                            "parameters": {"strategy": "constant", "value": "__import__('os').system('dir')"},
                            "depends_on": ["s1"],
                        },
                    ],
                }
            },
        )
        assert injection.status_code == 200
        assert injection.json()["is_valid"] is False
        assert any(i["code"] == "UNSAFE_PARAMETER" for i in injection.json()["issues"])


def test_end_to_end_sales_csv_workflow_with_approval_gate() -> None:
    with TestClient(app) as client:
        # 1. Load real bundled sample sales CSV
        file_resp = client.post("/api/files/sample/sales")
        assert file_resp.status_code == 201
        file_data = file_resp.json()
        assert file_data["row_count"] == 24
        assert "city" in file_data["columns_json"]

        # 2. Generate workflow from natural language
        gen_resp = client.post(
            "/api/workflows/generate",
            json={
                "instruction": (
                    "Remove duplicate records, identify missing values, calculate total sales by city, "
                    "and generate a PDF report."
                ),
                "file_ids": [file_data["id"]],
                "prefer_ai": "deterministic",
            },
        )
        assert gen_resp.status_code == 201
        wf = gen_resp.json()
        assert wf["is_valid"] is True

        # 3. Verify approval gate blocks unapproved execution
        unapproved = client.post(
            f"/api/workflows/{wf['id']}/execute",
            json={"approved": False},
        )
        assert unapproved.status_code == 400

        # 4. Execute WITH explicit approval
        exec_resp = client.post(
            f"/api/workflows/{wf['id']}/execute",
            json={"approved": True},
        )
        assert exec_resp.status_code == 201
        execution = exec_resp.json()
        assert execution["status"] == "completed"
        assert execution["summary"]["input_rows"] == 24
        assert execution["summary"]["duplicates_removed"] == 2
        assert execution["summary"]["output_rows"] == 22
        assert execution["summary"]["missing_values_total"] == 3
        assert len(execution["charts"]) >= 1

        # 5. Download all 3 real generated outputs
        for kind in ("csv", "xlsx", "pdf"):
            dl = client.get(f"/api/executions/{execution['id']}/download/{kind}")
            assert dl.status_code == 200
            assert len(dl.content) > 100


def test_end_to_end_excel_and_pdf_processing() -> None:
    with TestClient(app) as client:
        # Excel upload + clean + fill + sort + filter + stats + export
        xlsx_resp = client.post(
            "/api/files/upload",
            files={
                "file": (
                    "mini_sales.xlsx",
                    _make_sample_xlsx_bytes(),
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            },
        )
        assert xlsx_resp.status_code == 201
        xlsx_id = xlsx_resp.json()["id"]

        wf_resp = client.post(
            "/api/workflows/generate",
            json={
                "instruction": "Read my Excel file, remove duplicates, fill missing with mean, sort by sales descending, generate summary statistics and export Excel.",
                "file_ids": [xlsx_id],
                "prefer_ai": "deterministic",
            },
        )
        assert wf_resp.status_code == 201
        wf_id = wf_resp.json()["id"]
        exec_resp = client.post(f"/api/workflows/{wf_id}/execute", json={"approved": True})
        assert exec_resp.status_code == 201
        assert exec_resp.json()["status"] == "completed", exec_resp.json().get("error_message")
        assert exec_resp.json()["summary"]["duplicates_removed"] == 1
        assert exec_resp.json()["summary"]["missing_values_filled"] >= 1

        # PDF upload + text extraction + report
        pdf_resp = client.post(
            "/api/files/upload",
            files={"file": ("sample_invoice.pdf", _make_sample_pdf_bytes(), "application/pdf")},
        )
        assert pdf_resp.status_code == 201
        pdf_id = pdf_resp.json()["id"]

        pdf_wf_resp = client.post(
            "/api/workflows/generate",
            json={
                "instruction": "Extract invoice text from my PDF file and generate a report.",
                "file_ids": [pdf_id],
                "prefer_ai": "deterministic",
            },
        )
        assert pdf_wf_resp.status_code == 201
        pdf_exec = client.post(
            f"/api/workflows/{pdf_wf_resp.json()['id']}/execute",
            json={"approved": True},
        )
        assert pdf_exec.status_code == 201
        pdf_data = pdf_exec.json()
        assert pdf_data["status"] == "completed"
        assert "INV-2026-001" in pdf_data["preview"]["pdf_text"]["text"]
