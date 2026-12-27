/** Shared TypeScript interfaces mirroring FastAPI Pydantic schemas. */

export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
  environment: string;
  stage: string;
  ai_mode: string;
  python_version: string;
  timestamp: string;
  message: string;
}

export type ConnectionState = 'checking' | 'connected' | 'disconnected';

export interface TablePreview {
  kind: 'table';
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  total_rows: number;
  shown_rows: number;
}

export interface PdfPreview {
  kind: 'pdf';
  page_count?: number;
  word_count?: number;
  char_count?: number;
  text_excerpt?: string;
  text?: string;
  warning?: string | null;
}

export interface UploadedFileRecord {
  id: string;
  original_name: string;
  file_type: string;
  size_bytes: number;
  row_count: number | null;
  column_count: number | null;
  page_count: number | null;
  columns_json: string[];
  preview_json: TablePreview | PdfPreview | Record<string, unknown>;
  created_at: string;
}

export interface OperationParamSpec {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'column' | 'column_optional';
  label: string;
  default?: string | number | boolean;
  options?: string[];
}

export interface OperationSpec {
  id: string;
  label: string;
  category: 'input' | 'clean' | 'analyze' | 'export';
  description: string;
  input_type: string;
  output_type: string;
  required_params: string[];
  parameters: OperationParamSpec[];
}

export interface WorkflowStep {
  id: string;
  operation: string;
  parameters: Record<string, unknown>;
  depends_on: string[];
  label?: string | null;
}

export interface WorkflowDefinition {
  name: string;
  description: string;
  steps: WorkflowStep[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  step_id?: string | null;
  code: string;
  message: string;
}

export interface ValidationResult {
  is_valid: boolean;
  issues: ValidationIssue[];
  execution_order: string[];
}

export interface WorkflowRecord {
  id: string;
  name: string;
  description: string;
  instruction: string;
  generator_mode: string;
  explanation: string;
  definition_json: WorkflowDefinition;
  input_file_ids_json: string[];
  is_valid: boolean;
  validation_issues_json: ValidationIssue[];
  created_at: string;
  updated_at: string;
}

export interface WorkflowSummaryItem {
  id: string;
  name: string;
  description: string;
  instruction: string;
  generator_mode: string;
  step_count: number;
  is_valid: boolean;
  last_execution_status: string | null;
  last_execution_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StepLog {
  step_id: string;
  operation: string;
  label: string;
  status: 'completed' | 'failed' | 'skipped';
  duration_ms: number;
  input_rows: number | null;
  output_rows: number | null;
  message: string;
  error: string | null;
  details: Record<string, unknown>;
}

export interface ArtifactInfo {
  type: 'csv' | 'xlsx' | 'pdf';
  filename: string;
  size_bytes: number;
  mime_type: string;
  download_url: string;
}

export interface ChartSeries {
  id: string;
  title: string;
  type: 'bar';
  x_key: string;
  y_key: string;
  data: { label: string; value: number }[];
}

export interface ExecutionRecord {
  id: string;
  workflow_id: string;
  workflow_name: string;
  instruction: string;
  status: 'completed' | 'failed' | string;
  approved_at: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number;
  error_message: string | null;
  step_logs: StepLog[];
  summary: Record<string, unknown>;
  artifacts: Record<string, ArtifactInfo>;
  preview: {
    aggregated?: TablePreview;
    data?: TablePreview;
    pdf_text?: PdfPreview;
  };
  charts: ChartSeries[];
}

export interface ExecutionHistoryItem {
  id: string;
  workflow_id: string;
  workflow_name: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number;
  input_rows: number | null;
  output_rows: number | null;
  error_message: string | null;
  available_downloads: string[];
}

export interface DashboardStats {
  total_workflows: number;
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  total_files: number;
  recent_workflows: WorkflowSummaryItem[];
  recent_executions: ExecutionHistoryItem[];
}

export interface WorkflowTemplate {
  id: string;
  title: string;
  category: string;
  file_hint: string;
  instruction: string;
  operations: string[];
}

export interface AiStatusResponse {
  configured_provider: string;
  max_upload_size_mb: number;
  max_execution_seconds: number;
  ollama: {
    available: boolean;
    base_url: string;
    configured_model: string;
    installed_models?: string[];
    reason?: string;
  };
}
