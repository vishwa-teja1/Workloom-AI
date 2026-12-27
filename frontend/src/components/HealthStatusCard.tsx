import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Server,
  Clock,
  Cpu,
  Terminal,
} from 'lucide-react';
import type { ConnectionState, HealthResponse } from '../types/api';

interface HealthStatusCardProps {
  state: ConnectionState;
  data: HealthResponse | null;
  latencyMs: number | null;
  endpointUrl: string;
  error: string | null;
  lastCheckedAt: Date | null;
  onRecheck: () => void;
}

export function HealthStatusCard({
  state,
  data,
  latencyMs,
  endpointUrl,
  error,
  lastCheckedAt,
  onRecheck,
}: HealthStatusCardProps) {
  const isChecking = state === 'checking';
  const isConnected = state === 'connected' && data !== null;

  return (
    <div className="glass-card overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              isConnected
                ? 'border-[#C6F63B]/40 bg-[#C6F63B]/10 text-[#C6F63B]'
                : isChecking
                  ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                  : 'border-rose-400/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {isConnected ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : isChecking ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-[#F5F7F5]">
                {isConnected
                  ? 'Backend connected'
                  : isChecking
                    ? 'Connecting to FastAPI backend…'
                    : 'Backend unreachable'}
              </h3>
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-xs text-[#A9B2AB]">
                GET {endpointUrl}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#8F9891]">
              {isConnected
                ? data.message
                : isChecking
                  ? 'Verifying live communication between React and FastAPI.'
                  : 'Start the FastAPI backend locally to verify the connection.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRecheck}
          disabled={isChecking}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#E6ECE7] transition-colors hover:border-white/30 hover:bg-white/[0.08] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          Re-check connection
        </button>
      </div>

      {isConnected && (
        <div className="grid gap-px bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-[#0b0e0c] px-6 py-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7E8780]">
              <Server className="h-3.5 w-3.5" />
              service
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#F5F7F5]">
              {data.service} <span className="font-mono text-xs text-[#848E86]">v{data.version}</span>
            </p>
            <p className="mt-0.5 text-xs text-[#7E8780]">{data.stage}</p>
          </div>

          <div className="bg-[#0b0e0c] px-6 py-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7E8780]">
              <Terminal className="h-3.5 w-3.5" />
              runtime
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#F5F7F5]">
              Python {data.python_version}
            </p>
            <p className="mt-0.5 text-xs capitalize text-[#7E8780]">{data.environment} mode</p>
          </div>

          <div className="bg-[#0b0e0c] px-6 py-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7E8780]">
              <Cpu className="h-3.5 w-3.5" />
              ai mode
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#F5F7F5]">{data.ai_mode}</p>
            <p className="mt-0.5 text-xs text-[#7E8780]">ollama optional</p>
          </div>

          <div className="bg-[#0b0e0c] px-6 py-4">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7E8780]">
              <Clock className="h-3.5 w-3.5" />
              latency
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#C6F63B]">
              {latencyMs !== null ? `${latencyMs} ms` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-[#7E8780]">
              {lastCheckedAt ? `checked ${lastCheckedAt.toLocaleTimeString()}` : 'just now'}
            </p>
          </div>
        </div>
      )}

      {state === 'disconnected' && (
        <div className="bg-rose-950/20 px-6 py-5">
          {error && (
            <p className="text-xs font-medium text-rose-300">
              Error: <span className="font-mono">{error}</span>
            </p>
          )}
          <pre className="mt-3 overflow-x-auto rounded-lg border border-white/10 bg-black/70 px-4 py-3 font-mono text-xs leading-relaxed text-[#E6ECE7]">
{`cd backend
.\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --reload --port 8000`}
          </pre>
        </div>
      )}

      {isConnected && (
        <details className="border-t border-white/[0.07] bg-black/30 px-6 py-3">
          <summary className="cursor-pointer select-none font-mono text-[11px] text-[#848E86] hover:text-white">
            view raw json response
          </summary>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-white/10 bg-black/80 p-4 font-mono text-xs leading-relaxed text-[#C6F63B]/90">
            {JSON.stringify(data, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
