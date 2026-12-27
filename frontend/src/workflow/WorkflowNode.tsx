import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  FileSpreadsheet,
  Sparkles,
  BarChart3,
  Download,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export interface WorkflowNodeData extends Record<string, unknown> {
  stepId: string;
  label: string;
  operation: string;
  category: 'input' | 'clean' | 'analyze' | 'export';
  paramSummary: string;
  hasError?: boolean;
  hasWarning?: boolean;
  isSelected?: boolean;
  index: number;
}

const CATEGORY_STYLES = {
  input: {
    badge: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    icon: FileSpreadsheet,
    accent: 'border-l-sky-400',
  },
  clean: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    icon: Sparkles,
    accent: 'border-l-amber-400',
  },
  analyze: {
    badge: 'bg-[#C6F63B]/15 text-[#C6F63B] border-[#C6F63B]/35',
    icon: BarChart3,
    accent: 'border-l-[#C6F63B]',
  },
  export: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    icon: Download,
    accent: 'border-l-emerald-400',
  },
};

export function WorkflowNode({ data }: NodeProps) {
  const nodeData = data as WorkflowNodeData;
  const style = CATEGORY_STYLES[nodeData.category] ?? CATEGORY_STYLES.clean;
  const Icon = style.icon;

  return (
    <div
      className={`w-60 rounded-xl border border-l-4 bg-[#101411]/95 px-3.5 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all ${
        style.accent
      } ${
        nodeData.isSelected
          ? 'border-[#C6F63B] ring-2 ring-[#C6F63B]/25'
          : nodeData.hasError
            ? 'border-rose-400/70'
            : 'border-white/15 hover:border-white/30'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-[#101411] !bg-[#C6F63B]"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${style.badge}`}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-wide text-[#7E8780]">
              {nodeData.index + 1} · {nodeData.stepId}
            </p>
            <p className="truncate text-xs font-semibold text-[#F5F7F5]">{nodeData.label}</p>
          </div>
        </div>

        {nodeData.hasError ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
        ) : nodeData.hasWarning ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#C6F63B]" />
        )}
      </div>

      <p className="mt-2 truncate rounded-md border border-white/[0.06] bg-black/50 px-2 py-1 font-mono text-[10px] text-[#AEB8B0]">
        {nodeData.paramSummary || nodeData.operation}
      </p>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-[#101411] !bg-[#C6F63B]"
      />
    </div>
  );
}
