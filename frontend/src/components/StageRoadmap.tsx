import { CheckCircle2, Circle } from 'lucide-react';

interface StageItem {
  number: number;
  title: string;
  summary: string;
  status: 'active' | 'upcoming';
}

const STAGES: StageItem[] = [
  {
    number: 1,
    title: 'Project setup & foundation',
    summary: 'React + Vite + Tailwind frontend connected live to FastAPI health API.',
    status: 'active',
  },
  {
    number: 2,
    title: 'Backend API & file upload',
    summary: 'SQLite database, SQLAlchemy models, and validated CSV/XLSX/XLS/PDF uploads.',
    status: 'upcoming',
  },
  {
    number: 3,
    title: 'File processing operations',
    summary: 'Pandas, OpenPyXL, and PyMuPDF helpers for reading, cleaning, and summarizing data.',
    status: 'upcoming',
  },
  {
    number: 4,
    title: 'AI instruction understanding',
    summary: 'Local Ollama integration with a deterministic non-LLM fallback generator.',
    status: 'upcoming',
  },
  {
    number: 5,
    title: 'Structured workflow & validation',
    summary: 'Strict Pydantic schema validation, operation allowlisting, and dependency checks.',
    status: 'upcoming',
  },
  {
    number: 6,
    title: 'Visual workflow builder',
    summary: 'Interactive React Flow canvas to inspect, edit, reorder, and reconnect steps.',
    status: 'upcoming',
  },
  {
    number: 7,
    title: 'Execution engine & approval',
    summary: 'Explicit human approval gate and safe execution across predefined operations.',
    status: 'upcoming',
  },
  {
    number: 8,
    title: 'Reports & downloads',
    summary: 'Charts, real summary stats, and downloadable CSV, Excel, and PDF reports.',
    status: 'upcoming',
  },
  {
    number: 9,
    title: 'Testing & security hardening',
    summary: 'Pytest, Vitest, file cleanup, time limits, and safe error handling.',
    status: 'upcoming',
  },
  {
    number: 10,
    title: 'Deployment & documentation',
    summary: 'Free-tier demo deployment, architecture docs, and research evaluation hooks.',
    status: 'upcoming',
  },
];

export function StageRoadmap() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {STAGES.map((stage) => {
        const isActive = stage.status === 'active';
        return (
          <div
            key={stage.number}
            className={`flex items-start gap-3.5 rounded-xl border p-4 transition-colors ${
              isActive
                ? 'border-blue-200 bg-blue-50/40'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isActive ? (
                <CheckCircle2 className="h-5 w-5 text-blue-600" />
              ) : (
                <Circle className="h-5 w-5 text-slate-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-medium text-slate-500">
                  Stage {stage.number}
                </span>
                {isActive && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white">
                    Current
                  </span>
                )}
              </div>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                {stage.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {stage.summary}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
