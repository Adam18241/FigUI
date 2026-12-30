/** Native, metric, single-tool 2.5D milling. Preview and program share these moves. */
import { parseDecimalInput } from './numberInput.ts'
import type { ControllerSettings } from '../types.ts'

export const CAM_KINDS = ['face', 'contour', 'pocket', 'slot', 'bore', 'drill', 'pattern'] as const
export type CamKind = typeof CAM_KINDS[number]
export const CAM_WCS = ['G54', 'G55', 'G56', 'G57', 'G58', 'G59'] as const
export type CamWcs = typeof CAM_WCS[number]
export const CAM_NUMBERS = ['x', 'y', 'length', 'width', 'diameter', 'pitchDiameter', 'count', 'angle', 'tool', 'depth', 'stepDown', 'stepOver', 'clearance', 'feed', 'plunge', 'rpm'] as const
export type CamField = typeof CAM_NUMBERS[number]
export type CamDraft = Record<CamField, string> & { kind: CamKind; wcs: CamWcs; side: 'outside' | 'inside' }
export function initialCamDraft(): CamDraft {
  return { kind: 'face', wcs: 'G54', side: 'outside', x: '0', y: '0', length: '50', width: '30', diameter: '20', pitchDiameter: '40', count: '6', angle: '0', tool: '6', depth: '1', stepDown: '0.5', stepOver: '3', clearance: '5', feed: '300', plunge: '80', rpm: '10000' }
}
export const isDrilling = (kind: CamKind) => kind === 'drill' || kind === 'pattern'
export const hasStepover = (kind: CamKind) => ['face', 'pocket', 'slot', 'bore'].includes(kind)
export function geometryFields(kind: CamKind): CamField[] {
  if (kind === 'pattern') return ['x', 'y', 'pitchDiameter', 'count', 'angle']
  if (kind === 'bore') return ['x', 'y', 'diameter']
  if (kind === 'drill') return ['x', 'y']
  return ['x', 'y', 'length', 'width']
}
export function cuttingFields(kind: CamKind): CamField[] {
  return ['tool', 'depth', 'stepDown', ...(hasStepover(kind) ? ['stepOver' as const] : []), 'clearance', ...(!isDrilling(kind) ? ['feed' as const] : []), 'plunge', 'rpm']
}

export type CamProblemCode = 'number' | 'range' | 'whole' | 'tool-fit' | 'slot-length' | 'stepover' | 'overlap' | 'complexity' | 'spindle-limit' | 'feed-limit' | 'travel-limit' | 'laser' | 'selection'
export interface CamProblem { code: CamProblemCode; field?: CamField; limit?: number }
type Point = { x: number; y: number }
export interface CamMove extends Point { z: number; kind: 'rapid' | 'plunge' | 'cut' }
export type CamOutline = { type: 'rect' | 'capsule'; x: number; y: number; width: number; height: number } | { type: 'circle'; x: number; y: number; radius: number }
export interface CamBounds { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
export interface CamPlan {
  kind: CamKind; wcs: CamWcs; tool: number; depth: number; clearance: number; layers: number; holeCount: number;
  outlines: CamOutline[]; moves: CamMove[]; bounds: CamBounds; text: string; name: string; feed: number; plunge: number; rpm: number;
}
export type CamResult = { ok: true; plan: CamPlan } | { ok: false; issues: CamProblem[] }
const MAX_MOVES = 12_000
const MAX_PASSES = 200
const CHORD_TOLERANCE = 0.01 // mm; all curved paths use bounded G1 chords, not controller-specific canned cycles.
const q = (v: number) => Math.round(v * 10000) / 10000 || 0
const n = (v: number) => String(q(v))
const point = (x: number, y: number): Point => ({ x: q(x), y: q(y) })
const known = (n: number | undefined): n is number => n != null && Number.isFinite(n) && n > 0

class TooComplex extends Error {}
/** Includes both ends and evenly spaces intermediate positions, never accumulating floating drift. */
function positions(start: number, end: number, maxStep: number, cap = MAX_MOVES) {
  if (end === start) return [start]
  const steps = Math.ceil(Math.abs(end - start) / maxStep)
  if (!Number.isSafeInteger(steps) || steps > cap) throw new TooComplex()
  return Array.from({ length: steps + 1 }, (_, i) => i === steps ? end : start + (end - start) * i / steps)
}
function rings(radius: number, stepover: number) { return radius > 0 ? positions(0, radius, stepover).slice(1) : [] }
function arc(cx: number, cy: number, radius: number, start: number, sweep: number): Point[] {
  const maxAngle = 2 * Math.acos(Math.max(-1, 1 - CHORD_TOLERANCE / radius))
  const segments = Math.max(Math.ceil(Math.abs(sweep) / maxAngle), Math.ceil(Math.abs(sweep) / (Math.PI / 4)))
  if (!Number.isSafeInteger(segments) || segments > MAX_MOVES) throw new TooComplex()
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = start + sweep * i / segments
    return point(cx + radius * Math.cos(a), cy + radius * Math.sin(a))
  })
}
function rect(x0: number, y0: number, x1: number, y1: number): Point[] {
  return [point(x0, y0), point(x1, y0), point(x1, y1), point(x0, y1), point(x0, y0)]
}
function raster(x0: number, y0: number, x1: number, y1: number, step: number): Point[] {
  const rows = positions(y0, y1, step)
  if (rows.length * 2 > MAX_MOVES) throw new TooComplex()
  return rows.flatMap((y, i) => i % 2 ? [point(x1, y), point(x0, y)] : [point(x0, y), point(x1, y)])
}

