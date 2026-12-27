import { WorkloomLogo } from './WorkloomLogo';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050606]/90">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <WorkloomLogo className="h-5 w-5" />
          <span className="text-sm font-medium text-[#F5F7F5]">Workloom AI</span>
          <span className="text-white/20">·</span>
          <span className="text-xs text-[#848E86]">Turn instructions into actions.</span>
        </div>

        <p className="font-mono text-[11px] text-[#6E7770]">
          free-first · open-source · human-approved
        </p>
      </div>
    </footer>
  );
}
