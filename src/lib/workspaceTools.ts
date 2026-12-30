/** Browser-local reference data only. Tool records do not write controller state. */
export interface WorkspaceTool { number: number; description: string; diameter: number; kind: 'mill' | 'drill' | 'other' }
export const TOOL_STORAGE_KEY = 'figui.workspace.tools.v1'
export const MAX_WORKSPACE_TOOLS = 100
export function validWorkspaceTool(tool: unknown): tool is WorkspaceTool {
  if (!tool || typeof tool !== 'object') return false
  const t = tool as Partial<WorkspaceTool>
  return Number.isInteger(t.number) && t.number! >= 0 && t.number! <= 999
    && typeof t.description === 'string' && t.description.trim().length > 0 && t.description.length <= 64
    && typeof t.diameter === 'number' && Number.isFinite(t.diameter) && t.diameter >= .01 && t.diameter <= 1000
    && (t.kind === 'mill' || t.kind === 'drill' || t.kind === 'other')
}
export function parseWorkspaceTools(raw: string | null): WorkspaceTool[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(data)) return []
    const valid = new Map<number, WorkspaceTool>()
    for (const t of data.slice(0, MAX_WORKSPACE_TOOLS)) if (validWorkspaceTool(t) && !valid.has(t.number)) valid.set(t.number, t)
    return [...valid.values()].sort((a,b)=>a.number-b.number)
  } catch { return [] }
}
export function updateWorkspaceTool(tools: WorkspaceTool[], original: number | null, value: unknown): WorkspaceTool[] | null {
  if (!validWorkspaceTool(value) || tools.some(t=>t.number===value.number && t.number!==original)) return null
  if (original === null && tools.length >= MAX_WORKSPACE_TOOLS) return null
  return [...tools.filter(t=>t.number!==original), { ...value, description: value.description.trim() }].sort((a,b)=>a.number-b.number)
}
