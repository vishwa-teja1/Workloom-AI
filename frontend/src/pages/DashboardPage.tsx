import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Upload,
  CheckCircle2,
  XCircle,
  GitBranch,
  Activity,
  FileSpreadsheet,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { fetchDashboardStats, fetchTemplates } from '../services/api';
import type { DashboardStats, WorkflowTemplate } from '../types/api';

export function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchDashboardStats(), fetchTemplates()])
      .then(([s, t]) => {
        if (!active) return;
        setStats(s);
        setTemplates(t.slice(0, 4));
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#8E9690]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C6F63B]" />
        Loading workspace…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-[#F5F7F5]">
            Dash<span className="font-editorial text-[#C6F63B]">board</span>
          </h1>
          <p className="mt-1 text-sm text-[#8F9891]">
            Describe a task, upload your file, review the workflow, and download real results.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/create"
            className="inline-flex items-center gap-2 rounded-full bg-[#C6F63B] px-4 py-2 text-xs font-semibold text-[#050606] hover:bg-[#d2ff4d]"
          >
            <PlusCircle className="h-4 w-4" />
            New Workflow
          </Link>
          <Link
            to="/create"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#E6ECE7] hover:bg-white/[0.08]"
          >
            <Upload className="h-4 w-4" />
            Upload File
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error} — make sure the FastAPI backend is running on port 8000.
        </div>
      )}

      {/* Real SQLite stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Saved Workflows', value: stats?.total_workflows ?? 0, icon: GitBranch, accent: 'text-[#F5F7F5]' },
          { label: 'Total Executions', value: stats?.total_executions ?? 0, icon: Activity, accent: 'text-[#F5F7F5]' },
          { label: 'Succeeded Runs', value: stats?.successful_executions ?? 0, icon: CheckCircle2, accent: 'text-[#C6F63B]' },
          { label: 'Uploaded Files', value: stats?.total_files ?? 0, icon: FileSpreadsheet, accent: 'text-[#F5F7F5]' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between font-mono text-[11px] text-[#848E86]">
                <span>{item.label.toLowerCase()}</span>
                <Icon className="h-4 w-4 text-[#C6F63B]/80" />
              </div>
              <p className={`mt-2 text-3xl font-semibold ${item.accent}`}>{item.value}</p>
            </div>
          );
        })}
      </div>

      {/* Quick-start templates */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F5F7F5]">Quick-start templates</h2>
          <Link to="/templates" className="font-mono text-xs text-[#C6F63B] hover:underline">
            view all →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => navigate(`/create?template=${encodeURIComponent(tpl.instruction)}`)}
              className="glass-card group cursor-pointer rounded-xl p-4 text-left transition-all hover:border-[#C6F63B]/45"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#AEB8B0]">
                  {tpl.category.toLowerCase()}
                </span>
                <ArrowRight className="h-4 w-4 text-[#6E7770] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C6F63B]" />
              </div>
              <h3 className="mt-2.5 text-sm font-semibold text-[#F5F7F5]">{tpl.title}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-[#8F9891]">{tpl.instruction}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Recent lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-card rounded-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#F5F7F5]">Recent workflows</h2>
            <Link to="/workflows" className="font-mono text-[11px] text-[#C6F63B] hover:underline">
              see all
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {stats?.recent_workflows.length ? (
              stats.recent_workflows.map((wf) => (
                <Link
                  key={wf.id}
                  to={`/workflows/${wf.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F5F7F5]">{wf.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#7E8780]">
                      {wf.step_count} steps · {wf.generator_mode}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                      wf.last_execution_status === 'completed'
                        ? 'border border-[#C6F63B]/35 bg-[#C6F63B]/10 text-[#C6F63B]'
                        : wf.last_execution_status === 'failed'
                          ? 'border border-rose-400/30 bg-rose-500/10 text-rose-300'
                          : 'border border-white/10 bg-white/[0.04] text-[#A9B2AB]'
                    }`}
                  >
                    {wf.last_execution_status ?? (wf.is_valid ? 'ready' : 'needs fix')}
                  </span>
                </Link>
              ))
            ) : (
              <div className="px-5 py-8 text-center text-sm text-[#848E86]">
                No workflows yet.{' '}
                <Link to="/create" className="font-medium text-[#C6F63B] hover:underline">
                  Create your first
                </Link>
                .
              </div>
            )}
          </div>
        </section>

        <section className="glass-card rounded-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#F5F7F5]">Recent executions</h2>
            <Link to="/history" className="font-mono text-[11px] text-[#C6F63B] hover:underline">
              see all
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {stats?.recent_executions.length ? (
              stats.recent_executions.map((ex) => (
                <Link
                  key={ex.id}
                  to={`/executions/${ex.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.03]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {ex.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C6F63B]" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F5F7F5]">
                        {ex.workflow_name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#7E8780]">
                        {ex.duration_ms} ms · {new Date(ex.started_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[#C6F63B]">view</span>
                </Link>
              ))
            ) : (
              <div className="px-5 py-8 text-center text-sm text-[#848E86]">
                No executions yet. Approve and run a workflow to see live results here.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
