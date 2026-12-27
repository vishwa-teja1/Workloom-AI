import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Trash2, RefreshCw, ShieldCheck } from 'lucide-react';
import { cleanupTempFiles, fetchAiStatus } from '../services/api';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { HealthStatusCard } from '../components/HealthStatusCard';
import type { AiStatusResponse } from '../types/api';

export function SettingsPage() {
  const health = useHealthCheck();
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [cleanupMsg, setCleanupMsg] = useState<string | null>(null);
  const [checkingAi, setCheckingAi] = useState(false);

  const loadAi = async () => {
    setCheckingAi(true);
    try {
      const data = await fetchAiStatus();
      setAiStatus(data);
    } catch {
      setAiStatus(null);
    } finally {
      setCheckingAi(false);
    }
  };

  useEffect(() => {
    void loadAi();
  }, []);

  const handleCleanup = async () => {
    try {
      const res = await cleanupTempFiles();
      setCleanupMsg(`Removed ${res.removed_orphan_files} orphaned temporary file(s).`);
    } catch (err) {
      setCleanupMsg(err instanceof Error ? err.message : 'Cleanup failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-[#F5F7F5]">
          Settings &amp; <span className="font-editorial text-[#C6F63B]">system</span>
        </h1>
        <p className="mt-1 text-sm text-[#8F9891]">
          Inspect live backend connectivity, local Ollama availability, and security limits.
        </p>
      </div>

      <HealthStatusCard
        state={health.state}
        data={health.data}
        latencyMs={health.latencyMs}
        endpointUrl={health.endpointUrl}
        error={health.error}
        lastCheckedAt={health.lastCheckedAt}
        onRecheck={health.recheck}
      />

      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F5F7F5]">Local AI (Ollama) Status</h2>
            <p className="mt-0.5 text-xs text-[#848E86]">
              Optional local model. When offline, Workloom seamlessly uses its deterministic parser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAi()}
            disabled={checkingAi}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#E6ECE7] hover:bg-white/[0.08]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingAi ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {aiStatus && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/40 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7F5]">
                {aiStatus.ollama.available ? (
                  <CheckCircle2 className="h-4 w-4 text-[#C6F63B]" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-300" />
                )}
                {aiStatus.ollama.available ? 'Ollama Connected' : 'Ollama Offline (Fallback Active)'}
              </div>
              <p className="mt-1.5 font-mono text-xs text-[#AEB8B0]">
                model: {aiStatus.ollama.configured_model}
              </p>
              <p className="mt-1 text-xs text-[#848E86]">
                {aiStatus.ollama.reason ??
                  `Installed models: ${(aiStatus.ollama.installed_models ?? []).join(', ') || 'none'}`}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/40 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7F5]">
                <ShieldCheck className="h-4 w-4 text-[#C6F63B]" />
                Security Limits
              </div>
              <ul className="mt-2 space-y-1 font-mono text-[11px] text-[#AEB8B0]">
                <li>max upload: <strong className="text-[#F5F7F5]">{aiStatus.max_upload_size_mb} MB</strong></li>
                <li>max runtime: <strong className="text-[#F5F7F5]">{aiStatus.max_execution_seconds}s</strong></li>
                <li>raw code exec: <strong className="text-[#C6F63B]">blocked</strong></li>
                <li>approval gate: <strong className="text-[#C6F63B]">enforced</strong></li>
              </ul>
            </div>
          </div>
        )}
      </section>

      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F5F7F5]">Temporary File Cleanup</h2>
            <p className="mt-0.5 text-xs text-[#848E86]">
              Remove orphaned upload files no longer tracked in SQLite.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCleanup()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#E6ECE7] hover:bg-white/[0.08]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clean orphaned files
          </button>
        </div>
        {cleanupMsg && (
          <p className="mt-3 font-mono text-xs text-[#C6F63B]">{cleanupMsg}</p>
        )}
      </section>
    </div>
  );
}
