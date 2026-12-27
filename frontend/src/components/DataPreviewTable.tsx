import type { TablePreview, PdfPreview } from '../types/api';

interface DataPreviewTableProps {
  preview: TablePreview;
  title?: string;
  compact?: boolean;
}

export function DataPreviewTable({ preview, title, compact = false }: DataPreviewTableProps) {
  if (!preview || !preview.columns?.length) {
    return (
      <div className="rounded-xl border border-white/10 bg-black/30 px-4 py-6 text-center text-sm text-[#848E86]">
        No tabular rows available to display.
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden rounded-xl">
      {(title || preview.total_rows !== undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
          <span className="text-xs font-semibold text-[#F5F7F5]">{title ?? 'Data preview'}</span>
          <span className="font-mono text-[11px] text-[#848E86]">
            {preview.shown_rows}/{preview.total_rows} rows · {preview.columns.length} cols
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] bg-white/[0.03]">
              {preview.columns.map((col) => (
                <th
                  key={col}
                  className={`whitespace-nowrap font-mono font-medium text-[#A9B2AB] ${
                    compact ? 'px-3 py-2 text-[11px]' : 'px-4 py-2.5 text-xs'
                  }`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {preview.rows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-white/[0.03]">
                {preview.columns.map((col) => {
                  const val = row[col];
                  const isMissing = val === null || val === undefined || val === '';
                  return (
                    <td
                      key={col}
                      className={`whitespace-nowrap ${
                        compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs'
                      } ${isMissing ? 'italic text-amber-300/90' : 'text-[#D6DDD7]'}`}
                    >
                      {isMissing ? 'missing' : String(val)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PdfTextPreview({ preview }: { preview: PdfPreview }) {
  const text = preview.text || preview.text_excerpt || '';
  return (
    <div className="glass-card rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
        <span className="text-xs font-semibold text-[#F5F7F5]">Extracted PDF text</span>
        <span className="font-mono text-[11px] text-[#848E86]">
          {preview.page_count ? `${preview.page_count} page(s) · ` : ''}
          {preview.char_count ?? text.length} chars
        </span>
      </div>
      {preview.warning && (
        <div className="border-b border-amber-400/20 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {preview.warning}
        </div>
      )}
      <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-[#CBD3CC]">
        {text || 'No extractable text found in this PDF.'}
      </pre>
    </div>
  );
}
