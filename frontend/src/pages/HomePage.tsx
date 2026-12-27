import {
  ArrowRight,
  ShieldCheck,
  GitBranch,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Check,
  Layers,
} from 'lucide-react';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { Header } from '../components/Header';
import { HealthStatusCard } from '../components/HealthStatusCard';
import { StageRoadmap } from '../components/StageRoadmap';
import { Footer } from '../components/Footer';

const WORKFLOW_PROMISE = [
  'Describe',
  'Generate',
  'Review',
  'Execute',
  'Receive Results',
];

const PILLARS = [
  {
    icon: Sparkles,
    title: 'Plain English to structured JSON',
    description:
      'Describe what you need in everyday language. Workloom AI translates it into typed workflow steps using local Ollama or a deterministic fallback.',
  },
  {
    icon: ShieldCheck,
    title: 'Validated, never arbitrary code',
    description:
      'Every step is checked against an explicit allowlist of operations with Pydantic schemas. The AI can never execute raw Python or shell commands.',
  },
  {
    icon: GitBranch,
    title: 'Human approval before running',
    description:
      'Generated workflows are previewed visually in React Flow so you can inspect, edit, add, or remove steps before giving explicit approval.',
  },
];

const ARCHITECTURE_LAYERS = [
  { label: 'React Frontend', detail: 'Vite · TS · Tailwind', active: true },
  { label: 'FastAPI Backend', detail: 'REST · Pydantic', active: true },
  { label: 'AI Processor', detail: 'Ollama / Fallback', active: false },
  { label: 'Workflow Validator', detail: 'Allowlist + Schema', active: false },
  { label: 'Visual Approval', detail: 'React Flow Editor', active: false },
  { label: 'Execution Engine', detail: 'Pandas · OpenPyXL · PDF', active: false },
  { label: 'SQLite & Exports', detail: 'CSV · XLSX · PDF', active: false },
];

const EXAMPLE_WORKFLOWS = [
  {
    icon: FileSpreadsheet,
    title: 'Clean & summarize sales Excel',
    instruction:
      '"Upload my sales Excel file, remove duplicate records, identify missing values, calculate total sales by city and generate a report."',
    plannedSteps: ['read_excel', 'remove_duplicates', 'identify_missing_values', 'group_and_aggregate', 'generate_report'],
  },
  {
    icon: FileText,
    title: 'Extract text from PDF invoices',
    instruction:
      '"Read my uploaded PDF invoice files, extract their text content and save a structured summary."',
    plannedSteps: ['extract_pdf_text', 'generate_summary', 'export_csv'],
  },
  {
    icon: Layers,
    title: 'Audit missing CSV values',
    instruction:
      '"Find missing values in my CSV file, sort rows by date and export a cleaned spreadsheet."',
    plannedSteps: ['read_csv', 'identify_missing_values', 'sort_data', 'export_excel'],
  },
];

const TECH_STACK = [
  {
    group: 'Frontend',
    items: ['React 19', 'Vite', 'TypeScript', 'Tailwind CSS v4', 'React Flow (Stage 6)', 'Lucide Icons', 'Recharts (Stage 8)'],
  },
  {
    group: 'Backend',
    items: ['Python', 'FastAPI', 'Pydantic', 'SQLAlchemy (Stage 2)', 'SQLite (Stage 2)'],
  },
  {
    group: 'AI & Data',
    items: ['Ollama (Stage 4)', 'Deterministic Fallback', 'Pandas (Stage 3)', 'OpenPyXL (Stage 3)', 'PyMuPDF (Stage 3)'],
  },
  {
    group: 'Testing & Docs',
    items: ['Pytest', 'Vitest', 'React Testing Library', 'Git & GitHub'],
  },
];

export function HomePage() {
  const health = useHealthCheck();

  return (
    <div id="top" className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header connectionState={health.state} />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                <span>Free-first · Open-source workflow automation</span>
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Turn instructions into actions.
              </h1>

              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
                Workloom AI converts plain-English tasks into structured, editable, and validated
                workflows. Inspect every operation, approve what runs, and download real results
                from your own CSV, Excel, and PDF files.
              </p>

              {/* Core Promise Strip */}
              <div
                className="mt-8 flex flex-wrap items-center gap-2"
                aria-label="Core workflow process"
              >
                {WORKFLOW_PROMISE.map((step, index) => (
                  <div key={step} className="flex items-center gap-2">
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                      {step}
                    </span>
                    {index < WORKFLOW_PROMISE.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href="#status"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800"
                >
                  Check live connection
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#architecture"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  View architecture
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Live System Status (Stage 1 Vertical Slice) */}
        <section id="status" className="scroll-mt-20 py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Stage 1 Verification
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  Live frontend ↔ backend connection
                </h2>
              </div>
              <p className="text-sm text-slate-600">
                Real HTTP health check to your local FastAPI server.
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
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-slate-200 bg-white py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Design Principles
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Reliable automation built for non-technical users
              </h2>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <article
                    key={pillar.title}
                    className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xs">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {pillar.description}
                    </p>
                  </article>
                );
              })}
            </div>

            {/* Preview Example Workflows */}
            <div className="mt-14">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold text-slate-900">
                  Example workflows you will run
                </h3>
                <span className="text-xs font-medium text-slate-500">
                  Preview — execution engine arrives in Stages 3–7
                </span>
              </div>

              <div className="mt-5 grid gap-5 lg:grid-cols-3">
                {EXAMPLE_WORKFLOWS.map((example) => {
                  const Icon = example.icon;
                  return (
                    <div
                      key={example.title}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4.5 w-4.5 text-blue-600" />
                        <h4 className="text-sm font-semibold text-slate-900">
                          {example.title}
                        </h4>
                      </div>
                      <p className="mt-3 flex-1 text-sm italic leading-relaxed text-slate-600">
                        {example.instruction}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
                        {example.plannedSteps.map((step) => (
                          <span
                            key={step}
                            className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600"
                          >
                            {step}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section id="architecture" className="scroll-mt-20 border-t border-slate-200 py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                System Architecture
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Modular pipeline from instruction to report
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Highlighted layers are live in Stage 1. Remaining layers plug cleanly into the
                same repository structure without rewriting earlier stages.
              </p>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {ARCHITECTURE_LAYERS.map((layer) => (
                <div
                  key={layer.label}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    layer.active
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide ${
                        layer.active ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {layer.active ? 'Live' : 'Planned'}
                    </span>
                    {layer.active && <Check className="h-3.5 w-3.5 text-emerald-700" />}
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-semibold text-slate-900">{layer.label}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{layer.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tech Stack */}
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TECH_STACK.map((section) => (
                <div
                  key={section.group}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {section.group}
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {section.items.map((item) => (
                      <li key={item} className="text-sm text-slate-700">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Build Roadmap */}
        <section
          id="roadmap"
          className="scroll-mt-20 border-t border-slate-200 bg-white py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                Development Roadmap
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Built stage by stage, tested at every step
              </h2>
            </div>

            <StageRoadmap />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
