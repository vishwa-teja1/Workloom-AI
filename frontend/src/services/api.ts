import type {
  AiStatusResponse,
  DashboardStats,
  ExecutionHistoryItem,
  ExecutionRecord,
  HealthResponse,
  OperationSpec,
  UploadedFileRecord,
  ValidationResult,
  WorkflowDefinition,
  WorkflowRecord,
  WorkflowSummaryItem,
  WorkflowTemplate,
} from '../types/api';

// Empty string in local dev uses the Vite proxy (/api -> http://127.0.0.1:8000).
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    let detail = `HTTP ${response.status} ${response.statusText}`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body?.detail) detail = body.detail;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(detail);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export interface HealthCheckResult {
  data: HealthResponse;
  latencyMs: number;
  endpointUrl: string;
}

export async function fetchHealthStatus(signal?: AbortSignal): Promise<HealthCheckResult> {
  const endpointUrl = `${API_BASE_URL}/api/health`;
  const startedAt = performance.now();
  const data = await requestJson<HealthResponse>('/api/health', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
  return { data, latencyMs, endpointUrl };
}

export function fetchDashboardStats(): Promise<DashboardStats> {
  return requestJson<DashboardStats>('/api/system/dashboard');
}

export function fetchAiStatus(): Promise<AiStatusResponse> {
  return requestJson<AiStatusResponse>('/api/system/ai-status');
}

export function cleanupTempFiles(): Promise<{ removed_orphan_files: number }> {
  return requestJson('/api/system/cleanup-temp', { method: 'POST' });
}

export async function fetchOperations(): Promise<OperationSpec[]> {
  const res = await requestJson<{ operations: OperationSpec[] }>('/api/operations');
  return res.operations;
}

export async function fetchTemplates(): Promise<WorkflowTemplate[]> {
  const res = await requestJson<{ templates: WorkflowTemplate[] }>('/api/templates');
  return res.templates;
}

export async function uploadFile(file: File): Promise<UploadedFileRecord> {
  const form = new FormData();
  form.append('file', file);
  return requestJson<UploadedFileRecord>('/api/files/upload', {
    method: 'POST',
    body: form,
  });
}

export function loadSampleSalesDataset(): Promise<UploadedFileRecord> {
  return requestJson<UploadedFileRecord>('/api/files/sample/sales', { method: 'POST' });
}

export async function fetchFiles(): Promise<UploadedFileRecord[]> {
  const res = await requestJson<{ files: UploadedFileRecord[] }>('/api/files');
  return res.files;
}

export function deleteFile(fileId: string): Promise<void> {
  return requestJson<void>(`/api/files/${fileId}`, { method: 'DELETE' });
}

export function generateWorkflow(payload: {
  instruction: string;
  file_ids: string[];
  prefer_ai: 'auto' | 'ollama' | 'deterministic';
}): Promise<WorkflowRecord> {
  return requestJson<WorkflowRecord>('/api/workflows/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function validateWorkflow(payload: {
  definition: WorkflowDefinition;
  input_file_ids: string[];
}): Promise<ValidationResult> {
  return requestJson<ValidationResult>('/api/workflows/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchWorkflows(): Promise<WorkflowSummaryItem[]> {
  return requestJson<WorkflowSummaryItem[]>('/api/workflows');
}

export function fetchWorkflow(workflowId: string): Promise<WorkflowRecord> {
  return requestJson<WorkflowRecord>(`/api/workflows/${workflowId}`);
}

export function updateWorkflow(
  workflowId: string,
  payload: {
    name?: string;
    description?: string;
    definition: WorkflowDefinition;
    input_file_ids?: string[];
  }
): Promise<WorkflowRecord> {
  return requestJson<WorkflowRecord>(`/api/workflows/${workflowId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteWorkflow(workflowId: string): Promise<void> {
  return requestJson<void>(`/api/workflows/${workflowId}`, { method: 'DELETE' });
}

export function executeWorkflow(
  workflowId: string,
  approved: boolean,
  inputFileIds?: string[]
): Promise<ExecutionRecord> {
  return requestJson<ExecutionRecord>(`/api/workflows/${workflowId}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approved, input_file_ids: inputFileIds }),
  });
}

export function fetchExecutions(): Promise<ExecutionHistoryItem[]> {
  return requestJson<ExecutionHistoryItem[]>('/api/executions');
}

export function fetchExecution(executionId: string): Promise<ExecutionRecord> {
  return requestJson<ExecutionRecord>(`/api/executions/${executionId}`);
}

export function getDownloadUrl(downloadPath: string): string {
  return `${API_BASE_URL}${downloadPath}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
