# Workloom AI — Research Evaluation Framework

**Research Topic:**  
*Reliable Natural-Language-to-Workflow Generation with Schema-Constrained AI and Validated Execution*

> No experimental accuracy numbers are claimed yet. Run repeatable benchmark tests across your chosen dataset before reporting metrics.

## Evaluation Metrics to Track

| Metric | Definition |
| :--- | :--- |
| **Workflow Generation Success Rate** | % of prompts that return parseable JSON |
| **Schema Validation Success Rate** | % of generated workflows that pass `validate_workflow()` with zero errors |
| **Invalid Operation Rate** | % of generated steps referencing operations outside the 14-op allowlist |
| **Task Completion Rate** | % of approved workflows completing end-to-end without execution errors |
| **Fallback Trigger Rate** | % of Ollama calls falling back to the deterministic parser |
| **Execution Time (ms)** | Wall-clock duration recorded in `executions.duration_ms` |
| **Parameter Accuracy** | % of prompts matching expected `group_by`, `column`, and `aggregation` parameters |

## Suggested Baseline Comparison
1. **Unconstrained LLM output** (raw text/code) vs.
2. **Schema-constrained local Ollama (`AI_PROVIDER=ollama`)** + Pydantic validation vs.
3. **Deterministic rule-based generator (`AI_PROVIDER=deterministic`)**.

Every generated workflow stores `generator_mode`, `is_valid`, and `validation_issues_json` in SQLite, and every execution stores `status`, `duration_ms`, and `step_logs_json`, making it straightforward to export reproducible evaluation CSVs.