export function cameraBounds(moves: CamMove[]): CamBounds {
  const b: CamBounds = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity }
  for (const p of moves) {
    b.minX = Math.min(b.minX, p.x); b.maxX = Math.max(b.maxX, p.x)
    b.minY = Math.min(b.minY, p.y); b.maxY = Math.max(b.maxY, p.y)
    b.minZ = Math.min(b.minZ, p.z); b.maxZ = Math.max(b.maxZ, p.z)
  }
  return b
}

/** A separate Z-only retract precedes every rapid XY move. Never joins retract and horizontal travel. */
function program(draft: CamDraft, v: Record<CamField, number>, moves: CamMove[]): string {
  const lines = [
    `(FigUI native ${draft.kind}; metric; tool diameter ${n(v.tool)} mm)`,
    `(Z0 = stock top; ${draft.wcs}; verify tool, zero, fixtures and clearance)`,
    'G21 G90 G17 G94 G40 G80', draft.wcs,
    'M5', `G0 Z${n(v.clearance)}`, `M3 S${n(v.rpm)}`,
  ]
  let prev: CamMove | undefined
  for (const m of moves) {
    if (m.kind === 'rapid') {
      if (!prev || m.x !== prev.x || m.y !== prev.y) lines.push(`G0 X${n(m.x)} Y${n(m.y)}`)
      else if (m.z !== prev.z) lines.push(`G0 Z${n(m.z)}`)
    } else if (m.kind === 'plunge') lines.push(`G1 Z${n(m.z)} F${n(v.plunge)}`)
    else lines.push(`G1 X${n(m.x)} Y${n(m.y)} F${n(v.feed)}`)
    prev = m
  }
  lines.push('M5', 'M30', '')
  return lines.join('\n')
}

