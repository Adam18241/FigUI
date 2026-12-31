import { probeCycleSupported } from '../lib/probeCapabilities'
import { uiText as __uiText, formatUi } from '../lib/i18n'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, CircleDot, Crosshair, Pause, Play, Square, Target } from 'lucide-react'
import {
  onLine,
  onSoftReset,
  resumeBackgroundTraffic,
  sendRaw,
  sendRealtime,
  suspendBackgroundTraffic,
} from '../lib/ws'
import { useMachineStore } from '../store'
import { useManualAtcStore } from '../store/manualAtc'
import { displayToMm, feedUnitLabel, linearUnitLabel, mmToDisplay } from '../lib/units'
import { parseProbePoint, type ProbePoint } from '../lib/fluidncReports'
import { alarmCodeFromName } from '../lib/alarmCodes'
import { parseDecimalInput } from '../lib/numberInput'
import { useGCodeStore } from '../store/gcode'
import { useGCodeSenderStore } from '../store/gcodeSender'
import { parseProbePreset, probeEdgeGeometry } from '../lib/probeUi'
import { workspaceMotionPermissions } from '../lib/workspaceUi'

type Axis = 'X' | 'Y' | 'Z'
type Side = 'negative' | 'positive'
type CycleId = 'z-surface' | 'x-negative' | 'x-positive' | 'y-negative' | 'y-positive'
  | 'x-center' | 'y-center' | 'bore-center' | 'rectangle-center'
  | 'edge-center-x' | 'edge-center-y'

interface RunningCycle { id: CycleId; phase: string; first?: number; oks?: number }
type ProbeStepState = 'idle' | 'pending' | 'active' | 'completed'

const PROBE_ALARM_MESSAGES: Record<number, string> = {
  1: __uiText("components.ProbePanel.instruction.1", "Hard limit triggered"),
  2: __uiText("components.ProbePanel.instruction.2", "Soft limit exceeded"),
  3: __uiText("components.ProbePanel.instruction.3", "Cycle aborted"),
  4: __uiText("components.ProbePanel.instruction.4", "Probe fail — initial state"),
  5: __uiText("components.ProbePanel.instruction.5", "Probe fail — no contact"),
  13: __uiText("components.ProbePanel.instruction.6", "Hard stop"),
  14: __uiText("components.ProbePanel.instruction.7", "Machine is unhomed"),
  17: __uiText("components.ProbePanel.instruction.8", "G-code command error"),
  18: __uiText("components.ProbePanel.instruction.9", "Probe hard limit"),
}

const CYCLES: Array<{ id: CycleId; label: string; short: string; group: 'edge' | 'center' }> = [
  { id: 'z-surface', label: __uiText("components.ProbePanel.label_extra.1", "Z surface"), short: 'Z−', group: 'edge' },
  { id: 'x-negative', label: __uiText("components.ProbePanel.label_extra.2", "Probe X−"), short: 'X−', group: 'edge' },
  { id: 'x-positive', label: __uiText("components.ProbePanel.label_extra.3", "Probe X+"), short: 'X+', group: 'edge' },
  { id: 'y-negative', label: __uiText("components.ProbePanel.label_extra.4", "Probe Y−"), short: 'Y−', group: 'edge' },
  { id: 'y-positive', label: __uiText("components.ProbePanel.label_extra.5", "Probe Y+"), short: 'Y+', group: 'edge' },
  { id: 'x-center', label: __uiText("components.ProbePanel.label_extra.6", "X center"), short: 'X ⊕', group: 'center' },
  { id: 'y-center', label: __uiText("components.ProbePanel.label_extra.7", "Y center"), short: 'Y ⊕', group: 'center' },
  { id: 'bore-center', label: __uiText("components.ProbePanel.label_extra.8", "Bore center"), short: '○ ⊕', group: 'center' },
  { id: 'rectangle-center', label: __uiText("components.ProbePanel.label_extra.9", "Rectangle center"), short: '▭ ⊕', group: 'center' },
  { id: 'edge-center-x', label: __uiText("components.ProbePanel.label_extra.10", "Edge Center X"), short: '⊏⊕⊐', group: 'center' },
  { id: 'edge-center-y', label: __uiText("components.ProbePanel.label_extra.11", "Edge Center Y"), short: '⊏⊕⊐', group: 'center' },
]

const PROBE_FAMILIES = [
  {id:'edge',label:__uiText("components.ProbePanel.family_edge.1","Edge finding"),cycles:['x-negative','x-positive','y-negative','y-positive']},
  {id:'internal',label:__uiText("components.ProbePanel.family_internal.1","Internal centre"),cycles:['x-center','y-center']},
  {id:'bore',label:__uiText("components.ProbePanel.family_bore.1","Bore centre"),cycles:['bore-center']},
  {id:'rectangle',label:__uiText("components.ProbePanel.family_rectangle.1","Rectangular centre"),cycles:['rectangle-center']},
  {id:'external',label:__uiText("components.ProbePanel.family_external.1","External edge centre"),cycles:['edge-center-x','edge-center-y']},
  {id:'z',label:__uiText("components.ProbePanel.label_extra.1.fig13_1","Z surface"),cycles:['z-surface']},
] as const
type ProbeFamily = typeof PROBE_FAMILIES[number]
function ProbeFamilyGraphic({id}:{id:ProbeFamily['id']}) {
  const feature={fill:'var(--elevated)',stroke:'var(--text-muted)',strokeWidth:1.4}
  const cross=(x:number,y:number)=><><circle cx={x} cy={y} r="3.6" fill="var(--accent)" stroke="var(--bg)"/><path d={`M${x-8} ${y} h${x<40?4:-4} M${x+8} ${y} h-4`} stroke="var(--info)" strokeWidth="1.5"/></>
  return <svg viewBox="0 0 80 43" aria-hidden="true">
    {id==='edge'&&<><rect x="39" y="6" width="25" height="31" {...feature}/><path d="M14 22H35" stroke="var(--info)" strokeDasharray="3 2"/>{cross(34,22)}</>}
    {id==='internal'&&<><path d="M19 6V37 M61 6V37" stroke="var(--text-muted)" strokeWidth="3"/><path d="M20 22H60" stroke="var(--info)" strokeDasharray="3 2"/>{cross(24,22)}{cross(56,22)}</>}
    {id==='bore'&&<><circle cx="40" cy="22" r="18" {...feature}/><circle cx="40" cy="22" r="14" fill="var(--workspace-surface)" stroke="var(--text-muted)"/><path d="M26 22H54 M40 8V36" stroke="var(--info)" strokeDasharray="3 2"/>{cross(27,22)}{cross(53,22)}{cross(40,9)}{cross(40,35)}</>}
    {id==='rectangle'&&<><rect x="16" y="5" width="48" height="33" {...feature}/><rect x="21" y="10" width="38" height="23" fill="var(--workspace-surface)" stroke="var(--text-muted)"/><path d="M22 22H58 M40 11V32" stroke="var(--info)" strokeDasharray="3 2"/>{cross(22,22)}{cross(58,22)}</>}
    {id==='external'&&<><rect x="26" y="7" width="28" height="30" {...feature}/><path d="M18 22H26M54 22H62" stroke="var(--info)" strokeDasharray="3 2"/>{cross(20,22)}{cross(60,22)}</>}
    {id==='z'&&<><rect x="17" y="33" width="46" height="7" {...feature}/><path d="M40 3V25" stroke="var(--info)" strokeWidth="2"/><path d="M36 22L40 27L44 22" fill="none" stroke="var(--accent)" strokeWidth="2"/><circle cx="40" cy="29" r="3" fill="var(--accent)"/></>}
  </svg>
}

