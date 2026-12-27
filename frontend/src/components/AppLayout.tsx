import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  GitBranch,
  History,
  BookOpen,
  Settings,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { WorkloomLogo } from './WorkloomLogo';
import { useHealthCheck } from '../hooks/useHealthCheck';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/create', label: 'Create Workflow', icon: PlusCircle },
  { to: '/workflows', label: 'My Workflows', icon: GitBranch },
  { to: '/history', label: 'Execution History', icon: History },
  { to: '/templates', label: 'Templates', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const health = useHealthCheck();

  const statusColor =
    health.state === 'connected'
      ? 'bg-[#C6F63B] shadow-[0_0_8px_#C6F63B]'
      : health.state === 'checking'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-rose-500';
  const statusLabel =
    health.state === 'connected'
      ? 'api connected'
      : health.state === 'checking'
        ? 'checking api'
        : 'api offline';

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <WorkloomLogo className="h-7 w-7" />
          <span className="text-base font-semibold tracking-tight text-[#F5F7F5]">
            Workloom AI
          </span>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-[#959E97] hover:bg-white/5 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-[#C6F63B]/35 bg-[#C6F63B]/10 text-[#C6F63B]'
                    : 'border border-transparent text-[#9BA49D] hover:bg-white/[0.04] hover:text-[#F5F7F5]'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-2.5 border-t border-white/[0.08] p-4">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#8C958E] transition-colors hover:bg-white/[0.04] hover:text-white"
        >
          <Home className="h-3.5 w-3.5" />
          Back to landing
        </Link>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] text-[#C5CEC7]">
          <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} aria-hidden="true" />
          <span>{statusLabel}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="ambient-stream flex min-h-screen bg-[#050606] text-[#F5F7F5]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/[0.08] bg-[#080a09]/90 backdrop-blur-md lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-white/10 bg-[#080a09] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#050606]/85 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-sm font-medium text-[#E6ECE7]"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-4.5 w-4.5" />
            Menu
          </button>
          <div className="flex items-center gap-2">
            <WorkloomLogo className="h-6 w-6" />
            <span className="text-sm font-semibold text-[#F5F7F5]">Workloom AI</span>
          </div>
          <span className={`h-2.5 w-2.5 rounded-full ${statusColor}`} title={statusLabel} />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
