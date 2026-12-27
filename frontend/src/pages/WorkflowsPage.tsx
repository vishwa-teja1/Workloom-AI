import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, PlusCircle, Trash2, ArrowRight } from 'lucide-react';
import { deleteWorkflow, fetchWorkflows } from '../services/api';
import type { WorkflowSummaryItem } from '../types/api';

export function WorkflowsPage() {
  const [items, setItems] = useState<WorkflowSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkflows()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load workflows.'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await deleteWorkflow(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete workflow.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#8E9690]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C6F63B]" />
        Loading workflows…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-[#F5F7F5]">
            My <span className="font-editorial text-[#C6F63B]">workflows</span>
          </h1>
          <p className="mt-1 text-sm text-[#8F9891]">
            Review, edit, or rerun your saved workflow definitions.
          </p>
        </div>
        <Link
          to="/create"
          className="inline-flex items-center gap-2 rounded-full bg-[#C6F63B] px-4 py-2 text-xs font-semibold text-[#050606] hover:bg-[#d2ff4d]"
        >
          <PlusCircle className="h-4 w-4" />
          New Workflow
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="glass-card rounded-2xl px-6 py-14 text-center">
          <p className="text-sm text-[#9BA49D]">You have not created any workflows yet.</p>
          <Link
            to="/create"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#C6F63B] px-4 py-2 text-xs font-semibold text-[#050606]"
          >
            Create your first workflow
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((wf) => (
            <div key={wf.id} className="glass-card flex flex-col rounded-2xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-[#F5F7F5]">{wf.name}</h2>
                  <p className="mt-1 line-clamp-2 text-xs text-[#8F9891]">{wf.instruction}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(wf.id)}
                  className="cursor-pointer rounded-md p-1.5 text-[#7E8780] hover:bg-rose-500/15 hover:text-rose-300"
                  title="Delete workflow"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                <span className="font-mono text-[11px] text-[#7E8780]">
                  {wf.step_count} steps · {wf.generator_mode}
                </span>
                <div className="flex items-center gap-3">
                  {wf.last_execution_id && (
                    <Link
                      to={`/executions/${wf.last_execution_id}`}
                      className="text-xs font-medium text-[#A9B2AB] hover:text-white"
                    >
                      Last result
                    </Link>
                  )}
                  <Link
                    to={`/workflows/${wf.id}`}
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#C6F63B] hover:underline"
                  >
                    open <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
