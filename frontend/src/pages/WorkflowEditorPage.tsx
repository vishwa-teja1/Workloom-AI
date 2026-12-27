import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Code2,
  Loader2,
  Play,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  executeWorkflow,
  fetchFiles,
  fetchOperations,
  fetchWorkflow,
  updateWorkflow,
  validateWorkflow,
} from '../services/api';
import type {
  OperationSpec,
  UploadedFileRecord,
  ValidationIssue,
  WorkflowDefinition,
  WorkflowRecord,
  WorkflowStep,
} from '../types/api';
import { WorkflowNode } from '../workflow/WorkflowNode';

const nodeTypes = { workflowStep: WorkflowNode };

function summarizeParams(params: Record<string, unknown>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== '' && v !== null && v !== undefined
  );
  if (!entries.length) return 'no parameters';
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(' · ');
}

export function WorkflowEditorPage() {
  const { workflowId } = useParams<{ workflowId: string }>();
  const navigate = useNavigate();

  const [workflow, setWorkflow] = useState<WorkflowRecord | null>(null);
  const [definition, setDefinition] = useState<WorkflowDefinition | null>(null);
  const [operations, setOperations] = useState<OperationSpec[]>([]);
  const [files, setFiles] = useState<UploadedFileRecord[]>([]);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [isValid, setIsValid] = useState(true);

  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [addOpId, setAddOpId] = useState('remove_duplicates');
  const [showJson, setShowJson] = useState(false);
  const [approved, setApproved] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const opMap = useMemo(
    () => Object.fromEntries(operations.map((o) => [o.id, o])),
    [operations]
  );

  useEffect(() => {
    if (!workflowId) return;
    let active = true;
    setLoading(true);
    Promise.all([fetchWorkflow(workflowId), fetchOperations(), fetchFiles()])
      .then(([wf, ops, fileList]) => {
        if (!active) return;
        setWorkflow(wf);
        setDefinition(wf.definition_json);
        setIssues(wf.validation_issues_json ?? []);
        setIsValid(wf.is_valid);
        setOperations(ops);
        setFiles(fileList);
        if (wf.definition_json.steps[0]) {
          setSelectedStepId(wf.definition_json.steps[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load workflow.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workflowId]);

  const attachedFiles = useMemo(() => {
    if (!workflow) return [];
    return files.filter((f) => workflow.input_file_ids_json.includes(f.id));
  }, [files, workflow]);

  const availableColumns = useMemo(() => {
    for (const f of attachedFiles) {
      if (f.columns_json?.length) return f.columns_json;
    }
    return [];
  }, [attachedFiles]);

  const revalidate = useCallback(
    async (nextDef: WorkflowDefinition) => {
      if (!workflow) return;
      try {
        const res = await validateWorkflow({
          definition: nextDef,
          input_file_ids: workflow.input_file_ids_json,
        });
        setIsValid(res.is_valid);
        setIssues(res.issues);
      } catch {
        // Keep previous validation state if transient
      }
    },
    [workflow]
  );

  const commitDefinition = (nextDef: WorkflowDefinition) => {
    setDefinition(nextDef);
    setApproved(false);
    setMessage(null);
    void revalidate(nextDef);
  };

  const { nodes, edges } = useMemo(() => {
    if (!definition) return { nodes: [] as Node[], edges: [] as Edge[] };

    const builtNodes: Node[] = definition.steps.map((step, idx) => {
      const spec = opMap[step.operation];
      const stepIssues = issues.filter((i) => i.step_id === step.id);
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      return {
        id: step.id,
        type: 'workflowStep',
        position: { x: col * 290, y: row * 145 },
        data: {
          stepId: step.id,
          label: step.label || spec?.label || step.operation,
          operation: step.operation,
          category: spec?.category ?? 'clean',
          paramSummary: summarizeParams(step.parameters),
          hasError: stepIssues.some((i) => i.severity === 'error'),
          hasWarning: stepIssues.some((i) => i.severity === 'warning'),
          isSelected: selectedStepId === step.id,
          index: idx,
        },
      };
    });

    const builtEdges: Edge[] = [];
    definition.steps.forEach((step) => {
      step.depends_on.forEach((dep) => {
        builtEdges.push({
          id: `${dep}->${step.id}`,
          source: dep,
          target: step.id,
          animated: true,
          markerEnd: { type: MarkerType.ArrowClosed, color: '#C6F63B' },
          style: { stroke: 'rgba(198,246,59,0.65)', strokeWidth: 1.8 },
        });
      });
    });

    return { nodes: builtNodes, edges: builtEdges };
  }, [definition, opMap, issues, selectedStepId]);

  const handleConnect = (conn: Connection) => {
    if (!definition || !conn.source || !conn.target || conn.source === conn.target) return;
    const nextSteps = definition.steps.map((s) =>
      s.id === conn.target && !s.depends_on.includes(conn.source!)
        ? { ...s, depends_on: [...s.depends_on, conn.source!] }
        : s
    );
    commitDefinition({ ...definition, steps: nextSteps });
  };

  const handleAddStep = () => {
    if (!definition) return;
    const spec = opMap[addOpId];
    if (!spec) return;
    const existingNums = definition.steps
      .map((s) => Number(s.id.replace('step_', '')))
      .filter((n) => !Number.isNaN(n));
    const nextNum = (existingNums.length ? Math.max(...existingNums) : definition.steps.length) + 1;
    const newId = `step_${nextNum}`;
    const defaults: Record<string, unknown> = {};
    spec.parameters.forEach((p) => {
      defaults[p.name] = p.default ?? '';
    });
    const lastId = definition.steps[definition.steps.length - 1]?.id;
    const newStep: WorkflowStep = {
      id: newId,
      operation: spec.id,
      label: spec.label,
      parameters: defaults,
      depends_on: spec.input_type === 'none' || !lastId ? [] : [lastId],
    };
    commitDefinition({ ...definition, steps: [...definition.steps, newStep] });
    setSelectedStepId(newId);
  };

  const handleDeleteStep = (stepId: string) => {
    if (!definition || definition.steps.length <= 1) return;
    const idx = definition.steps.findIndex((s) => s.id === stepId);
    const removed = definition.steps[idx];
    const remaining = definition.steps
      .filter((s) => s.id !== stepId)
      .map((s) => {
        if (!s.depends_on.includes(stepId)) return s;
        const replaced = s.depends_on.filter((d) => d !== stepId);
        removed.depends_on.forEach((up) => {
          if (!replaced.includes(up)) replaced.push(up);
        });
        return { ...s, depends_on: replaced };
      });
    commitDefinition({ ...definition, steps: remaining });
    setSelectedStepId(remaining[0]?.id ?? null);
  };

  const handleMoveStep = (stepId: string, direction: -1 | 1) => {
    if (!definition) return;
    const idx = definition.steps.findIndex((s) => s.id === stepId);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= definition.steps.length) return;
    const reordered = [...definition.steps];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    const rechained = reordered.map((s, i) => ({
      ...s,
      depends_on: i === 0 ? [] : [reordered[i - 1].id],
    }));
    commitDefinition({ ...definition, steps: rechained });
  };

  const handleParamChange = (stepId: string, paramName: string, value: unknown) => {
    if (!definition) return;
    const nextSteps = definition.steps.map((s) =>
      s.id === stepId
        ? { ...s, parameters: { ...s.parameters, [paramName]: value } }
        : s
    );
    commitDefinition({ ...definition, steps: nextSteps });
  };

  const handleSave = async () => {
    if (!workflow || !definition) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await updateWorkflow(workflow.id, {
        name: definition.name,
        description: definition.description,
        definition,
      });
      setWorkflow(updated);
      setIsValid(updated.is_valid);
      setIssues(updated.validation_issues_json ?? []);
      setMessage('Workflow saved and re-validated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save workflow.');
    } finally {
      setSaving(false);
    }
  };

  const handleExecute = async () => {
    if (!workflow || !definition) return;
    if (!approved) {
      setError('Please tick the approval checkbox to confirm you reviewed this workflow.');
      return;
    }
    setExecuting(true);
    setError(null);
    try {
      await updateWorkflow(workflow.id, {
        name: definition.name,
        description: definition.description,
        definition,
      });
      const execution = await executeWorkflow(workflow.id, true);
      navigate(`/executions/${execution.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow execution failed.');
    } finally {
      setExecuting(false);
    }
  };

  const selectedStep = definition?.steps.find((s) => s.id === selectedStepId) ?? null;
  const selectedSpec = selectedStep ? opMap[selectedStep.operation] : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#8E9690]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C6F63B]" />
        Loading workflow editor…
      </div>
    );
  }

  if (!workflow || !definition) {
    return (
      <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-5 py-6 text-sm text-rose-200">
        {error ?? 'Workflow not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#AEB8B0]">
              {workflow.generator_mode}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                isValid
                  ? 'border-[#C6F63B]/40 bg-[#C6F63B]/10 text-[#C6F63B]'
                  : 'border-rose-400/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              {isValid ? 'schema valid' : 'validation errors'}
            </span>
          </div>
          <input
            value={definition.name}
            onChange={(e) => commitDefinition({ ...definition, name: e.target.value })}
            className="mt-2 w-full bg-transparent text-2xl font-semibold tracking-tight text-[#F5F7F5] focus:outline-none"
          />
          <p className="mt-1 text-sm text-[#8F9891]">{workflow.explanation}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowJson((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#E6ECE7] hover:bg-white/[0.08]"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showJson ? 'Hide JSON' : 'View JSON'}
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#E6ECE7] hover:bg-white/[0.08] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-[#C6F63B]/35 bg-[#C6F63B]/10 px-4 py-2.5 text-xs font-medium text-[#C6F63B]">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      {issues.length > 0 && (
        <div className="glass-card space-y-1.5 rounded-xl p-4">
          {issues.map((issue, idx) => (
            <div
              key={`${issue.code}-${idx}`}
              className={`flex items-start gap-2 text-xs ${
                issue.severity === 'error' ? 'text-rose-300' : 'text-amber-300'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>[{issue.severity.toUpperCase()}]</strong>{' '}
                {issue.step_id ? `(${issue.step_id}) ` : ''}
                {issue.message}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Add operation toolbar */}
      <div className="glass-card flex flex-wrap items-center gap-2.5 rounded-xl px-4 py-3">
        <span className="font-mono text-[11px] text-[#AEB8B0]">add op:</span>
        <select
          value={addOpId}
          onChange={(e) => setAddOpId(e.target.value)}
          className="rounded-lg border border-white/15 bg-[#0f1310] px-3 py-1.5 text-xs font-medium text-[#F5F7F5]"
        >
          {operations.map((op) => (
            <option key={op.id} value={op.id}>
              {op.label} ({op.category})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAddStep}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#C6F63B] px-3.5 py-1.5 text-xs font-semibold text-[#050606] hover:bg-[#d2ff4d]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add step
        </button>
        <span className="ml-auto font-mono text-[10px] text-[#7E8780]">
          click any node to edit · drag handles to reconnect
        </span>
      </div>

      {/* Canvas + Inspector */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-[460px] overflow-hidden rounded-2xl border border-white/10 bg-[#080a09] lg:col-span-2">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onConnect={handleConnect}
            onNodeClick={(_evt, node) => setSelectedStepId(node.id)}
            fitView
            fitViewOptions={{ padding: 0.2 }}
          >
            <Background gap={22} color="rgba(198,246,59,0.12)" />
            <Controls />
            <MiniMap pannable zoomable nodeColor="#C6F63B" maskColor="rgba(5,6,6,0.75)" />
          </ReactFlow>
        </div>

        <aside className="glass-card rounded-2xl p-5">
          {selectedStep && selectedSpec ? (
            <div className="space-y-4">
              <div className="border-b border-white/[0.08] pb-3">
                <p className="font-mono text-[10px] text-[#C6F63B]">{selectedStep.id}</p>
                <h3 className="mt-0.5 text-base font-semibold text-[#F5F7F5]">
                  {selectedStep.label || selectedSpec.label}
                </h3>
                <p className="mt-1 text-xs text-[#8F9891]">{selectedSpec.description}</p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMoveStep(selectedStep.id, -1)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-[#D6DDD7] hover:bg-white/[0.07]"
                >
                  <ArrowUp className="h-3 w-3" /> Earlier
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveStep(selectedStep.id, 1)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-[#D6DDD7] hover:bg-white/[0.07]"
                >
                  <ArrowDown className="h-3 w-3" /> Later
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteStep(selectedStep.id)}
                  disabled={definition.steps.length <= 1}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-400/30 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </div>

              <div className="space-y-3 border-t border-white/[0.08] pt-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#7E8780]">
                  parameters
                </p>
                {selectedSpec.parameters.length === 0 ? (
                  <p className="text-xs text-[#848E86]">No extra parameters required.</p>
                ) : (
                  selectedSpec.parameters.map((param) => {
                    const currentValue = selectedStep.parameters[param.name] ?? param.default ?? '';
                    return (
                      <div key={param.name}>
                        <label className="mb-1 block text-xs font-medium text-[#CBD3CC]">
                          {param.label}
                        </label>
                        {param.type === 'select' ? (
                          <select
                            value={String(currentValue)}
                            onChange={(e) => handleParamChange(selectedStep.id, param.name, e.target.value)}
                            className="w-full rounded-lg border border-white/15 bg-[#0f1310] px-2.5 py-1.5 text-xs text-[#F5F7F5]"
                          >
                            {param.options?.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : param.type === 'boolean' ? (
                          <label className="flex items-center gap-2 text-xs text-[#D6DDD7]">
                            <input
                              type="checkbox"
                              checked={Boolean(currentValue)}
                              className="accent-[#C6F63B]"
                              onChange={(e) =>
                                handleParamChange(selectedStep.id, param.name, e.target.checked)
                              }
                            />
                            Enabled
                          </label>
                        ) : (param.type === 'column' || param.type === 'column_optional') &&
                          availableColumns.length > 0 ? (
                          <select
                            value={String(currentValue)}
                            onChange={(e) => handleParamChange(selectedStep.id, param.name, e.target.value)}
                            className="w-full rounded-lg border border-white/15 bg-[#0f1310] px-2.5 py-1.5 text-xs text-[#F5F7F5]"
                          >
                            <option value="">
                              {param.type === 'column_optional' ? '— Auto / All —' : '— Select column —'}
                            </option>
                            {availableColumns.map((col) => (
                              <option key={col} value={col}>
                                {col}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={param.type === 'number' ? 'number' : 'text'}
                            value={String(currentValue)}
                            onChange={(e) =>
                              handleParamChange(
                                selectedStep.id,
                                param.name,
                                param.type === 'number' ? Number(e.target.value) : e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#0f1310] px-2.5 py-1.5 text-xs text-[#F5F7F5]"
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#848E86]">Select a step node on the canvas to edit it.</p>
          )}
        </aside>
      </div>

      {showJson && (
        <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/80 p-5 font-mono text-xs leading-relaxed text-[#C6F63B]/90">
          {JSON.stringify(definition, null, 2)}
        </pre>
      )}

      {/* Explicit approval gate */}
      <section className="rounded-2xl border border-[#C6F63B]/35 bg-[#C6F63B]/[0.05] p-6 backdrop-blur-md">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F7F5]">
              <ShieldCheck className="h-5 w-5 text-[#C6F63B]" />
              Review &amp; Approve Before Execution
            </div>
            <p className="font-mono text-[11px] text-[#AEB8B0]">
              file(s):{' '}
              <span className="text-[#F5F7F5]">
                {attachedFiles.length
                  ? attachedFiles.map((f) => f.original_name).join(', ')
                  : 'none'}
              </span>{' '}
              · steps: <span className="text-[#F5F7F5]">{definition.steps.length}</span>
            </p>
            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm font-medium text-[#E6ECE7]">
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => setApproved(e.target.checked)}
                className="h-4 w-4 accent-[#C6F63B]"
              />
              I have reviewed the workflow steps and approve executing them on my file(s).
            </label>
          </div>

          <button
            type="button"
            onClick={() => void handleExecute()}
            disabled={!isValid || !approved || executing}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C6F63B] px-6 py-3 text-sm font-semibold text-[#050606] transition-transform hover:scale-[1.01] hover:bg-[#d2ff4d] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/40"
          >
            {executing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Executing…
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Approve &amp; Execute
              </>
            )}
          </button>
        </div>
        {isValid && approved && (
          <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-[#C6F63B]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            ready to run with allowlisted operations
          </p>
        )}
      </section>
    </div>
  );
}
