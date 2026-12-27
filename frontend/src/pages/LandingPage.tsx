import { Link } from 'react-router-dom';
import { ArrowRight, Play, ShieldCheck, Cpu, CheckCircle2 } from 'lucide-react';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { WorkloomLogo } from '../components/WorkloomLogo';
import { HowToUseFlowchart } from '../components/HowToUseFlowchart';
import { Footer } from '../components/Footer';

const CORE_PILLARS = [
  { icon: ShieldCheck, label: 'Allowlisted ops only', detail: 'Zero arbitrary code execution.' },
  { icon: Cpu, label: 'Local AI + fallback', detail: 'Ollama optional, works offline.' },
  { icon: CheckCircle2, label: 'Explicit approval', detail: 'Nothing runs before you confirm.' },
];

export function LandingPage() {
  const health = useHealthCheck();

  const statusDot =
    health.state === 'connected'
      ? 'bg-[#C6F63B] shadow-[0_0_8px_#C6F63B]'
      : health.state === 'checking'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-rose-500';
  const statusText =
    health.state === 'connected'
      ? 'api connected'
      : health.state === 'checking'
        ? 'checking api'
        : 'api offline';

  return (
    <div className="ambient-stream flex min-h-screen flex-col bg-[#050606] text-[#F5F7F5]">
      {/* Sticky dark glass navbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050606]/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <WorkloomLogo className="h-7 w-7" />
            <span className="text-base font-semibold tracking-tight text-[#F5F7F5]">
              Workloom AI
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-[#959E97] md:flex">
            <a href="#top" className="transition-colors hover:text-white">
              Overview
            </a>
            <a href="#how-to-use" className="transition-colors hover:text-white">
              How to use
            </a>
            <Link to="/dashboard" className="transition-colors hover:text-white">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-[#0e120f]/90 px-3 py-1 font-mono text-[11px] text-[#C5CEC7] sm:inline-flex">
              <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
              {statusText}
            </span>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C6F63B] px-4 py-1.5 text-xs font-semibold text-[#050606] transition-transform hover:scale-[1.02] hover:bg-[#d2ff4d]"
            >
              Start free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Compact Relay-inspired 2-column hero */}
        <section className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="bg-dot-matrix pointer-events-none absolute inset-0 opacity-45" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-20 lg:px-8">
            {/* Left column */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0e120f]/80 px-3 py-1 font-mono text-[11px] text-[#B8C2BA]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C6F63B]" />
                open-source · 14 validated ops
              </span>

              <h1 className="mt-6 text-5xl font-medium leading-[1.05] tracking-[-0.03em] text-[#F5F7F5] sm:text-6xl">
                Turn instructions
                <br />
                <span className="font-editorial font-normal tracking-normal text-[#C6F63B]">
                  into actions.
                </span>
              </h1>

              <p className="mt-5 max-w-md text-base leading-relaxed text-[#929B94]">
                Describe your file task in plain English. Workloom builds an editable workflow,
                waits for your approval, and outputs clean CSV, Excel, and PDF files.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/create"
                  className="inline-flex items-center gap-2 rounded-full bg-[#C6F63B] px-5 py-2.5 text-sm font-semibold text-[#050606] transition-transform hover:scale-[1.02] hover:bg-[#d2ff4d]"
                >
                  Create workflow
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-to-use"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-[#E6ECE7] backdrop-blur-xs transition-colors hover:border-white/30 hover:bg-white/[0.08]"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#C6F63B]" />
                  How to use
                </a>
              </div>

              <p className="mt-5 font-mono text-[11px] text-[#6E7770]">
                csv · xlsx · xls · pdf &nbsp;/&nbsp; no mandatory paid api
              </p>
            </div>

            {/* Right column — live minimal pipeline preview window */}
            <div className="lg:col-span-6">
              <div className="glass-card relative rounded-2xl p-5 shadow-[0_30px_90px_rgba(0,0,0,0.65)] lg:-rotate-1 lg:transition-transform lg:duration-500 lg:hover:rotate-0">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#C6F63B] shadow-[0_0_8px_#C6F63B]" />
                    <span className="text-xs font-medium text-[#F5F7F5]">Workflow Pipeline</span>
                  </div>
                  <span className="rounded-full border border-[#C6F63B]/35 bg-[#C6F63B]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#C6F63B]">
                    schema valid
                  </span>
                </div>

                {/* Minimal animated SVG pipeline graph */}
                <div className="relative mt-5 grid grid-cols-2 gap-3 sm:gap-4">
                  {[
                    { id: 'step_1', name: 'Read file', meta: 'csv / xlsx / pdf', active: false },
                    { id: 'step_2', name: 'Clean & validate', meta: 'allowlisted ops', active: true },
                    { id: 'step_3', name: 'Human approval', meta: 'explicit gate', active: true },
                    { id: 'step_4', name: 'Export results', meta: 'charts + reports', active: false },
                  ].map((node) => (
                    <div
                      key={node.id}
                      className={`rounded-xl border px-3.5 py-3 ${
                        node.active
                          ? 'border-[#C6F63B]/45 bg-[#C6F63B]/[0.07]'
                          : 'border-white/10 bg-black/40'
                      }`}
                    >
                      <p className="font-mono text-[10px] text-[#78827A]">{node.id}</p>
                      <p className="mt-1 text-sm font-medium text-[#F5F7F5]">{node.name}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#9AA39C]">{node.meta}</p>
                    </div>
                  ))}
                </div>

                {/* Subtle animated connector bar */}
                <div className="relative mt-5 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
                  <span className="animate-stream-pulse absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#C6F63B] to-transparent" />
                </div>

                <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-[#7B847D]">
                  <span>guardrail: pydantic + dag check</span>
                  <span className="text-[#C6F63B]">ready</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Compact 3-pillar strip (no clutter) */}
        <section className="border-b border-white/[0.07] bg-[#070908]/60">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-7 sm:grid-cols-3 sm:px-6 lg:px-8">
            {CORE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C6F63B]/25 bg-[#C6F63B]/10 text-[#C6F63B]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F7F5]">{item.label}</p>
                    <p className="text-xs text-[#848E86]">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Last section: Separate animated clickable "How to use" flowchart note */}
        <section id="how-to-use" className="scroll-mt-20 py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0e120f] px-3 py-1 font-mono text-[10px] text-[#B8C2BA]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C6F63B]" />
                  how to use
                </span>
                <h2 className="mt-3 text-2xl font-medium tracking-tight text-[#F5F7F5] sm:text-3xl">
                  Five steps, <span className="font-editorial text-[#C6F63B]">click any node.</span>
                </h2>
              </div>
              <p className="font-mono text-[11px] text-[#7D867F]">
                select a step below to read its exact use
              </p>
            </div>

            <HowToUseFlowchart />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
