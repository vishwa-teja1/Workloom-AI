import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/api';
import type { ConnectionState, HealthResponse } from '../types/api';

interface UseHealthCheckReturn {
  state: ConnectionState;
  data: HealthResponse | null;
  latencyMs: number | null;
  endpointUrl: string;
  error: string | null;
  lastCheckedAt: Date | null;
  recheck: () => void;
}

/**
 * Manages live connectivity checks against the FastAPI /api/health endpoint.
 */
export function useHealthCheck(): UseHealthCheckReturn {
  const [state, setState] = useState<ConnectionState>('checking');
  const [data, setData] = useState<HealthResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [endpointUrl, setEndpointUrl] = useState<string>('/api/health');
  const [error, setError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);

  const runCheck = useCallback(async (signal?: AbortSignal) => {
    setState('checking');
    setError(null);

    try {
      const result = await fetchHealthStatus(signal);
      if (signal?.aborted) return;

      setData(result.data);
      setLatencyMs(result.latencyMs);
      setEndpointUrl(result.endpointUrl);
      setLastCheckedAt(new Date());
      setState('connected');
    } catch (err) {
      if (signal?.aborted) return;

      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the FastAPI backend server.';
      setData(null);
      setLatencyMs(null);
      setLastCheckedAt(new Date());
      setError(message);
      setState('disconnected');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void runCheck(controller.signal);
    return () => controller.abort();
  }, [runCheck]);

  const recheck = useCallback(() => {
    void runCheck();
  }, [runCheck]);

  return {
    state,
    data,
    latencyMs,
    endpointUrl,
    error,
    lastCheckedAt,
    recheck,
  };
}
