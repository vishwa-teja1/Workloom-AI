import type { ConnectionState } from '../types/api';
import { WorkloomLogo } from './WorkloomLogo';

interface HeaderProps {
  connectionState: ConnectionState;
}

const STATUS_STYLES: Record<ConnectionState, { dot: string; label: string; text: string }> = {
  checking: {
    dot: 'bg-amber-500 animate-pulse',
    label: 'Checking API…',
    text: 'text-amber-700',
  },
  connected: {
    dot: 'bg-emerald-500',
    label: 'API connected',
    text: 'text-emerald-700',
  },
  disconnected: {
    dot: 'bg-rose-500',
    label: 'API offline',
    text: 'text-rose-700',
  },
};

export function Header({ connectionState }: HeaderProps) {
  const status = STATUS_STYLES[connectionState];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-2.5 focus:outline-none">
          <WorkloomLogo className="h-8 w-8" />
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight text-slate-900">
              Workloom AI
            </span>
            <span className="hidden rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
              Stage 1 · Foundation
            </span>
          </div>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
        >
          <a href="#status" className="transition-colors hover:text-slate-900">
            System status
          </a>
          <a href="#how-it-works" className="transition-colors hover:text-slate-900">
            How it works
          </a>
          <a href="#architecture" className="transition-colors hover:text-slate-900">
            Architecture
          </a>
          <a href="#roadmap" className="transition-colors hover:text-slate-900">
            Roadmap
          </a>
        </nav>

        <a
          href="#status"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium shadow-2xs transition-colors hover:border-slate-300"
        >
          <span className={`h-2 w-2 rounded-full ${status.dot}`} aria-hidden="true" />
          <span className={status.text}>{status.label}</span>
        </a>
      </div>
    </header>
  );
}
