import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { fetchExecutions } from '../services/api';
import type { ExecutionHistoryItem } from '../types/api';

export function HistoryPage() {
  const [items, setItems] = useState<ExecutionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchExecutions()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load history.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#8E9690]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C6F63B]" />
        Loading execution history…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-[#F5F7F5]">
          Execution <span className="font-editorial text-[#C6F63B]">history</span>
        </h1>
        <p className="mt-1 text-sm text-[#8F9891]">
          Audit past runs, inspect metrics, or download generated reports.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="glass-card rounded-2xl px-6 py-14 text-center text-sm text-[#8F9891]">
          No executions recorded yet.
        </div>
      ) : (
        <div className="glass-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-white/[0.03] font-mono text-[11px] text-[#9BA49D]">
                <tr>
                  <th className="px-4 py-3 font-medium">status</th>
                  <th className="px-4 py-3 font-medium">workflow</th>
                  <th className="px-4 py-3 font-medium">rows</th>
                  <th className="px-4 py-3 font-medium">duration</th>
                  <th className="px-4 py-3 font-medium">downloads</th>
                  <th className="px-4 py-3 font-medium">run time</th>
                  <th className="px-4 py-3 font-medium">action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {items.map((ex) => (
                  <tr key={ex.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                          ex.status === 'completed'
                            ? 'border-[#C6F63B]/35 bg-[#C6F63B]/10 text-[#C6F63B]'
                            : 'border-rose-400/35 bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {ex.status === 'completed' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {ex.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#F5F7F5]">{ex.workflow_name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#AEB8B0]">
                      {ex.input_rows !== null && ex.output_rows !== null
                        ? `${ex.input_rows} → ${ex.output_rows}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#AEB8B0]">{ex.duration_ms} ms</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {ex.available_downloads.map((kind) => (
                          <span key={kind} className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#C5CEC7]">
                            {kind}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#848E86]">
                      {new Date(ex.started_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/executions/${ex.id}`}
                        className="font-mono text-xs text-[#C6F63B] hover:underline"
                      >
                        view
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