export function generateCam(draft: CamDraft): CamResult {
  if (!CAM_KINDS.includes(draft.kind) || !CAM_WCS.includes(draft.wcs) || !['outside', 'inside'].includes(draft.side)) return { ok: false, issues: [{ code: 'selection' }] }
  const v = {} as Record<CamField, number>
  const issues: CamProblem[] = []
  const fields = [...geometryFields(draft.kind), ...cuttingFields(draft.kind)]
  for (const field of fields) {
    const parsed = parseDecimalInput(draft[field])
    if (parsed == null) { issues.push({ code: 'number', field }); continue }
    v[field] = q(parsed)
    const signed = field === 'x' || field === 'y' || field === 'angle'
    const max = field === 'count' ? 256 : field === 'angle' ? 360 : ['rpm', 'feed', 'plunge'].includes(field) ? 1e6 : 1e4
    const min = signed ? -max : field === 'count' || field === 'rpm' ? 1 : 0.01
    if (parsed < min || parsed > max) issues.push({ code: 'range', field })
    if ((field === 'count' || field === 'rpm') && !Number.isInteger(parsed)) issues.push({ code: 'whole', field })
  }
  if (issues.length) return { ok: false, issues }
  const r = v.tool / 2
  if (hasStepover(draft.kind) && v.stepOver > v.tool) issues.push({ code: 'stepover', field: 'stepOver' })
  if ((draft.kind === 'pocket' || (draft.kind === 'contour' && draft.side === 'inside')) && (v.length - v.tool < 0.01 || v.width - v.tool < 0.01)) issues.push({ code: 'tool-fit', field: 'tool' })
  if (draft.kind === 'slot') {
    if (v.length <= v.width) issues.push({ code: 'slot-length', field: 'length' })
    if (v.width < v.tool) issues.push({ code: 'tool-fit', field: 'tool' })
  }
  if (draft.kind === 'bore' && v.diameter - v.tool < 0.01) issues.push({ code: 'tool-fit', field: 'tool' })
  if (draft.kind === 'pattern' && v.count > 1 && v.pitchDiameter * Math.sin(Math.PI / v.count) < v.tool) issues.push({ code: 'overlap', field: 'pitchDiameter' })
  if (Math.ceil(v.depth / v.stepDown) > MAX_PASSES) issues.push({ code: 'complexity', field: 'stepDown' })
  if (issues.length) return { ok: false, issues }

  try {
    const kind = draft.kind, x = v.x, y = v.y
    const outlines: CamOutline[] = []
    const moves: CamMove[] = []
    let path: Point[] = []
    let holes: Point[] = []
    const addPath = (points: Point[]) => {
      if (path.length + points.length > MAX_MOVES) throw new TooComplex()
      path.push(...points)
    }
    if (kind === 'face' || kind === 'pocket' || kind === 'contour') {
      outlines.push({ type: 'rect', x, y, width: v.length, height: v.width })
      const x1 = x + v.length, y1 = y + v.width
      if (kind === 'face') path = raster(x - r, y, x1 + r, y1, v.stepOver)
      else if (kind === 'contour') {
        const o = draft.side === 'outside' ? -r : r
        path = rect(x + o, y + o, x1 - o, y1 - o)
      } else {
        path = raster(x + r, y + r, x1 - r, y1 - r, v.stepOver)
        // Connect at cutting depth along the already-cleared raster to the finishing contour.
        addPath(rect(x + r, y + r, x1 - r, y1 - r))
      }
    } else if (kind === 'slot') {
      outlines.push({ type: 'capsule', x, y, width: v.length, height: v.width })
      const cy = y + v.width / 2, left = x + v.width / 2, right = x + v.length - v.width / 2
      path = [point(left, cy), point(right, cy)]
      for (const rr of rings((v.width - v.tool) / 2, v.stepOver)) {
        addPath([point(right, cy + rr), ...arc(left, cy, rr, Math.PI / 2, Math.PI), ...arc(right, cy, rr, -Math.PI / 2, Math.PI)])
      }
    } else if (kind === 'bore') {
      outlines.push({ type: 'circle', x, y, radius: v.diameter / 2 })
      path = [point(x, y)]
      for (const rr of rings((v.diameter - v.tool) / 2, v.stepOver)) addPath(arc(x, y, rr, 0, Math.PI * 2))
    } else {
      if (kind === 'drill') holes = [point(x, y)]
      else holes = Array.from({ length: v.count }, (_, i) => {
        const angle = (v.angle + i * 360 / v.count) * Math.PI / 180
        return point(x + v.pitchDiameter / 2 * Math.cos(angle), y + v.pitchDiameter / 2 * Math.sin(angle))
      })
      for (const h of holes) outlines.push({ type: 'circle', x: h.x, y: h.y, radius: r })
    }
    // Exact final depth with intermediate increments no larger than requested stepdown.
    const layers = Math.ceil(v.depth / v.stepDown)
    const depths = Array.from({ length: layers }, (_, i) => q(-Math.min(v.depth, (i + 1) * v.stepDown)))
    const push = (p: Point, z: number, type: CamMove['kind']) => {
      const m = { x: q(p.x), y: q(p.y), z: q(z), kind: type }
      const prev = moves[moves.length - 1]
      if (prev && prev.x === m.x && prev.y === m.y && prev.z === m.z) return
      if (moves.length >= MAX_MOVES) throw new TooComplex()
      moves.push(m)
    }
    const cutPass = (points: Point[], depth: number) => {
      const first = points[0], last = points[points.length - 1]
      push(first, v.clearance, 'rapid')
      push(first, depth, 'plunge')
      for (const p of points.slice(1)) push(p, depth, 'cut')
      push(last, v.clearance, 'rapid')
    }
    if (holes.length) for (const h of holes) for (const z of depths) cutPass([h], z)
    else for (const z of depths) cutPass(path, z)
    const plan: CamPlan = { kind, wcs: draft.wcs, tool: v.tool, depth: v.depth, clearance: v.clearance, layers, holeCount: holes.length, outlines, moves, bounds: cameraBounds(moves), text: program(draft, v, moves), name: `figui-${kind}.nc`, feed: v.feed ?? 0, plunge: v.plunge, rpm: v.rpm }
    return { ok: true, plan }
  } catch (e) {
    if (e instanceof TooComplex) return { ok: false, issues: [{ code: 'complexity' }] }
    throw e
  }
}

