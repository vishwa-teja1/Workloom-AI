import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  Trash2,
  Sparkles,
  Loader2,
  AlertCircle,
  Database,
  ArrowRight,
} from 'lucide-react';
import {
  deleteFile,
  fetchFiles,
  formatBytes,
  generateWorkflow,
  loadSampleSalesDataset,
  uploadFile,
} from '../services/api';
import type { PdfPreview, TablePreview, UploadedFileRecord } from '../types/api';
import { DataPreviewTable, PdfTextPreview } from '../components/DataPreviewTable';

const SAMPLE_DEFAULT_PROMPT =
  'Remove duplicate records, identify missing values, calculate total sales by city and generate a PDF report.';

const QUICK_PROMPTS = [
  'Remove duplicates, identify missing values, calculate total sales by city and generate a PDF report.',
  'Fill missing numeric values with the mean and export a cleaned Excel file.',
  'Extract invoice text information from my PDF file and generate a summary report.',
];

export function CreateWorkflowPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [instruction, setInstruction] = useState(searchParams.get('template') ?? '');
  const [preferAi, setPreferAi] = useState<'auto' | 'ollama' | 'deterministic'>('auto');
  const [files, setFiles] = useState<UploadedFileRecord[]>([]);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<UploadedFileRecord | null>(null);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadExistingFiles = useCallback(async () => {
    try {
      const list = await fetchFiles();
      setFiles(list);
    } catch {
      // Backend error surfaces on actions
    }
  }, []);

  useEffect(() => {
    void loadExistingFiles();
  }, [loadExistingFiles]);

  const handleUpload = async (fileObj: File) => {
    setError(null);
    setUploading(true);
    try {
      const record = await uploadFile(fileObj);
      setFiles((prev) => [record, ...prev]);
      setSelectedFileIds((prev) => [record.id, ...prev.filter((id) => id !== record.id)]);
      setPreviewFile(record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSampleLoad = async () => {
    setError(null);
    setUploading(true);
    try {
      const record = await loadSampleSalesDataset();
      setFiles((prev) => [record, ...prev]);
      setSelectedFileIds([record.id]);
      setPreviewFile(record);
      if (!instruction.trim()) {
        setInstruction(SAMPLE_DEFAULT_PROMPT);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sample dataset.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await deleteFile(fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      setSelectedFileIds((prev) => prev.filter((id) => id !== fileId));
      if (previewFile?.id === fileId) setPreviewFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete file.');
    }
  };

  const toggleSelectFile = (file: UploadedFileRecord) => {
    setPreviewFile(file);
    setSelectedFileIds((prev) =>
      prev.includes(file.id) ? prev.filter((id) => id !== file.id) : [file.id, ...prev]
    );
  };

  const handleGenerate = async () => {
    if (instruction.trim().length < 3) {
      setError('Please describe the task you want to automate.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      const workflow = await generateWorkflow({
        instruction: instruction.trim(),
        file_ids: selectedFileIds,
        prefer_ai: preferAi,
      });
      navigate(`/workflows/${workflow.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-[#F5F7F5]">
          Create <span className="font-editorial text-[#C6F63B]">workflow</span>
        </h1>
        <p className="mt-1 font-mono text-xs text-[#848E86]">
          01 upload file &nbsp;→&nbsp; 02 describe task &nbsp;→&nbsp; 03 review before running
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F5F7F5]">1. Upload your file</h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#7E8780]">
              csv · xlsx · xls · text pdf (max 10 MB)
            </p>
          </div>
          <button
            type="button"
            onClick={handleSampleLoad}
            disabled={uploading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#C6F63B]/40 bg-[#C6F63B]/10 px-3.5 py-1.5 text-xs font-semibold text-[#C6F63B] hover:bg-[#C6F63B]/20 disabled:opacity-60"
          >
            <Database className="h-3.5 w-3.5" />
            Try sample sales dataset
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void handleUpload(dropped);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
            dragging
              ? 'border-[#C6F63B] bg-[#C6F63B]/[0.06]'
              : 'border-white/20 bg-black/30 hover:border-[#C6F63B]/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.pdf"
            className="hidden"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (chosen) void handleUpload(chosen);
              e.target.value = '';
            }}
          />
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-[#C6F63B]" />
          ) : (
            <Upload className="h-6 w-6 text-[#959E97]" />
          )}
          <p className="mt-3 text-sm font-medium text-[#E6ECE7]">
            {uploading ? 'Validating and reading file…' : 'Drop a file here, or click to browse'}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#7E8780]">.csv · .xlsx · .xls · .pdf</p>
        </div>

        {files.length > 0 && (
          <div className="mt-5 space-y-2">
            <p className="font-mono text-[11px] text-[#8E9690]">
              select input file(s) ({selectedFileIds.length} selected)
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {files.map((file) => {
                const isSelected = selectedFileIds.includes(file.id);
                const isPdf = file.file_type === 'pdf';
                return (
                  <div
                    key={file.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      isSelected
                        ? 'border-[#C6F63B]/60 bg-[#C6F63B]/[0.08]'
                        : 'border-white/10 bg-black/30 hover:bg-white/[0.04]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSelectFile(file)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="h-4 w-4 accent-[#C6F63B]"
                      />
                      {isPdf ? (
                        <FileText className="h-4 w-4 shrink-0 text-rose-400" />
                      ) : (
                        <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#C6F63B]" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#F5F7F5]">
                          {file.original_name}
                        </p>
                        <p className="font-mono text-[10px] text-[#848E86]">
                          {file.file_type} · {formatBytes(file.size_bytes)}
                          {file.row_count !== null ? ` · ${file.row_count} rows` : ''}
                          {file.page_count !== null ? ` · ${file.page_count} pages` : ''}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteFile(file.id)}
                      className="cursor-pointer rounded-md p-1.5 text-[#7E8780] hover:bg-rose-500/15 hover:text-rose-300"
                      title="Delete file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {previewFile && (
          <div className="mt-5">
            {(previewFile.preview_json as TablePreview)?.kind === 'table' ? (
              <DataPreviewTable
                preview={previewFile.preview_json as TablePreview}
                title={`Preview: ${previewFile.original_name}`}
                compact
              />
            ) : (previewFile.preview_json as PdfPreview)?.kind === 'pdf' ? (
              <PdfTextPreview preview={previewFile.preview_json as PdfPreview} />
            ) : null}
          </div>
        )}
      </section>

      {/* Instruction */}
      <section className="glass-card rounded-2xl p-6">
        <h2 className="text-base font-semibold text-[#F5F7F5]">2. Describe your task</h2>
        <p className="mt-0.5 text-xs text-[#848E86]">
          Plain English in → structured workflow out. Nothing runs until you approve.
        </p>

        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          rows={4}
          placeholder="Describe what you want to automate..."
          className="mt-4 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-[#F5F7F5] placeholder:text-[#656E67] focus:border-[#C6F63B] focus:outline-none focus:ring-2 focus:ring-[#C6F63B]/20"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => setInstruction(prompt)}
              className="cursor-pointer rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-left text-[11px] text-[#B8C0B9] transition-colors hover:border-[#C6F63B]/45 hover:text-white"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-[#9BA49D]">
            <label htmlFor="ai-mode" className="font-mono text-[11px]">
              generator:
            </label>
            <select
              id="ai-mode"
              value={preferAi}
              onChange={(e) => setPreferAi(e.target.value as 'auto' | 'ollama' | 'deterministic')}
              className="rounded-lg border border-white/15 bg-[#0f1310] px-2.5 py-1.5 text-xs font-medium text-[#F5F7F5] focus:border-[#C6F63B] focus:outline-none"
            >
              <option value="auto">Auto (Ollama if enabled, else fallback)</option>
              <option value="deterministic">Deterministic parser (fast &amp; reliable)</option>
              <option value="ollama">Local Ollama (falls back if offline)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C6F63B] px-5 py-2.5 text-sm font-semibold text-[#050606] transition-transform hover:scale-[1.01] hover:bg-[#d2ff4d] disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate &amp; review workflow
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