const CYCLE_INSTRUCTIONS: Record<CycleId, string> = {
  'z-surface': __uiText("components.ProbePanel.instruction.10", "Position the probe above the touch plate or work surface, then verify the plate thickness."),
  'x-negative': __uiText("components.ProbePanel.instruction.11", "Position the probe on the X+ side of the target face with a clear path for X− travel."),
  'x-positive': __uiText("components.ProbePanel.instruction.12", "Position the probe on the X− side of the target face with a clear path for X+ travel."),
  'y-negative': __uiText("components.ProbePanel.instruction.13", "Position the probe on the Y+ side of the target face with a clear path for Y− travel."),
  'y-positive': __uiText("components.ProbePanel.instruction.14", "Position the probe on the Y− side of the target face with a clear path for Y+ travel."),
  'x-center': __uiText("components.ProbePanel.instruction.15", "Start between the opposing X faces near center, with both faces within the configured travel."),
  'y-center': __uiText("components.ProbePanel.instruction.16", "Start between the opposing Y faces near center, with both faces within the configured travel."),
  'bore-center': __uiText("components.ProbePanel.instruction.17", "Start inside the bore near center. The cycle touches X−/X+, centers X, then touches Y−/Y+ and sets X0 Y0."),
  'rectangle-center': __uiText("components.ProbePanel.instruction.18", "Start inside the feature near center. The cycle touches X−/X+, centers X, then touches Y−/Y+ and sets X0 Y0."),
  'edge-center-x': __uiText("components.ProbePanel.instruction.19", "Start OUTSIDE the X− edge of the workpiece at probing height, with clear +X travel. The cycle probes both edges and sets X0 at the midpoint. Enter the actual work size and probe diameter. Set Z lift to clear the tallest obstruction on the cross-over path."),
  'edge-center-y': __uiText("components.ProbePanel.instruction.20", "Start OUTSIDE the Y− edge of the workpiece at probing height, with clear +Y travel. The cycle probes both edges and sets Y0 at the midpoint. Enter the actual work size and probe diameter. Set Z lift to clear the tallest obstruction on the cross-over path."),
}

const TOOLSETTER_ONLY_HINT = __uiText("components.ProbePanel.instruction.21", "Only a toolsetter is configured. Only Z-height setting is available; X/Y and center probing require a probe input.")

function usePersisted<T>(key: string, init: T): [T, (v: T) => void] {
  const [val, setVal] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return JSON.parse(raw) as T
    } catch { /* use default */ }
    return init
  })
  function persist(v: T) {
    try {localStorage.setItem(key, JSON.stringify(v))}catch{/* session-only */}
    setVal(v)
  }
  return [val, persist]
}

// Each workspace cycle keeps a separate metric preset; legacy layouts retain their keys.
function useCycleNumber(key:string, init:number, workspace:boolean, cycle:CycleId):[number,(v:number)=>void] {
  const [legacy,setLegacy]=usePersisted(key,init)
  const [values,setValues]=useState<Partial<Record<CycleId,number>>>({})
  const storageKey='figui.workspace.'+key+'.'+cycle
  let stored=Number.isFinite(legacy) && legacy>=0?legacy:init
  if(workspace)try{stored=parseProbePreset(localStorage.getItem(storageKey),stored)}catch{/* retain baseline */}
  const value=workspace?(values[cycle]??stored):legacy
  return [value,(v:number)=>{
    if(!workspace){setLegacy(v);return}
    if(!Number.isFinite(v)||v<0)return
    try {localStorage.setItem(storageKey,JSON.stringify(v))}catch{/* session-only */}
    setValues(old=>({...old,[cycle]:v}))
  }]
}
function number(value: number) {
  return Number.isFinite(value) ? Number(value.toFixed(4)) : 0
}

function alarmMessageFromLine(line: string): string | null {
  const activeAlarm = line.match(/^Active alarm:\s*(\d+)\s*(?:\(([^)]+)\))?/i)
  if (activeAlarm) {
    const code = Number(activeAlarm[1])
    return PROBE_ALARM_MESSAGES[code] || activeAlarm[2]?.trim() || formatUi(__uiText("components.ProbePanel.template_coverage.1", "Controller alarm {v0}"), { v0: code })
  }

  const alarmCode = line.match(/^ALARM:(\d+)$/i)
    || line.match(/^<Alarm(?::(\d+))?(?:[|>])/i)
  if (alarmCode) {
    const code = Number(alarmCode[1])
    return PROBE_ALARM_MESSAGES[code] || (Number.isFinite(code) ? formatUi(__uiText("components.ProbePanel.template_coverage.2", "Controller alarm {v0}"), { v0: code }) : __uiText("components.ProbePanel.instruction.22", "Controller alarm"))
  }

  const namedAlarm = line.match(/\[MSG:(?:INFO|ERR):\s*ALARM:\s*(.+?)\]/i)?.[1]?.trim()
  const namedCode = alarmCodeFromName(namedAlarm)
  return (namedCode != null && PROBE_ALARM_MESSAGES[namedCode]) || namedAlarm || null
}

function axisValue(point: ProbePoint, axis: Axis) {
  return point[axis.toLowerCase() as keyof ProbePoint]
}

function moveWord(axis: Axis, side: Side, distance: number) {
  return `${axis}${side === 'negative' ? '-' : ''}${number(distance)}`
}