/** Known controller limits are advisory for export but block handoff to Run when exceeded.
 * Bounds are tool-centre span only, not a collision or a homed-machine-range check. */
export function camControllerIssues(plan: CamPlan, limits: ControllerSettings): CamProblem[] {
  const issues: CamProblem[] = []
  if (limits.laserMode) issues.push({ code: 'laser' })
  if (known(limits.spindleMax) && plan.rpm > limits.spindleMax) issues.push({ code: 'spindle-limit', field: 'rpm', limit: limits.spindleMax })
  if (known(limits.spindleMin) && plan.rpm < limits.spindleMin) issues.push({ code: 'spindle-limit', field: 'rpm', limit: limits.spindleMin })
  const xy = [limits.maxRateX, limits.maxRateY].filter(known)
  if (xy.length && plan.feed > Math.min(...xy)) issues.push({ code: 'feed-limit', field: 'feed', limit: Math.min(...xy) })
  if (known(limits.maxRateZ) && plan.plunge > limits.maxRateZ) issues.push({ code: 'feed-limit', field: 'plunge', limit: limits.maxRateZ })
  const b = plan.bounds
  if (known(limits.maxTravelX) && b.maxX - b.minX > limits.maxTravelX || known(limits.maxTravelY) && b.maxY - b.minY > limits.maxTravelY || known(limits.maxTravelZ) && b.maxZ - b.minZ > limits.maxTravelZ) issues.push({ code: 'travel-limit' })
  return issues
}

export interface CamHandoffState { connected: boolean; statusReceived: boolean; state: string; sdFilename?: string; resetPending: boolean; jobTracked: boolean; senderActive: boolean; loading: boolean; uploading: boolean }
export function canHandoffCam(s: CamHandoffState) {
  return s.connected && s.statusReceived && s.state === 'Idle' && !s.sdFilename && !s.resetPending && !s.jobTracked && !s.senderActive && !s.loading && !s.uploading
}

/** Feed-motion duration only: excludes rapids, acceleration, initial position and spindle delays. */
export function camFeedSeconds(plan: CamPlan): number {
  let seconds=0
  for(let i=1;i<plan.moves.length;i++){
    const m=plan.moves[i],p=plan.moves[i-1]
    if(m.kind==='rapid')continue
    const rate=m.kind==='plunge'?plan.plunge:plan.feed
    seconds+=Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)/rate*60
  }
  return Math.max(0,seconds)
}
