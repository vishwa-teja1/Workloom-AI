import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { fetchTemplates } from '../services/api';
import type { WorkflowTemplate } from '../types/api';

export function TemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<WorkflowTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTemplates()
      .then(setTemplates)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#8E9690]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C6F63B]" />
        Loading templates…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-[#F5F7F5]">
          Prompt <span className="font-editorial text-[#C6F63B]">templates</span>
        </h1>
        <p className="mt-1 text-sm text-[#8F9891]">
          Pick a starter prompt, attach your file, and review the generated steps.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {templates.map((tpl) => (
          <div key={tpl.id} className="glass-card flex flex-col rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-[#C6F63B]/35 bg-[#C6F63B]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#C6F63B]">
                {tpl.category.toLowerCase()}
              </span>
              <span className="font-mono text-[10px] text-[#7E8780]">{tpl.file_hint}</span>
            </div>
            <h2 className="mt-3 text-base font-semibold text-[#F5F7F5]">{tpl.title}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#9BA49D]">{tpl.instruction}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {tpl.operations.map((op) => (
                <span key={op} className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#AEB8B0]">
                  {op}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate(`/create?template=${encodeURIComponent(tpl.instruction)}`)}
              className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C6F63B] px-4 py-2 text-xs font-semibold text-[#050606] hover:bg-[#d2ff4d]"
            >
              Use template
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
