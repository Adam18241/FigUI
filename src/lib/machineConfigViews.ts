import type { FluidNCSetting } from '../types.ts'

const SPINDLES = new Set(['pwm', '10v', 'dac', 'hbridge', 'laser', 'relay', 'onoff', 'besc', 'plasmaspindle', 'nospindle', 'modbusvfd', 'huanyang', 'h2a', 'yl620', 'deltams300', 'folinnbd600', 'h100', 'mollomg70', 'nowforever', 'siemensv20', 'danfossvlt2800', 'spindle'])
export const configParts = (path: string) => path.split('/').filter(Boolean)
export const configLeaf = (path: string) => configParts(path).pop()?.toLowerCase() ?? ''
export const isSpindleSection = (path: string) => SPINDLES.has(configParts(path)[0]?.toLowerCase() ?? '')
export const configAxis = (path: string) => {
  const [root, axis, ...rest] = configParts(path).map(part => part.toLowerCase())
  return root === 'axes' && /^[xyzabcuvw]$/.test(axis ?? '') && rest.length ? axis : ''
}
export const configAxes = (settings: FluidNCSetting[]) => [...new Set(settings.filter(s => s.F === 'tree').map(s => configAxis(s.P)).filter(Boolean))].sort((a, b) => 'xyzabcuvw'.indexOf(a) - 'xyzabcuvw'.indexOf(b))

export type ConfigDetail = { id: string; title: string; kind: 'motion' | 'homing' | 'motor' | 'limits' | 'spindle' | 'probe' | 'general'; rows: FluidNCSetting[] }
const titleCase = (value: string) => value.replace(/_/g, ' ').replace(/^motor(\d+)$/i, 'Motor $1').replace(/^./, c => c.toUpperCase())

// Keep the exact controller paths: grouping never fabricates a writable field.
// Every reported setting in the selected group is reachable exactly once.
export function configDetails(settings: FluidNCSetting[], group: string, axis = ''): ConfigDetail[] {
  const sections = new Map<string, ConfigDetail>()
  for (const setting of settings) {
    if (setting.F !== 'tree') continue
    const parts = configParts(setting.P)
    const currentAxis = configAxis(setting.P)
    if (group === 'Axes' && currentAxis !== axis) continue
    const parent = parts.slice(0, -1)
    let kind: ConfigDetail['kind'] = 'general'
    let id = parent.join('/') || 'general'
    let title = parent.map(titleCase).join(' / ') || 'General'
    if (group === 'Axes' && currentAxis) {
      const section = parts[2]?.toLowerCase()
      if (parts.length === 3) { kind = 'motion'; id = `${currentAxis}/motion`; title = 'Motion & travel' }
      else if (section === 'homing') { kind = 'homing'; title = 'Homing' }
      else if (/^motor\d+$/.test(section ?? '')) {
        const motor = titleCase(parts[2])
        if (parts.length === 4 && /^(limit_.+_pin|hard_limits|pulloff_mm)$/.test(configLeaf(setting.P))) {
          kind = 'limits'; id += '/limits'; title = `${motor} / Limits`
        } else { kind = 'motor'; title = [motor, ...parent.slice(3).map(titleCase)].join(' / ') }
      } else { title = parent.slice(2).map(titleCase).join(' / ') || 'General' }
    } else if (group === 'Spindle') { kind = 'spindle' }
    else if (group === 'Probe') { kind = 'probe' }
    const detail = sections.get(id) ?? { id, title, kind, rows: [] }
    detail.rows.push(setting)
    sections.set(id, detail)
  }
  const order = { motion: 0, homing: 1, limits: 2, motor: 3, spindle: 4, probe: 5, general: 6 }
  return [...sections.values()].sort((a, b) => order[a.kind] - order[b.kind] || a.title.localeCompare(b.title, undefined, { numeric: true }))
}

export function configValue(settings: FluidNCSetting[], path: string): string | undefined {
  const norm = (p: string) => configParts(p).join('/').toLowerCase()
  return settings.find(s => s.F === 'tree' && norm(s.P) === norm(path))?.V
}

export function homingDirection(settings: FluidNCSetting[], axis: string): -1 | 1 | undefined {
  const value = configValue(settings, `axes/${axis}/homing/positive_direction`)?.trim().toLowerCase()
  return value === 'true' || value === '1' ? 1 : value === 'false' || value === '0' ? -1 : undefined
}

export function configPage<T>(rows: T[], requested: number, size: number) {
  const pageSize = Math.max(1, Math.floor(size))
  const count = Math.max(1, Math.ceil(rows.length / pageSize))
  const index = Math.max(0, Math.min(count - 1, requested))
  return { index, count, rows: rows.slice(index * pageSize, (index + 1) * pageSize) }
}
