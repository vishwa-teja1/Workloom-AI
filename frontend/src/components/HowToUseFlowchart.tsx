import { useState } from 'react';
import {
  Upload,
  MessageSquareText,
  GitBranch,
  ShieldCheck,
  Download,
  ChevronRight,
} from 'lucide-react';

interface FlowStep {
  id: string;
  num: string;
  label: string;
  tag: string;
  icon: typeof Upload;
  exactUse: string;
  meta: string;
}

const FLOW_STEPS: FlowStep[] = [
  {
    id: 'upload',
    num: '01',
    label: 'Upload',
    tag: 'input',
    icon: Upload,
    exactUse: 'Drop a CSV, Excel, or text PDF file. The backend checks file type, size, and shows a live preview.',
    meta: 'csv · xlsx · xls · pdf (max 10 MB)',
  },
  {
    id: 'describe',
    num: '02',
    label: 'Describe',
    tag: 'prompt',
    icon: MessageSquareText,
    exactUse: 'Type what you need in plain English. Workloom maps your words to allowlisted operations—never raw code.',
    meta: 'local ollama or deterministic parser',
  },
  {
    id: 'review',
    num: '03',
    label: 'Review',
    tag: 'editor',
    icon: GitBranch,
    exactUse: 'Click any node in the visual editor to inspect columns, tweak parameters, add, remove, or reorder steps.',
    meta: 'react flow · live schema check',
  },
  {
    id: 'approve',
    num: '04',
    label: 'Approve',
    tag: 'safety',
    icon: ShieldCheck,
    exactUse: 'Nothing runs automatically. Tick the approval box to confirm the exact steps before the engine executes.',
    meta: 'explicit human gate required',
  },
  {
    id: 'download',
    num: '05',
    label: 'Download',
    tag: 'output',
    icon: Download,
    exactUse: 'Inspect real row counts, charts, and step logs—then download your cleaned CSV, Excel, or PDF report.',
    meta: 'csv · xlsx · pdf artifacts',
  },
];

export function HowToUseFlowchart() {
  const [activeId, setActiveId] = useState<string>(FLOW_STEPS[0].id);
  const activeStep = FLOW_STEPS.find((s) => s.id === activeId) ?? FLOW_STEPS[0];
  const ActiveIcon = activeStep.icon;

  return (
    <div className="space-y-4">
      {/* Compact animated flowchart nodes */}
      <div className="flex flex-col items-stretch justify-between gap-2 md:flex-row md:items-center md:gap-0">
        {FLOW_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = step.id === activeId;
          return (
            <div key={step.id} className="flex flex-col items-center md:flex-1 md:flex-row">
              <button
                type="button"
                onClick={() => setActiveId(step.id)}
                aria-pressed={isActive}
                className={`group relative flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all md:flex-col md:items-start md:gap-2 ${
                  isActive
                    ? 'border-[#C6F63B]/70 bg-[#C6F63B]/[0.08] shadow-[0_0_24px_rgba(198,246,59,0.12)]'
                    : 'border-white/10 bg-[#0d100e]/85 hover:border-white/25 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                      isActive
                        ? 'border-[#C6F63B]/50 bg-[#C6F63B] text-[#050606]'
                        : 'border-white/10 bg-white/5 text-[#A5AEA7] group-hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-mono text-[10px] tracking-wide text-[#7E8780]">
                    {step.num}
                  </span>
                </div>
                <div className="min-w-0 flex-1 md:w-full">
                  <p className="text-sm font-medium text-[#F5F7F5]">{step.label}</p>
                  <p className="font-mono text-[10px] lowercase text-[#848E86]">{step.tag}</p>
                </div>
                {isActive && (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C6F63B] shadow-[0_0_8px_#C6F63B] md:absolute md:right-3 md:top-3"
                    aria-hidden="true"
                  />
                )}
              </button>

              {/* Animated connector line */}
              {idx < FLOW_STEPS.length - 1 && (
                <>
                  {/* Desktop horizontal stream */}
                  <div
                    className="relative hidden h-[2px] w-7 shrink-0 overflow-hidden bg-white/10 md:block lg:w-10"
                    aria-hidden="true"
                  >
                    <span
                      className="animate-stream-pulse absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#C6F63B] to-transparent"
                      style={{ animationDelay: `${idx * 0.32}s` }}
                    />
                  </div>
                  {/* Mobile vertical stream */}
                  <div
                    className="relative my-0.5 h-5 w-[2px] overflow-hidden bg-white/10 md:hidden"
                    aria-hidden="true"
                  >
                    <span
                      className="animate-stream-pulse-y absolute inset-x-0 top-0 h-1/2 rounded-full bg-gradient-to-b from-transparent via-[#C6F63B] to-transparent"
                      style={{ animationDelay: `${idx * 0.32}s` }}
                    />
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Click-to-read note panel (updates smoothly per selected step) */}
      <div
        key={activeStep.id}
        className="animate-note-reveal flex flex-col gap-3 rounded-2xl border border-[#C6F63B]/25 bg-[#0d100e]/90 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C6F63B]/15 text-[#C6F63B]">
            <ActiveIcon className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-[#C6F63B]">
                step {activeStep.num}
              </span>
              <ChevronRight className="h-3 w-3 text-[#656E67]" />
              <span className="text-sm font-semibold text-[#F5F7F5]">{activeStep.label}</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[#B8C0B9]">{activeStep.exactUse}</p>
          </div>
        </div>

        <span className="shrink-0 self-start rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10px] text-[#9AA39C] sm:self-center">
          {activeStep.meta}
        </span>
      </div>
    </div>
  );
}
