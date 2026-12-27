import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Loader2,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import {
  executeWorkflow,
  fetchExecution,
  formatBytes,
  getDownloadUrl,
} from '../services/api';
import type { ExecutionRecord } from '../types/api';
import { DataPreviewTable, PdfTextPreview } from '../components/DataPreviewTable';

export function ExecutionResultsPage() {
  const { executionId } = useParams<{ executionId: string }>();
  const navigate = useNavigate();

  const [execution, setExecution] = useState<ExecutionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!executionId) return;
    let active = true;
    setLoading(true);
    fetchExecution(executionId)
      .then((data) => {
        if (active) setExecution(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load execution.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [executionId]);

  const handleRetry = async () => {
    if (!execution) return;
    setRetrying(true);
    try {
      const nextRun = await executeWorkflow(execution.workflow_id, true);
      navigate(`/executions/${nextRun.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#8E9690]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C6F63B]" />
        Loading execution results…
      </div>
    );
  }

  if (!execution) {
    return (
      <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-5 py-6 text-sm text-rose-200">
        {error ?? 'Execution record not found.'}
      </div>
    );
  }

  const isSuccess = execution.status === 'completed';
  const summary = execution.summary ?? {};
  const missingByCol = summary.missing_by_column as Record<string, number> | undefined;
  const artifacts = Object.values(execution.artifacts ?? {});

  const statCards = [
    { label: 'Input records', value: summary.input_rows },
    { label: 'Output records', value: summary.output_rows },
    { label: 'Duplicates removed', value: summary.duplicates_removed },
    { label: 'Missing values found', value: summary.missing_values_total },
    { label: 'Missing values filled', value: summary.missing_values_filled },
    { label: 'PDF pages', value: summary.pdf_pages },
  ].filter((item) => item.value !== undefined && item.value !== null);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to={`/workflows/${execution.workflow_id}`}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#848E86] hover:text-[#C6F63B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            back to workflow editor
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F5F7F5]">
              {execution.workflow_name}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                isSuccess
                  ? 'border-[#C6F63B]/40 bg-[#C6F63B]/10 text-[#C6F63B]'
                  : 'border-rose-400/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              {isSuccess ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
              {isSuccess ? 'completed' : 'failed'}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#8F9891]">{execution.instruction}</p>
          <p className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-[#7E8780]">
            <Clock className="h-3.5 w-3.5" />
            duration: <strong className="text-[#E6ECE7]">{execution.duration_ms} ms</strong> ·{' '}
            {new Date(execution.started_at).toLocaleString()}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRetry()}
          disabled={retrying}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#E6ECE7] hover:bg-white/[0.08] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
          Run again
        </button>
      </div>

      {execution.error_message && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{execution.error_message}</span>
        </div>
      )}

      {/* Downloads */}
      {artifacts.length > 0 && (
        <section className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F5F7F5]">Download your results</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {artifacts.map((art) => {
              const Icon = art.type === 'pdf' ? FileText : FileSpreadsheet;
              return (
                <a
                  key={art.type}
                  href={getDownloadUrl(art.download_url)}
                  download={art.filename}
                  className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-[#F5F7F5] transition-colors hover:border-[#C6F63B]/60 hover:bg-[#C6F63B]/10"
                >
                  <Icon className={`h-4 w-4 ${art.type === 'pdf' ? 'text-rose-400' : 'text-[#C6F63B]'}`} />
                  <span>
                    {art.type.toUpperCase()}{' '}
                    <span className="font-mono text-xs text-[#848E86]">
                      ({formatBytes(art.size_bytes)})
                    </span>
                  </span>
                  <Download className="h-3.5 w-3.5 text-[#9BA49D]" />
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Summary metrics */}
      {statCards.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="glass-card rounded-2xl p-5">
              <p className="font-mono text-[11px] text-[#848E86]">{card.label.toLowerCase()}</p>
              <p className="mt-1.5 text-3xl font-semibold text-[#F5F7F5]">{String(card.value)}</p>
            </div>
          ))}
        </section>
      )}

      {/* Charts (integer ticks enabled for count-based charts) */}
      {execution.charts.length > 0 && (
        <section className="grid gap-6 lg:grid-cols-2">
          {execution.charts.map((chart) => {
            const isCountChart = chart.id === 'missing_values';
            return (
              <div key={chart.id} className="glass-card rounded-2xl p-5">
                <h2 className="text-sm font-semibold text-[#F5F7F5]">{chart.title}</h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart.data} margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#9BA49D' }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                        angle={-18}
                        textAnchor="end"
                        height={50}
                      />
                      <YAxis
                        allowDecimals={!isCountChart}
                        tick={{ fontSize: 11, fill: '#9BA49D' }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                        contentStyle={{
                          backgroundColor: '#0f1310',
                          borderRadius: '0.75rem',
                          borderColor: 'rgba(198,246,59,0.35)',
                          color: '#F5F7F5',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="value" fill="#C6F63B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {missingByCol && Object.keys(missingByCol).length > 0 && (
        <section className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#F5F7F5]">Missing-value summary</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(missingByCol).map(([col, count]) => (
              <span
                key={col}
                className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 font-mono text-xs text-amber-200"
              >
                {col}: <strong>{count}</strong> missing
              </span>
            ))}
          </div>
        </section>
      )}

      {execution.preview.aggregated && (
        <DataPreviewTable preview={execution.preview.aggregated} title="Aggregated Results" />
      )}
      {execution.preview.data && (
        <DataPreviewTable preview={execution.preview.data} title="Processed Dataset Preview" />
      )}
      {execution.preview.pdf_text && <PdfTextPreview preview={execution.preview.pdf_text} />}

      {/* Step log */}
      <section className="glass-card rounded-2xl">
        <div className="border-b border-white/[0.08] px-5 py-4">
          <h2 className="text-sm font-semibold text-[#F5F7F5]">Execution log</h2>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {execution.step_logs.map((step, idx) => (
            <div key={step.step_id} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                {step.status === 'completed' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C6F63B]" />
                ) : step.status === 'failed' ? (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                ) : (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#6E7770]" />
                )}
                <div>
                  <p className="text-sm font-medium text-[#F5F7F5]">
                    {idx + 1}. {step.label}{' '}
                    <span className="font-mono text-[11px] font-normal text-[#7E8780]">
                      ({step.operation})
                    </span>
                  </p>
                  <p className="text-xs text-[#9BA49D]">{step.message}</p>
                  {step.error && <p className="mt-0.5 text-xs text-rose-300">{step.error}</p>}
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs text-[#848E86]">{step.duration_ms} ms</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