function ProbeGraphic({
  cycle,
  running,
  held,
  cycleCompleted,
}: {
  cycle: CycleId
  running?: RunningCycle | null
  held?: boolean
  cycleCompleted?: boolean
}) {
  const isZ = cycle === 'z-surface'
  const isBore = cycle === 'bore-center'
  const isRectangle = cycle === 'rectangle-center'
  const centerAxis = cycle === 'x-center' ? 'X' : cycle === 'y-center' ? 'Y' : null
  const side = cycle.includes('negative') ? 'negative' : 'positive'
  const axis = cycle.startsWith('x-') ? 'X' : cycle.startsWith('y-') ? 'Y' : null
  const horizontal = axis === 'X'
  const schematic = probeEdgeGeometry(horizontal,side==='negative')
  const arrowStart=schematic.start+(schematic.face-schematic.start)*.25
  const arrow=horizontal?`M${arrowStart} 60 H${schematic.face}`:`M60 ${arrowStart} V${schematic.face}`
  const edgeProbeX=horizontal?schematic.start:60
  const edgeProbeY=horizontal?60:schematic.start
  const id = cycle.replace(/-/g, '')

  function activeCenterStep() {
    if (!running || running.id !== cycle) return null
    const bothAxes = cycle === 'bore-center' || cycle === 'rectangle-center'
    if (running.phase === 'x-negative') return 1
    if (running.phase === 'x-positive') return 2
    if (running.phase === 'y-negative') return bothAxes ? 3 : 1
    if (running.phase === 'y-positive') return bothAxes ? 4 : 2
    return null
  }

  const currentStep = activeCenterStep()

  function stepState(step: number): ProbeStepState {
    if (cycleCompleted) return 'completed'
    if (currentStep == null) return 'idle'
    if (step < currentStep) return 'completed'
    if (step === currentStep) return 'active'
    return 'pending'
  }

  const TopProbe = ({ x = 60, y = 60 }: { x?: number; y?: number }) => <g>
    <circle cx={x} cy={y} r="10" fill={`url(#probeMetal${id})`} stroke="var(--text-muted)" strokeWidth="1.2" />
    <circle cx={x} cy={y} r="6.5" fill="var(--surface)" stroke="var(--border-strong)" />
    <circle cx={x} cy={y} r="2.7" fill="var(--accent)" />
    <path d={`M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}`}
      stroke="var(--text-dim)" strokeWidth=".7" />
  </g>

  const Datum = ({ x, y, label }: { x: number; y: number; label: string }) => <g>
    <circle cx={x} cy={y} r="3.7" fill="var(--surface)" stroke="var(--ok)" strokeWidth="1.6" />
    <circle cx={x} cy={y} r="1.4" fill="var(--ok)" />
    <text x={x + 5} y={y - 5} fill="var(--ok)" fontSize="8" fontWeight="700">{label}</text>
  </g>

  const SequenceBadge = ({ x, y, value }: { x: number; y: number; value: number }) => {
    const state = stepState(value)
    const color = state === 'completed'
      ? 'var(--ok)'
      : state === 'pending' ? 'var(--text-dim)' : 'var(--accent)'
    const fill = state === 'completed'
      ? 'rgb(var(--ok-rgb) / .16)'
      : state === 'active' ? 'rgb(var(--accent-rgb) / .14)' : 'var(--surface)'
    return <g>
      {state === 'active' && !held && <circle className="probe-step-pulse" cx={x} cy={y} r="9.5" fill="none" stroke="var(--accent)" strokeWidth="1.4" />}
      {state === 'active' && held && <circle cx={x} cy={y} r="9.5" fill="none" stroke="var(--warn)" strokeWidth="1" opacity=".45" />}
      <circle cx={x} cy={y} r="7.5" fill={fill} stroke={color} strokeWidth={state === 'active' ? 2 : 1.4} />
      <text x={x} y={y + 3.5} textAnchor="middle" fill={color} fontSize="10" fontWeight="800">{value}</text>
    </g>
  }

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" role="img" aria-label={formatUi(__uiText("components.ProbePanel.tail_coverage.1", "{v0} probing diagram"), { v0: CYCLES.find(item => item.id === cycle)?.label ?? cycle })}>
      <defs>
        <marker id={`probe-arrow-${cycle}`} markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0 0 L7 3.5 L0 7Z" fill="var(--accent)" />
        </marker>
        <marker id={`axis-x-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5Z" fill="var(--danger)" />
        </marker>
        <marker id={`axis-y-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5Z" fill="var(--ok)" />
        </marker>
        <marker id={`axis-z-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5Z" fill="var(--info)" />
        </marker>
        <linearGradient id={`probeMetal${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--surface)" />
          <stop offset=".48" stopColor="var(--border-strong)" />
          <stop offset="1" stopColor="var(--elevated)" />
        </linearGradient>
        <linearGradient id={`probePart${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--elevated)" />
          <stop offset="1" stopColor="var(--border)" />
        </linearGradient>
        <pattern id={`probeHatch${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill={`url(#probePart${id})`} />
          <path d="M0 0 V6" stroke="var(--border-strong)" strokeWidth="1" opacity=".45" />
        </pattern>
        <filter id={`probeShadow${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity=".22" />
        </filter>
      </defs>
      <rect x="1" y="1" width="118" height="118" rx="8" fill="rgb(var(--accent-rgb) / .035)" stroke="var(--border)" />
      {axis && !centerAxis && <>
        <path d="M12 108 H31" stroke="var(--danger)" strokeWidth="1.2" markerEnd={`url(#axis-x-${id})`} />
        <path d="M12 108 V89" stroke="var(--ok)" strokeWidth="1.2" markerEnd={`url(#axis-y-${id})`} />
        <text x="35" y="111" fill="var(--text-dim)" fontSize="8">X+</text>
        <text x="4" y="84" fill="var(--text-dim)" fontSize="8">Y+</text>
      </>}
      {isZ ? <>
        <path d="M13 84 H107 V104 H13Z" fill={`url(#probeHatch${id})`} stroke="var(--border-strong)" />
        <path d="M13 84 H107" stroke="var(--ok)" strokeWidth="2" />
        <path d="M20 84 L27 77 H100 L93 84Z" fill="rgb(var(--accent-rgb) / .14)" stroke="var(--accent)" strokeWidth="1" />
        <TopProbe x={60} y={35} />
        <path d="M60 45 V81" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 3" markerEnd={`url(#probe-arrow-${cycle})`} />
        <text x="67" y="62" fill="var(--accent)" fontSize="9" fontWeight="800">Z−</text>
        <Datum x={60} y={84} label="Z0" />
        <path d="M101 77 V84 M97 77 H105 M97 84 H105" stroke="var(--text-muted)" strokeWidth=".9" />
        <text x="82" y="73" fill="var(--text-muted)" fontSize="8" fontWeight="700">{__uiText("components.ProbePanel.plate.1", "PLATE")}</text>
      </> : isBore || isRectangle ? <>
        {isBore ? <>
          <circle cx="60" cy="60" r="46" fill={`url(#probeHatch${id})`} stroke="var(--border-strong)" />
          <circle cx="60" cy="60" r="35" fill="var(--surface)" stroke="var(--text-muted)" strokeWidth="1.2" />
        </> : <>
          <rect x="10" y="10" width="100" height="100" rx="4" fill={`url(#probeHatch${id})`} stroke="var(--border-strong)" />
          <rect x="22" y="22" width="76" height="76" rx="3" fill="var(--surface)" stroke="var(--text-muted)" strokeWidth="1.2" />
        </>}
        <path d="M49 60 H27 M71 60 H93 M60 49 V27 M60 71 V93" stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 2" />
        <path d="M27 60 L32 57 V63Z M93 60 L88 57 V63Z M60 27 L57 32 H63Z M60 93 L57 88 H63Z" fill="var(--accent)" />
        <circle cx="60" cy="60" r="15" fill="rgb(var(--accent-rgb) / .07)" stroke="var(--accent)" strokeDasharray="2 2" />
        <TopProbe x={60} y={60} />
        <path d="M48 60 H72 M60 48 V72" stroke="var(--ok)" strokeWidth=".8" />
        <SequenceBadge x={18} y={60} value={1} />
        <SequenceBadge x={102} y={60} value={2} />
        <SequenceBadge x={60} y={18} value={4} />
        <SequenceBadge x={60} y={102} value={3} />
      </> : centerAxis ? <>
        <rect x="10" y="10" width="100" height="100" rx="4" fill={`url(#probeHatch${id})`} stroke="var(--border-strong)" />
        <rect x="22" y="22" width="76" height="76" rx="3" fill="var(--surface)" stroke="var(--text-muted)" strokeWidth="1.2" />
        {centerAxis === 'X'
          ? <><path d="M49 60 H27 M71 60 H93" stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 2" />
            <path d="M27 60 L32 57 V63Z M93 60 L88 57 V63Z" fill="var(--accent)" /></>
          : <><path d="M60 49 V27 M60 71 V93" stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 2" />
            <path d="M60 27 L57 32 H63Z M60 93 L57 88 H63Z" fill="var(--accent)" /></>}
        <TopProbe x={60} y={60} />
        <path d={centerAxis === 'X' ? 'M44 60 H76 M60 52 V68' : 'M52 60 H68 M60 43 V77'} stroke="var(--ok)" strokeWidth=".8" />
        <SequenceBadge x={centerAxis === 'X' ? 29 : 74} y={centerAxis === 'X' ? 48 : 91} value={1} />
        <SequenceBadge x={centerAxis === 'X' ? 91 : 74} y={centerAxis === 'X' ? 48 : 29} value={2} />
      </> : <>
        <path d={horizontal
          ? side === 'negative' ? 'M17 18 H40 V102 H17Z' : 'M80 18 H103 V102 H80Z'
          : side === 'negative' ? 'M18 80 H102 V103 H18Z' : 'M18 17 H102 V40 H18Z'}
          fill={`url(#probeHatch${id})`} stroke="var(--border-strong)" />
        <path d={horizontal
          ? `M${side === 'negative' ? 40 : 80} 18 V102`
          : `M18 ${schematic.face} H102`} stroke="var(--ok)" strokeWidth="1.8" />
        <TopProbe x={edgeProbeX} y={edgeProbeY} />
        <path d={arrow} stroke="var(--accent)" strokeWidth="2.4" strokeDasharray="4 2" markerEnd={`url(#probe-arrow-${cycle})`} />
        <circle cx={horizontal ? schematic.face : 60} cy={horizontal ? 60 : schematic.face}
          r="3.2" fill="var(--surface)" stroke="var(--ok)" strokeWidth="1.5" />
        <text x={horizontal ? (side === 'negative' ? 20 : 85) : 69} y={horizontal ? 55 : (side === 'negative' ? 94 : 32)}
          fill="var(--ok)" fontSize="8.5" fontWeight="700">{axis}0</text>
        <text x={horizontal ? 54 : 72} y={horizontal ? 49 : (side === 'negative' ? 70 : 49)} fill="var(--accent)" fontSize="8" fontWeight="700">
          {axis}{side === 'negative' ? '−' : '+'}
        </text>
      </>}
    </svg>
  )
}

interface ParamRowProps {
  label: string; value: number; onChange: (v: number) => void; unit: string
  min?: number; isTablet?: boolean; workspace?:boolean; onValidityChange?: (label:string,valid:boolean)=>void
}

// Schematic for the edge-center cycle — SIDE VIEW (probe axis horizontal,
// Z vertical), styled after the x-center/y-center graphics: hatched workpiece
// block with ok-green probed faces, the shared TopProbe icon outside each
// face, dashed shafts with solid accent arrowheads, numbered SequenceBadges
// tracking the e1 → e2 progress, and the Z-lift cross-over drawn literally as
// an up → across → down polyline. Corner axis markers match the probe panel
// conventions (Z up, probe axis horizontal).
function EdgeCenterGraphic({
  axis,
  phase,
  held,
  cycleCompleted,
}: {
  axis: 'X' | 'Y'
  phase: string | null
  held?: boolean
  cycleCompleted?: boolean
}) {
  const id = `ec${axis}`
  // Phase → active step badge (1 = edge 1, 2 = edge 2 + cross-over).
  const currentStep = phase
    ? phase === 'e1-fast' || phase === 'e1-slow' ? 1 : 2
    : null

  function stepState(step: number): ProbeStepState {
    if (cycleCompleted) return 'completed'
    if (currentStep == null) return 'idle'
    if (step < currentStep) return 'completed'
    if (step === currentStep) return 'active'
    return 'pending'
  }

  // Both axes share one side-view layout: horizontal = probe axis (X or Y),
  // vertical = Z. Workpiece block (36,52)-(84,100); probes at probing height
  // y=76 outside the two faces; cross-over lane at y=40 (12 above the block).
  const probeY = 76
  // Dashed shafts + solid triangle heads, mirroring the x-center arrows; the
  // head apex stops 2 units short of each face.
  const shafts = 'M28 76 H31 M92 76 H89'
  const heads = 'M34 76 L29 73 V79Z M86 76 L91 73 V79Z'
  // Z-lift cross-over: lift, traverse over the block, descend to probing
  // height — one arrowhead at the landing end.
  const xover = 'M16 62 V40 H104 V62'

  const TopProbe = ({ x, y }: { x: number; y: number }) => <g>
    <circle cx={x} cy={y} r="10" fill={`url(#probeMetal${id})`} stroke="var(--text-muted)" strokeWidth="1.2" />
    <circle cx={x} cy={y} r="6.5" fill="var(--surface)" stroke="var(--border-strong)" />
    <circle cx={x} cy={y} r="2.7" fill="var(--accent)" />
    <path d={`M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}`}
      stroke="var(--text-dim)" strokeWidth=".7" />
  </g>

  const SequenceBadge = ({ x, y, value }: { x: number; y: number; value: number }) => {
    const state = stepState(value)
    const color = state === 'completed'
      ? 'var(--ok)'
      : state === 'pending' ? 'var(--text-dim)' : 'var(--accent)'
    const fill = state === 'completed'
      ? 'rgb(var(--ok-rgb) / .16)'
      : state === 'active' ? 'rgb(var(--accent-rgb) / .14)' : 'var(--surface)'
    return <g>
      {state === 'active' && !held && <circle className="probe-step-pulse" cx={x} cy={y} r="9.5" fill="none" stroke="var(--accent)" strokeWidth="1.4" />}
      {state === 'active' && held && <circle cx={x} cy={y} r="9.5" fill="none" stroke="var(--warn)" strokeWidth="1" opacity=".45" />}
      <circle cx={x} cy={y} r="7.5" fill={fill} stroke={color} strokeWidth={state === 'active' ? 2 : 1.4} />
      <text x={x} y={y + 3.5} textAnchor="middle" fill={color} fontSize="10" fontWeight="800">{value}</text>
    </g>
  }

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" role="img" aria-label={formatUi(__uiText("components.ProbePanel.dynamic.1", "Edge-center {v0} diagram (side view)"), { v0: axis })}>
      <defs>
        <marker id={`ecXover-${id}`} markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
          <path d="M0 0 L6 3 L0 6Z" fill="var(--text-dim)" />
        </marker>
        <marker id={`ecAxisX-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5Z" fill="var(--danger)" />
        </marker>
        <marker id={`ecAxisY-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5Z" fill="var(--ok)" />
        </marker>
        <marker id={`ecAxisZ-${id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5Z" fill="var(--info)" />
        </marker>
        <linearGradient id={`probeMetal${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--surface)" />
          <stop offset=".48" stopColor="var(--border-strong)" />
          <stop offset="1" stopColor="var(--elevated)" />
        </linearGradient>
        <linearGradient id={`probePart${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--elevated)" />
          <stop offset="1" stopColor="var(--border)" />
        </linearGradient>
        <pattern id={`probeHatch${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill={`url(#probePart${id})`} />
          <path d="M0 0 V6" stroke="var(--border-strong)" strokeWidth="1" opacity=".45" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="118" height="118" rx="8" fill="rgb(var(--accent-rgb) / .035)" stroke="var(--border)" />

      {/* Z-lift caption + cross-over polyline above the block. */}
      <text x="60" y="16" textAnchor="middle" fill="var(--text-dim)" fontSize="7" fontWeight="700">{__uiText("components.ProbePanel.z_lift.1", "Z LIFT")}</text>
      <path d={xover} stroke="var(--text-dim)" strokeWidth="1.2" strokeDasharray="3 3" markerEnd={`url(#ecXover-${id})`} />

      {/* Workpiece block: hatch = material; ok-green lines mark the two probed faces. */}
      <rect x="36" y="52" width="48" height="48" fill={`url(#probeHatch${id})`} stroke="var(--border-strong)" />
      <path d="M36 52 V100 M84 52 V100" stroke="var(--ok)" strokeWidth="1.8" />

      {/* Midpoint datum: halo + cross (as the bore-center center mark) with the
          {axis}0 label, matching the single-edge zero labels. */}
      <circle cx="60" cy={probeY} r="9" fill="var(--surface)" />
      <path d={`M53 ${probeY} H67 M60 ${probeY - 7} V${probeY + 7}`} stroke={cycleCompleted ? 'var(--ok)' : 'var(--accent)'} strokeWidth=".8" />
      <text x="67" y={probeY - 7} fill="var(--ok)" fontSize="8.5" fontWeight="700">{axis}0</text>

      {/* Probes outside both faces + probe-direction arrows. */}
      <path d={shafts} stroke="var(--accent)" strokeWidth="2" strokeDasharray="3 2" />
      <path d={heads} fill="var(--accent)" />
      <TopProbe x={16} y={probeY} />
      <TopProbe x={104} y={probeY} />

      {/* Step badges flanking the Z LIFT caption, above the cross-over lane. */}
      <SequenceBadge x={28} y={28} value={1} />
      <SequenceBadge x={92} y={28} value={2} />

      {/* Start caption centered beneath the block. */}
      <text x="60" y="110" textAnchor="middle" fill="var(--text-dim)" fontSize="7" fontWeight="700">−{axis} {__uiText("components.ProbePanel.coverage.1", "START")}</text>

      {/* Corner axis markers (side view): probe axis horizontal, Z vertical. */}
      <path d="M12 112 H26" stroke={axis === 'X' ? 'var(--danger)' : 'var(--ok)'} strokeWidth="1.2" markerEnd={`url(#ecAxis${axis}-${id})`} />
      <path d="M12 112 V98" stroke="var(--info)" strokeWidth="1.2" markerEnd={`url(#ecAxisZ-${id})`} />
      <text x="30" y="115" fill="var(--text-dim)" fontSize="8">{axis}+</text>
      <text x="2" y="95" fill="var(--text-dim)" fontSize="8">Z+</text>
    </svg>
  )
}

function ParamRow({ label, value, onChange, unit, min = 0, isTablet, workspace = false, onValidityChange }: ParamRowProps) {
  const [draftValue, setDraftValue] = useState(() => String(value))

  useEffect(() => {
    setDraftValue(String(value))
  }, [value])

  const parse = (text:string) => { const v = parseDecimalInput(text); return v != null && v >= min ? v : null }
  function commitValue() {
    const parsed = parse(draftValue)
    if (parsed != null) onChange(parsed)
    else if (!workspace) setDraftValue(String(value))
  }
  if(workspace) return <label className="ds-probe-field">
    <span>{label}<small>{unit}</small></span>
    <input type="text" inputMode="decimal" aria-label={label} aria-invalid={parse(draftValue) == null} value={draftValue}
      onChange={e=>{ const text=e.target.value; setDraftValue(text); onValidityChange?.(label,parse(text)!=null) }}
      onBlur={commitValue} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur()}}/>
  </label>

  return (
    <div className="flex items-center justify-between gap-3">
      <span className={`text-text-muted font-semibold shrink-0 ${isTablet ? 'text-lg' : 'text-sm'}`}>{label}</span>
      <span className="flex items-center gap-1.5">
        <input type="text" inputMode="decimal" aria-label={label} value={draftValue}
          onChange={e => setDraftValue(e.target.value)} onBlur={commitValue}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
          className={`input-field font-mono text-right ${isTablet ? 'w-36 py-2 text-xl' : 'w-28 py-1 text-base'}`} />
        <span className={`text-text-dim shrink-0 ${isTablet ? 'text-lg w-20' : 'text-sm w-14'}`}>{unit}</span>
      </span>
    </div>
  )
}

function toDisplayInput(value: number, units: 'mm' | 'in', decimals: number) {
  return Number(mmToDisplay(value, units).toFixed(decimals))
}

export function ProbePanel({ isTablet, embedded = false, workspace = false, preferZ = false, onPreferredCycleHandled, onCycleActiveChange }: { isTablet?: boolean; embedded?: boolean; workspace?: boolean; preferZ?: boolean; onPreferredCycleHandled?:()=>void; onCycleActiveChange?: (active: boolean) => void }) {
  const reportedHasProbe = useMachineStore(s => s.controllerSettings.hasProbe)
  const reportedHasToolsetter = useMachineStore(s => s.controllerSettings.hasToolsetter)
  const hasManualATC = useMachineStore(s => s.controllerSettings.hasManualATC === true)
  const hasProbingInput = reportedHasProbe === true || reportedHasToolsetter === true
  const toolsetterOnly = reportedHasProbe !== true && reportedHasToolsetter === true
  const [open, setOpen] = useState(embedded)
  const [storedCycle, setSelected] = usePersisted<CycleId>('probe.cycle', 'z-surface')
  const selected=CYCLES.some(c=>c.id===storedCycle)?storedCycle:'z-surface'
  const [running, setRunning] = useState<RunningCycle | null>(null)
  const [probeHeld, setProbeHeld] = useState(false)
  const [invalidFields, setInvalidFields] = useState<string[]>([])
  const onValidityChange = (label:string,valid:boolean) => setInvalidFields(prev=> valid ? prev.filter(x=>x!==label) : prev.includes(label) ? prev : [...prev,label])
  const [completedCycle, setCompletedCycle] = useState<CycleId | null>(null)
  const [contact,setContact]=useState<ProbePoint|null>(null)
  const runningRef = useRef<RunningCycle | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timeoutDurationRef = useRef(90_000)
  const backgroundPausedRef = useRef(false)
  const [message, setMessage] = useState(() => CYCLE_INSTRUCTIONS[selected])
  const [probeFeed, setProbeFeed] = useCycleNumber('probe.feed', 100, workspace, selected)
  const [maxTravel, setMaxTravel] = useCycleNumber('probe.travel', 50, workspace, selected)
  const [retract, setRetract] = useCycleNumber('probe.retract', 3, workspace, selected)
  const [plateThick, setPlateThick] = useCycleNumber('probe.plate', 0, workspace, selected)
  const [probeDiameter, setProbeDiameter] = useCycleNumber('probe.diameter', 4, workspace, selected)
  // Edge-center probing parameters (persisted in mm)
  const [edgeWorkSize, setEdgeWorkSize] = useCycleNumber('probe.edgeWorkSize', 50, workspace, selected)
  const [edgeZLift, setEdgeZLift] = useCycleNumber('probe.edgeZLift', 5, workspace, selected)
  const [slowFeed, setSlowFeed] = useCycleNumber('probe.slowFeed', 20, workspace, selected)
  const status = useMachineStore(s => s.status)
  const units = useMachineStore(s => s.units)
  const connected = useMachineStore(s => s.connected)
  useEffect(()=>setInvalidFields([]),[units])
  const resetToolReference = useManualAtcStore(s => s.resetReference)
  const completeReferenceSetup = useManualAtcStore(s => s.completeReferenceSetup)
  const statusReceived = useMachineStore(s=>s.statusReceived)
  const resetting = useMachineStore(s=>s.controllerResetPending)
  const tracked = useGCodeStore(s=>!!s.trackedJob)
  const senderBusy = useGCodeSenderStore(s=>['streaming','paused','draining'].includes(s.phase))
  const atcBusy = useManualAtcStore(s=>s.phase !== 'idle')
  const startupPending = useMachineStore(s=>s.startupPending)
  const canProbe = hasProbingInput && connected && (!workspace || !startupPending) && status.state === 'Idle' && (!workspace || workspaceMotionPermissions({connected,statusReceived,state:status.state,
    resetting,starting:false,jobTracked:tracked,senderBusy,atcBusy,sdFilename:status.sdFilename}).position)


  function updateRun(next: RunningCycle | null) {
    runningRef.current = next
    setRunning(next)
    onCycleActiveChange?.(next !== null)
    if (!next) setProbeHeld(false)
  }

  function selectCycle(cycle: CycleId) {
    if (runningRef.current || (toolsetterOnly && cycle !== 'z-surface')) return
    setSelected(cycle)
    setInvalidFields([])
    setCompletedCycle(null)
    setContact(null)
    setMessage(CYCLE_INSTRUCTIONS[cycle])
  }

  useEffect(()=>{if(preferZ && !runningRef.current){selectCycle('z-surface');onPreferredCycleHandled?.()}},[preferZ])

  useEffect(() => {
    if (toolsetterOnly && selected !== 'z-surface' && !runningRef.current) {
      selectCycle('z-surface')
    }
  }, [toolsetterOnly, selected])

  function pauseBackgroundTraffic() {
    if (backgroundPausedRef.current) return
    backgroundPausedRef.current = true
    suspendBackgroundTraffic()
  }

  function restoreBackgroundTraffic() {
    if (!backgroundPausedRef.current) return
    backgroundPausedRef.current = false
    resumeBackgroundTraffic()
  }

  function armTimeout(ms = 90_000) {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutDurationRef.current = ms
    timeoutRef.current = setTimeout(() => {
      restoreBackgroundTraffic()
      updateRun(null)
      setMessage(__uiText("components.ProbePanel.notice.1", "No probe contact report received. Check the probe and controller state."))
    }, ms)
  }

  function probe(axis: Axis, side: Side, distance = maxTravel) {
    sendRaw(`G21 G91 G38.2 F${number(probeFeed)} ${moveWord(axis, side, distance)}`)
    armTimeout()
  }

  // Edge-center: the guarded descent has ended — send the edge-2 fast
  // probe toward −axis and advance to the e2-fast phase.
  function beginEdge2Probe(axis: Axis) {
    sendRaw(`G21 G91 G38.2 F${number(probeFeed)} ${moveWord(axis, 'negative', maxTravel)}`)
    updateRun({ ...runningRef.current!, phase: 'e2-fast' })
    setMessage(formatUi(__uiText("components.ProbePanel.alert_coverage.1", "Edge 2/2 — probing {v0}−…"), { v0: axis }))
    armTimeout()
  }

  function finish(messageText: string, markCycleCompleted = false) {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = null
    if (markCycleCompleted && runningRef.current) setCompletedCycle(runningRef.current.id)
    restoreBackgroundTraffic()
    updateRun(null)
    setMessage(messageText)
  }

  function finishAxisCenter(axis: Axis, first: number, second: number, continueWithY: boolean) {
    const midpoint = number((first + second) / 2)
    sendRaw(`G21 G91 G0 ${moveWord(axis, 'negative', retract)}`)
    sendRaw(`G90 G53 G0 ${axis}${midpoint}`)
    sendRaw(`G10 L20 P0 ${axis}0`)
    if (continueWithY) {
      const next = { id: runningRef.current!.id, phase: 'y-negative' }
      updateRun(next)
      setMessage(__uiText("components.ProbePanel.notice.2", "Points 1–2 complete. Point 3/4 — probing Y−…"))
      probe('Y', 'negative')
    } else {
      sendRaw('G90')
      const featureCenter = runningRef.current?.id === 'bore-center' || runningRef.current?.id === 'rectangle-center'
      finish(workspace ? __uiText('components.ProbePanel.contact_center.1','Center contacts reported. Position and offset commands sent; verify the resulting work zero.') : featureCenter
        ? __uiText("components.ProbePanel.late_coverage.1", "Feature center found and X/Y work zero set.")
        : `${axis} center found and ${axis} work zero set.`, true)
    }
  }

  useEffect(() => onLine(line => {
    const active = runningRef.current
    if (!active) return

    const alarmMessage = alarmMessageFromLine(line)
    if (alarmMessage) {
      finish(formatUi(__uiText("components.ProbePanel.template_coverage.3", "Probe cycle stopped — {v0}."), { v0: alarmMessage }))
      return
    }

    const commandError = line.match(/^error:(\d+)$/i)
    if (commandError) {
      finish(formatUi(__uiText("components.ProbePanel.template_coverage.4", "Probe command rejected by the controller (error {v0})."), { v0: commandError[1] }))
      return
    }

    // No-contact G38.3 report ([PRB:…:0]) — parseProbePoint only parses
    // contact reports, so handle it before the early-return below.
    const ecNoContact = active.id.match(/^edge-center-([xy])$/)
    if (ecNoContact && active.phase === 'descend' && /^\[PRB:[^:\]]*:0\]$/i.test(line)) {
      beginEdge2Probe(ecNoContact[1].toUpperCase() as Axis)
      return
    }

    // Edge-center zeroing: count down the queued-move acks, then send the
    // work-zero command last and only declare success on its own ack. An
    // error or alarm for any of these is caught by the handlers above.
    if (ecNoContact && (active.phase === 'zeroing' || active.phase === 'zeroed')) {
      if (!/^ok$/i.test(line)) return
      const axis = ecNoContact[1].toUpperCase() as Axis
      if (active.phase === 'zeroing') {
        const oks = (active.oks ?? 1) - 1
        if (oks > 0) { updateRun({ ...active, oks }); armTimeout(); return }
        sendRaw(`G10 L20 P0 ${axis}0`)
        updateRun({ ...active, phase: 'zeroed' })
        armTimeout()
        return
      }
      finish(`${axis} center found and ${axis} work zero set.`, true)
      return
    }

    const point = parseProbePoint(line)
    if (!point) return
    if(workspace)setContact(point)
    const radius = probeDiameter / 2

    if (active.id === 'z-surface') {
      sendRaw(`G10 L20 P0 Z${number(plateThick)}`)
      sendRaw(`G21 G91 G0 Z${number(retract)}`)
      sendRaw('G90')
      const referenceRegistered = !hasManualATC || completeReferenceSetup()
      finish(workspace ? __uiText('components.ProbePanel.contact_z.1','Z contact reported. Offset and retract commands sent; verify the resulting work zero.') : hasManualATC && referenceRegistered
        ? 'Z surface captured and the installed tool is now the tool-change reference.'
        : hasManualATC
          ? 'Z surface captured, but the tool-change reference could not be registered.'
          : 'Z surface captured and work offset updated.')
      return
    }

    const edgeMatch = active.id.match(/^([xy])-(negative|positive)$/)
    if (edgeMatch) {
      const axis = edgeMatch[1].toUpperCase() as Axis
      const side = edgeMatch[2] as Side
      const compensatedCoordinate = side === 'negative' ? radius : -radius
      sendRaw(`G10 L20 P0 ${axis}${number(compensatedCoordinate)}`)
      sendRaw(`G21 G91 G0 ${moveWord(axis, side === 'negative' ? 'positive' : 'negative', retract)}`)
      sendRaw('G90')
      finish(workspace ? __uiText('components.ProbePanel.contact_edge.1','Edge contact reported. Compensation and retract commands sent; verify work zero.') : formatUi(__uiText("components.ProbePanel.template_coverage.5", "{v0}{v1} edge captured with probe-radius compensation."), { v0: axis, v1: side === 'negative' ? '−' : '+' }))
      return
    }

    const ecMatch = active.id.match(/^edge-center-([xy])$/)
    if (ecMatch) {
      const axis = ecMatch[1].toUpperCase() as Axis
      const value = axisValue(point, axis)
      if (active.phase === 'e1-fast' || active.phase === 'e2-fast') {
        // Fast hit — back off and re-probe slowly for precision.
        const away: Side = active.phase === 'e1-fast' ? 'negative' : 'positive'
        sendRaw(`G21 G91 G0 ${moveWord(axis, away, retract)}`)
        sendRaw(`G21 G91 G38.2 F${number(slowFeed)} ${moveWord(axis, active.phase === 'e1-fast' ? 'positive' : 'negative', retract * 2)}`)
        updateRun({ ...active, phase: active.phase === 'e1-fast' ? 'e1-slow' : 'e2-slow' })
        armTimeout()
        return
      }
      if (active.phase === 'e1-slow') {
        // Edge 1 captured — clear the tip, lift, cross over, descend.
        sendRaw('G4 P0.15')
        sendRaw(`G21 G91 G0 ${moveWord(axis, 'negative', retract)}`)
        sendRaw(`G21 G91 G0 Z${number(edgeZLift)}`)
        // Opposite contact positions are one work width plus one probe
        // diameter apart; leave a retract of clearance beyond each face.
        sendRaw(`G21 G91 G0 ${axis}${number(edgeWorkSize + probeDiameter + retract * 2)}`)
        // One guarded descent for the full lift distance: a rapid drop would
        // strike a higher far-side surface before the probe move can stop.
        sendRaw(`G21 G91 G38.3 F${number(slowFeed)} Z${number(-edgeZLift)}`)
        updateRun({ ...active, phase: 'descend', first: value })
        setMessage(__uiText("components.ProbePanel.notice.3", "Edge 1 captured. Crossing over — descending to edge 2…"))
        // The guarded descent runs the full lift at slow feed, which can
        // exceed the default window (e.g. 40 mm at 20 mm/min = 120 s).
        armTimeout(90_000 + (edgeZLift / slowFeed) * 60_000)
        return
      }
      if (active.phase === 'descend') {
        // Only the no-contact (:0) report advances the cycle (handled above);
        // parseProbePoint only parses contact reports, so reaching here means
        // the guarded G38.3 descent hit an obstruction before probing height.
        // Continuing from this Z would probe edge 2 from an invalid position.
        sendRaw('G90')
        finish(__uiText("components.ProbePanel.late_coverage.2", "Edge-center crossing blocked — the guided descent contacted an obstruction before reaching probing height. Clear the cross-over path and retry."))
        return
      }
      if (active.phase === 'e2-slow') {
        // Both edges captured — lift clear, move to the midpoint, then zero
        // as the final observed command (G4, retract, lift, G90, G53 move).
        sendRaw('G4 P0.15')
        sendRaw(`G21 G91 G0 ${moveWord(axis, 'positive', retract)}`)
        sendRaw(`G21 G91 G0 Z${number(edgeZLift)}`)
        sendRaw('G90')
        if (active.first == null) { finish('Edge-center cycle lost the first edge position — aborted.'); return }
        const midpoint = number((active.first + value) / 2)
        sendRaw(`G90 G53 G0 ${axis}${midpoint}`)
        // 6 acks before the G10: the slow probe's own ok (sent after its
        // PRB report) plus G4, retract, Z lift, G90 and the G53 move.
        updateRun({ ...active, phase: 'zeroing', oks: 6 })
        setMessage(formatUi(__uiText("components.ProbePanel.alert_coverage.2", "Both {v0} edges captured — moving to the midpoint…"), { v0: axis }))
        armTimeout()
        return
      }
      finish('Edge-center cycle in an unexpected phase — aborted.')
      return
    }

    const axis = active.phase.startsWith('x-') ? 'X' : 'Y'
    if (active.phase.endsWith('negative')) {
      const first = axisValue(point, axis)
      sendRaw(`G21 G91 G0 ${moveWord(axis, 'positive', retract)}`)
      const next = { ...active, phase: `${axis.toLowerCase()}-positive`, first }
      updateRun(next)
      const bothAxes = active.id === 'bore-center' || active.id === 'rectangle-center'
      const pointNumber = axis === 'Y' && bothAxes ? 4 : 2
      const total = bothAxes ? 4 : 2
      setMessage(formatUi(__uiText("components.ProbePanel.alert_coverage.3", "Point {v0} complete. Point {v1}/{v2} — probing {v3}+…"), { v0: pointNumber - 1, v1: pointNumber, v2: total, v3: axis }))
      probe(axis, 'positive', maxTravel * 2)
      return
    }

    const second = axisValue(point, axis)
    const bothAxes = active.id === 'bore-center' || active.id === 'rectangle-center'
    finishAxisCenter(axis, active.first!, second, bothAxes && axis === 'X')
  }), [workspace, completeReferenceSetup, hasManualATC, maxTravel, edgeWorkSize, edgeZLift, slowFeed, plateThick, probeDiameter, probeFeed, retract])

  useEffect(() => onSoftReset(() => {
    if (!runningRef.current) return
    finish(__uiText("components.ProbePanel.late_coverage.3", "Probe cycle aborted by controller reset."))
  }), [])

  useEffect(() => {
    if (!runningRef.current || status.state !== 'Alarm') return
    const alarmMessage = (status.alarmCode != null ? PROBE_ALARM_MESSAGES[status.alarmCode] : undefined)
      || status.alarmName
      || __uiText("components.ProbePanel.instruction.23", "Controller alarm")
    finish(formatUi(__uiText("components.ProbePanel.template_coverage.6", "Probe cycle stopped — {v0}."), { v0: alarmMessage }))
  }, [status.state, status.alarmCode, status.alarmName])

  useEffect(() => {
    if (connected || !runningRef.current) return
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = null
    restoreBackgroundTraffic()
    updateRun(null)
    setMessage(__uiText("components.ProbePanel.notice.4", "Probe cycle interrupted because the controller disconnected."))
  }, [connected])

  useEffect(() => () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    if (backgroundPausedRef.current) {
      backgroundPausedRef.current = false
      resumeBackgroundTraffic()
    }
  }, [])

  function runProbe() {
    if (workspace && invalidFields.length) { setMessage(__uiText('components.ProbePanel.workspace_invalid.1','Correct the highlighted parameters before probing.')); return }
    if (workspace && useMachineStore.getState().status.pinState.includes('P')) { setMessage(__uiText('components.ProbePanel.workspace_clear_input.1','Release the probe input before starting.')); return }
    const machine=useMachineStore.getState()
    if (!probeCycleSupported(machine.controllerSettings, selected) || (workspace && machine.startupPending)) return
    if (workspace && !workspaceMotionPermissions({connected:machine.connected,statusReceived:machine.statusReceived,state:machine.status.state,resetting:machine.controllerResetPending,starting:false,jobTracked:!!useGCodeStore.getState().trackedJob,senderBusy:['streaming','paused','draining'].includes(useGCodeSenderStore.getState().phase),atcBusy:useManualAtcStore.getState().phase!=='idle',sdFilename:machine.status.sdFilename}).position) return
    if (!canProbe || running || (toolsetterOnly && selected !== 'z-surface')
      || probeFeed <= 0 || maxTravel <= 0 || retract <= 0) return
    setCompletedCycle(null)
    setContact(null)
    if (selected === 'z-surface' && hasManualATC && !resetToolReference()) {
      setMessage(__uiText("components.ProbePanel.notice.5", "Could not reset the tool-change reference before probing."))
      return
    }
    // The slow precision pass must not run faster than the seek pass.
    if (isEdgeCenter && slowFeed > probeFeed) {
      setMessage(__uiText("components.ProbePanel.notice.6", "Slow feed must not exceed the probe feed — the precision pass must stay the slower pass."))
      return
    }
    if (isEdgeCenter) {
      if (edgeWorkSize <= 0 || edgeZLift <= 0 || slowFeed <= 0) {
        setMessage(__uiText("components.ProbePanel.notice.7", "Work size, Z lift and slow feed must be positive."))
        return
      }
      if (retract * 2 > maxTravel) {
        setMessage(__uiText("components.ProbePanel.notice.8", "Retract must be at most half of max travel so the slow pass can reach the surface."))
        return
      }
    }
    pauseBackgroundTraffic()
    const edge = selected.match(/^([xy])-(negative|positive)$/)
    if (selected === 'z-surface') {
      updateRun({ id: selected, phase: 'z-negative' })
      setMessage(__uiText("components.ProbePanel.notice.9", "Probing Z− toward the work surface…"))
      probe('Z', 'negative')
    } else if (isEdgeCenter) {
      const axis: Axis = selected === 'edge-center-y' ? 'Y' : 'X'
      updateRun({ id: selected, phase: 'e1-fast' })
      setMessage(formatUi(__uiText("components.ProbePanel.alert_coverage.4", "Edge 1/2 — probing {v0}+…"), { v0: axis }))
      probe(axis, 'positive')
    } else if (edge) {
      const axis = edge[1].toUpperCase() as Axis
      const side = edge[2] as Side
      updateRun({ id: selected, phase: `${axis.toLowerCase()}-${side}` })
      setMessage(formatUi(__uiText("components.ProbePanel.alert_coverage.5", "Probing {v0}{v1}…"), { v0: axis, v1: side === 'negative' ? '−' : '+' }))
      probe(axis, side)
    } else {
      const axis: Axis = selected === 'y-center' ? 'Y' : 'X'
      const total = selected === 'bore-center' || selected === 'rectangle-center' ? 4 : 2
      updateRun({ id: selected, phase: `${axis.toLowerCase()}-negative` })
      setMessage(formatUi(__uiText("components.ProbePanel.alert_coverage.6", "Point 1/{v0} — probing {v1}−…"), { v0: total, v1: axis }))
      probe(axis, 'negative')
    }
  }

  function holdProbe() {
    sendRealtime(0x21)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = null
    restoreBackgroundTraffic()
    setProbeHeld(true)
  }

  function resumeProbe() {
    if (!runningRef.current) return
    pauseBackgroundTraffic()
    sendRealtime(0x7e)
    setProbeHeld(false)
    armTimeout(timeoutDurationRef.current)
  }

  function abortProbe() {
    if (!runningRef.current) return
    if (!confirm(__uiText("components.ProbePanel.notice.10", "Abort probing and reset the controller? Machine position may be lost."))) return
    sendRealtime(0x18)
  }

  const selectedCycle = CYCLES.find(c => c.id === selected)!
  const family=PROBE_FAMILIES.find(f=>(f.cycles as readonly CycleId[]).includes(selected))!
  const familyChoices=family.cycles as readonly CycleId[]
  const isEdgeCenter = selected === 'edge-center-x' || selected === 'edge-center-y'
  const usesDiameter = selected !== 'z-surface'
  const selectedCycleUnavailable = toolsetterOnly && selected !== 'z-surface'
  const canRunSelectedCycle = canProbe && !selectedCycleUnavailable && (!workspace || invalidFields.length===0 && !status.pinState.includes('P'))

  if (!hasProbingInput && !workspace && !running) return null

  const graphic = <div className={workspace ? 'ds-probe-graphic' : `mx-auto w-full ${isTablet ? 'h-[220px] max-w-[220px]' : 'h-[220px] max-w-[220px] sm:h-[150px] sm:max-w-[150px]'}`}>
            {isEdgeCenter ? (
              <EdgeCenterGraphic
                axis={selected === 'edge-center-x' ? 'X' : 'Y'}
                phase={running && running.id === selected ? running.phase : null}
                held={probeHeld}
                cycleCompleted={completedCycle === selected}
              />
            ) : (
              <ProbeGraphic
                cycle={selected}
                running={running}
                held={probeHeld}
                cycleCompleted={completedCycle === selected}
              />
            )}
            {workspace && <div className="ds-probe-dimension">
              {isEdgeCenter ? <><span>{__uiText('components.ProbePanel.work_size_fig09.1','Work size')} <b>{toDisplayInput(edgeWorkSize,units,3)} {units}</b></span><span>{__uiText('components.ProbePanel.lift_fig09.1','Z lift')} <b>{toDisplayInput(edgeZLift,units,3)} {units}</b></span></> : <span>{usesDiameter ? __uiText('components.ProbePanel.diameter_fig09.1','Probe diameter') : __uiText('components.ProbePanel.plate_fig09.1','Plate')} <b>{toDisplayInput(usesDiameter?probeDiameter:plateThick,units,3)} {units}</b></span>}
              <span>{__uiText('components.ProbePanel.max_travel_fig09.1','Travel limit')} <b>{toDisplayInput(maxTravel,units,3)} {units}</b></span>
            </div>}
          </div>
  const fields = <fieldset key={workspace ? selected+units : 'params'} disabled={!!running} className={workspace ? 'ds-probe-fields' : `rounded-md border border-border bg-elevated/30 p-3 ${isTablet ? 'space-y-4' : 'space-y-2'}`}>
            <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.1", "Probe feed")} value={toDisplayInput(probeFeed, units, units === 'in' ? 2 : 0)}
              onChange={v => setProbeFeed(displayToMm(v, units))} unit={feedUnitLabel(units)} min={units === 'in' ? .1 : 1} />
            <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.2", "Max travel")} value={toDisplayInput(maxTravel, units, units === 'in' ? 3 : 1)}
              onChange={v => setMaxTravel(displayToMm(v, units))} unit={linearUnitLabel(units)} min={units === 'in' ? .1 : 1} />
            <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.3", "Retract")} value={toDisplayInput(retract, units, units === 'in' ? 4 : 2)}
              onChange={v => setRetract(displayToMm(v, units))} unit={linearUnitLabel(units)} min={units === 'in' ? .01 : .5} />
            {usesDiameter && <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.4", "Probe diameter")} value={toDisplayInput(probeDiameter, units, units === 'in' ? 4 : 2)}
              onChange={v => setProbeDiameter(displayToMm(v, units))} unit={linearUnitLabel(units)} min={0} />}
            {selected === 'z-surface' && <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.5", "Plate thickness")} value={toDisplayInput(plateThick, units, units === 'in' ? 4 : 2)}
              onChange={v => setPlateThick(displayToMm(v, units))} unit={linearUnitLabel(units)} min={0} />}
            {isEdgeCenter && <>
              <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.6", "Work size")} value={toDisplayInput(edgeWorkSize, units, units === 'in' ? 3 : 1)}
                onChange={v => setEdgeWorkSize(displayToMm(v, units))} unit={linearUnitLabel(units)} min={units === 'in' ? .1 : 1} />
              <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.7", "Z lift")} value={toDisplayInput(edgeZLift, units, units === 'in' ? 4 : 2)}
                onChange={v => setEdgeZLift(displayToMm(v, units))} unit={linearUnitLabel(units)} min={units === 'in' ? .01 : .5} />
              <ParamRow isTablet={isTablet} workspace={workspace} onValidityChange={onValidityChange} label={__uiText("components.ProbePanel.prop_label.8", "Slow feed")} value={toDisplayInput(slowFeed, units, units === 'in' ? 2 : 0)}
                onChange={v => setSlowFeed(displayToMm(v, units))} unit={feedUnitLabel(units)} min={units === 'in' ? .1 : 1} />
            </>}
          </fieldset>
  const result = <div className={`flex items-center gap-3 rounded-md border px-3 py-2 ${running ? 'border-warn/40 bg-warn/5 text-warn' : 'border-border bg-elevated/20 text-text-muted'}`}>
          {running ? <CircleDot className="shrink-0" size={18} /> : <Crosshair className="shrink-0" size={18} />}
          <span className={`${isTablet ? 'text-xl' : 'text-base'} flex-1`}>{workspace && !running && startupPending ? __uiText('components.ProbePanel.checking_config.1','Checking controller probe configuration…') : workspace && !running && !hasProbingInput ? __uiText('components.ProbePanel.config_missing.1','No probe or toolsetter pin confirmed. Check Settings → Machine Config → Probe. Cycle preview only.') : workspace && invalidFields.length ? __uiText('components.ProbePanel.workspace_invalid.1.fig08_2','Correct the highlighted parameters before probing.') : workspace && !running && statusReceived && status.pinState.includes('P') ? __uiText('components.ProbePanel.workspace_clear_input.2','Release the probe input before starting.') : message}{workspace && contact && <small className="ds-probe-contact">{__uiText('components.ProbePanel.last_contact.1','Last reported contact')}: X {toDisplayInput(contact.x,units,3)} · Y {toDisplayInput(contact.y,units,3)} · Z {toDisplayInput(contact.z,units,3)} {units}</small>}</span>
        </div>
  const actions = <div className="flex gap-2">
          <button className={`btn flex-1 justify-center font-semibold gap-2 ${isTablet ? 'h-16 text-xl' : 'h-11 text-base'} ${canRunSelectedCycle && !running ? 'btn-warn' : 'btn-ghost'}`}
            onClick={runProbe} disabled={!canRunSelectedCycle || !!running}>
            <Target size={isTablet ? 22 : 17} />
            {running ? probeHeld ? __uiText("components.ProbePanel.cycle_held.1", "Cycle held") : __uiText("components.ProbePanel.cycle_active.1", "Cycle active") : workspace && connected && startupPending ? __uiText('components.ProbePanel.checking_config.2','Checking configuration') : workspace && connected && !hasProbingInput ? __uiText('components.ProbePanel.no_input.1','Probe input required') : workspace && invalidFields.length ? __uiText('components.ProbePanel.workspace_parameters.1','Check parameters') : selectedCycleUnavailable ? __uiText("components.ProbePanel.general_probe_required.1", "General probe required") : canProbe ? formatUi(__uiText("components.ProbePanel.dynamic.2", "Run {v0}"), { v0: selectedCycle.label }) : connected ? __uiText("components.ProbePanel.machine_not_idle.1", "Machine not Idle") : __uiText("components.ProbePanel.controller_offline.1", "Controller offline")}
          </button>
          {running && !probeHeld && <button
            className={`btn btn-danger justify-center gap-2 ${isTablet ? 'h-16 px-6 text-xl' : 'h-11 px-4'}`}
            onClick={holdProbe}>
            <Pause size={isTablet ? 22 : 17} /> {__uiText("components.ProbePanel.feed_hold.1", "Feed hold")}
          </button>}
          {running && probeHeld && <>
            <button className={`btn btn-ok justify-center gap-2 ${isTablet ? 'h-16 px-6 text-xl' : 'h-11 px-4'}`} onClick={resumeProbe}>
              <Play size={isTablet ? 22 : 17} /> {__uiText("components.ProbePanel.resume.1", "Resume")}
            </button>
            <button className={`btn btn-danger justify-center gap-2 ${isTablet ? 'h-16 px-6 text-xl' : 'h-11 px-4'}`} onClick={abortProbe}>
              <Square className="fill-current" size={isTablet ? 20 : 15} /> {__uiText("components.ProbePanel.abort.1", "Abort")}
            </button>
          </>}
        </div>
  const signal = <div className="ds-probe-signal"><span>{__uiText('components.ProbePanel.workspace_input.1.fig13_1','Probe input')}</span><strong className={connected && statusReceived && hasProbingInput && !startupPending ? status.pinState.includes('P') ? 'ds-status-warning ds-probe-triggered' : 'ds-probe-clear' : ''}>{!connected || !statusReceived ? '—' : !hasProbingInput || startupPending ? __uiText('components.ProbePanel.not_confirmed.1.fig13_1','Not confirmed') : status.pinState.includes('P') ? __uiText('components.ProbePanel.workspace_triggered.1.fig13_1','Triggered') : __uiText('components.ProbePanel.workspace_inactive.1.fig13_1','Inactive')}</strong></div>
  return (
    <div className={workspace ? 'panel ds-probe' : embedded ? '' : 'panel'}>
      {!embedded && <button className="panel-header w-full justify-between cursor-pointer hover:bg-elevated/50 transition-colors"
        onClick={() => setOpen(v => !v)} aria-expanded={open}>
        <div className="flex items-center gap-2">
          <Target size={isTablet ? 20 : 15} />
          <span className="text-lg font-semibold">{__uiText("components.ProbePanel.probing.1", "Probing")}</span>
        </div>
        <ChevronDown size={isTablet ? 20 : 15} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>}

      {open && <div className={workspace ? 'ds-probe-body' : `p-4 ${isTablet ? 'space-y-5' : 'space-y-4'}`}>
        {workspace ? <>
          <div className="ds-probe-choice-panel">
            <div className="panel-header">{__uiText("components.ProbePanel.workpiece_probing.1","Workpiece probing")}</div>
            <div className="ds-probe-cards" role="group" aria-label={__uiText("components.ProbePanel.workspace_cycle.1","Probe cycle")}>
              {PROBE_FAMILIES.map(f=><button key={f.id} className="ds-feature-card" aria-pressed={f.id===family.id} disabled={!!running||(toolsetterOnly&&f.id!=='z')} onClick={()=>{if(f.id!==family.id)selectCycle(f.cycles[0])}}><ProbeFamilyGraphic id={f.id}/><span>{f.label}</span></button>)}
            </div>
            {familyChoices.length>1&&<div className="ds-tabs ds-probe-directions">
              {familyChoices.map(id=>{const cycle=CYCLES.find(c=>c.id===id)!;return <button key={id} aria-pressed={selected===id} aria-label={cycle.label} disabled={!!running||toolsetterOnly} onClick={()=>selectCycle(id)}>{family.id==='external'||family.id==='internal'?id.endsWith('-x')||id.startsWith('x-')?'X':'Y':cycle.short}</button>})}
            </div>}
            {graphic}
            <div className="ds-probe-caption">{selectedCycle.label}</div>
          </div>
          <div className="ds-probe-setup-panel">
            <div className="panel-header">{__uiText("components.ProbePanel.probe_setup.1","Probe setup")}</div>
            {signal}
            {fields}
            {result}
            {actions}
          </div>
        </> : <>
          <div>
          <div className="text-[13px] font-bold uppercase tracking-[.12em] text-text-dim mb-2">{__uiText("components.ProbePanel.single_surface.1", "Single surface")}</div>
          <div className="grid grid-cols-5 gap-2">
            {CYCLES.filter(c => c.group === 'edge').map(c => <button key={c.id} onClick={() => selectCycle(c.id)}
              disabled={!!running || (toolsetterOnly && c.id !== 'z-surface')}
              title={toolsetterOnly && c.id !== 'z-surface' ? TOOLSETTER_ONLY_HINT : c.label}
              className={`btn justify-center font-mono ${isTablet ? 'h-14 text-xl' : 'h-10 text-base'} ${selected === c.id ? 'btn-primary' : 'btn-ghost'}`}>
              {c.short}
            </button>)}
          </div>
        </div>
        <div>
          <div className="text-[13px] font-bold uppercase tracking-[.12em] text-text-dim mb-2">{__uiText("components.ProbePanel.center_finding.1", "Center finding")}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CYCLES.filter(c => c.group === 'center').map(c => <button key={c.id} onClick={() => selectCycle(c.id)}
              disabled={!!running || toolsetterOnly}
              title={toolsetterOnly ? TOOLSETTER_ONLY_HINT : c.label}
              className={`btn min-w-0 justify-center whitespace-normal text-center leading-tight ${isTablet ? 'h-14 text-xl' : 'min-h-10 h-auto py-2 text-sm sm:h-10 sm:py-0 sm:text-base'} ${selected === c.id ? 'btn-primary' : 'btn-ghost'}`}>
              {c.label}
            </button>)}
          </div>
        </div>
          <div className={`grid grid-cols-1 gap-4 ${isTablet ? 'sm:grid-cols-[220px_1fr]' : 'sm:grid-cols-[150px_1fr]'}`}>
            {graphic}{fields}
          </div>
          {result}{actions}
        </>}
      </div>}
    </div>
  )
}

