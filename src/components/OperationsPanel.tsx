import { useEffect, useMemo, useRef, useState } from 'react'
import { uiText as __uiText, formatUi } from '../lib/i18n'
import { CAM_KINDS, CAM_WCS, camFeedSeconds, canHandoffCam, camControllerIssues, cuttingFields, generateCam, geometryFields, isDrilling } from '../lib/cam'
import type { CamDraft, CamField, CamKind, CamPlan, CamProblem } from '../lib/cam'
import { useMachineStore } from '../store'
import { useGCodeStore } from '../store/gcode'
import { parseDecimalInput } from '../lib/numberInput'
import { formatRuntime } from '../lib/jobRuntime'
import type { WorkspaceTool } from '../lib/workspaceTools'
import { isActiveStreamPhase, useGCodeSenderStore } from '../store/gcodeSender'

const OP_LABEL: Record<CamKind, string> = {
  face: __uiText('components.OperationsPanel.face.1', 'Facing'),
  contour: __uiText('components.OperationsPanel.contour.1', 'Rectangular contour'),
  pocket: __uiText('components.OperationsPanel.pocket.1', 'Rectangular pocket'),
  slot: __uiText('components.OperationsPanel.slot.1', 'Rounded slot'),
  bore: __uiText('components.OperationsPanel.bore.1', 'Circular bore / pocket'),
  drill: __uiText('components.OperationsPanel.drill.1', 'Drilling'),
  pattern: __uiText('components.OperationsPanel.pattern.1', 'Circular hole pattern'),
}
function OperationGraphic({kind}:{kind:CamKind}) {
  const outline={fill:'var(--elevated)',stroke:'var(--text-muted)',strokeWidth:1.2}
  const path={stroke:'var(--info)',strokeWidth:1.6,fill:'none'}
  return <svg viewBox="0 0 78 42" aria-hidden="true">
    {kind==='face'&&<><rect x="12" y="7" width="54" height="28" {...outline}/><path d="M7 10H71V17H7V24H71V31H7" {...path}/></>}
    {kind==='contour'&&<><rect x="16" y="10" width="46" height="22" {...outline}/><rect x="10" y="4" width="58" height="34" rx="3" {...path}/></>}
    {kind==='pocket'&&<><rect x="12" y="5" width="54" height="32" {...outline}/>{[0,1,2].map(i=><rect key={i} x={16+6*i} y={9+4*i} width={46-12*i} height={24-8*i} {...path}/>)}</>}
    {kind==='slot'&&<><rect x="9" y="10" width="60" height="22" rx="11" {...outline}/><path d="M20 21H58" {...path}/><rect x="14" y="15" width="50" height="12" rx="6" {...path}/></>}
    {kind==='bore'&&<><circle cx="39" cy="21" r="17" {...outline}/>{[6,11,15].map(r=><circle key={r} cx="39" cy="21" r={r} {...path}/>)}</>}
    {kind==='drill'&&<><circle cx="39" cy="21" r="12" {...outline}/><path d="M24 21H54 M39 6V36" {...path}/><circle cx="39" cy="21" r="3" fill="var(--accent)"/></>}
    {kind==='pattern'&&<><circle cx="39" cy="21" r="15" stroke="var(--text-muted)" strokeDasharray="3 2" fill="none"/>{Array.from({length:6},(_,i)=><circle key={i} cx={39+15*Math.cos(i*Math.PI/3)} cy={21+15*Math.sin(i*Math.PI/3)} r="3" fill="var(--info)"/>)}</>}
  </svg>
}
const FIELD_LABEL: Record<CamField, string> = {
  x: 'X', y: 'Y',
  length: __uiText('components.OperationsPanel.length.1', 'Length X'),
  width: __uiText('components.OperationsPanel.width.1', 'Width Y'),
  diameter: __uiText('components.OperationsPanel.diameter.1', 'Bore diameter'),
  pitchDiameter: __uiText('components.OperationsPanel.pitch_diameter.1', 'Pitch circle diameter'),
  count: __uiText('components.OperationsPanel.holes.1', 'Hole count'),
  angle: __uiText('components.OperationsPanel.angle.1', 'Start angle'),
  tool: __uiText('components.OperationsPanel.tool.1', 'Cutter diameter'),
  depth: __uiText('components.OperationsPanel.depth.1', 'Depth below Z0'),
  stepDown: __uiText('components.OperationsPanel.step_down.1', 'Maximum stepdown'),
  stepOver: __uiText('components.OperationsPanel.step_over.1', 'Maximum stepover'),
  clearance: __uiText('components.OperationsPanel.clearance.1', 'Clearance above Z0'),
  feed: __uiText('components.OperationsPanel.feed.1', 'Cut feed'),
  plunge: __uiText('components.OperationsPanel.plunge.1', 'Plunge feed'),
  rpm: __uiText('components.OperationsPanel.rpm.1', 'Spindle speed'),
}
const PECK = __uiText('components.OperationsPanel.peck.1', 'Maximum peck depth')
const DRILL = __uiText('components.OperationsPanel.drill_diameter.1', 'Drill diameter')
const MM = 'mm', MM_MIN = 'mm/min', RPM = 'rpm', XY = 'XY'
const PREVIEW_LABEL = __uiText('components.OperationsPanel.preview.1', 'Toolpath preview')
const STAGES = [
  ['geometry', __uiText('components.OperationsPanel.geometry.1', 'Geometry')],
  ['cutting', __uiText('components.OperationsPanel.cutting.1', 'Cutting')],
  ['review', __uiText('components.OperationsPanel.review.1', 'Review')],
] as const

export type Stage = typeof STAGES[number][0]
const fmt = (v: number) => Number(v.toFixed(3)).toString()
function fieldLabel(f: CamField, kind: CamKind) {
  if (f === 'stepDown' && isDrilling(kind)) return PECK
  if (f === 'tool' && isDrilling(kind)) return DRILL
  return FIELD_LABEL[f]
}
function fieldUnit(f: CamField) {
  return f === 'angle' ? '°' : f === 'count' ? '' : f === 'rpm' ? RPM : f === 'feed' || f === 'plunge' ? MM_MIN : MM
}
function problemText(p: CamProblem, kind: CamKind) {
  const field = p.field ? fieldLabel(p.field, kind) : ''
  const values = { field, limit: p.limit ?? '' }
  switch (p.code) {
    case 'number': return formatUi(__uiText('components.OperationsPanel.number.1', '{field}: enter a valid number.'), values)
    case 'range': return formatUi(__uiText('components.OperationsPanel.range.1', '{field}: value is outside the permitted range.'), values)
    case 'whole': return formatUi(__uiText('components.OperationsPanel.whole.1', '{field}: enter a whole number.'), values)
    case 'tool-fit': return __uiText('components.OperationsPanel.tool_fit.1', 'The cutter does not fit the feature.')
    case 'slot-length': return __uiText('components.OperationsPanel.slot_length.1', 'Slot length must exceed its width.')
    case 'stepover': return __uiText('components.OperationsPanel.stepover_error.1', 'Stepover cannot exceed cutter diameter.')
    case 'overlap': return __uiText('components.OperationsPanel.overlap.1', 'Holes overlap: increase pitch diameter or reduce hole count or drill diameter.')
    case 'complexity': return __uiText('components.OperationsPanel.complexity.1', 'Too many passes or moves. Reduce the job size or increase a suitable step size.')
    case 'spindle-limit': return formatUi(__uiText('components.OperationsPanel.spindle_limit.1', 'Outside reported spindle limit ({limit} rpm).'), values)
    case 'feed-limit': return formatUi(__uiText('components.OperationsPanel.feed_limit.1', '{field} exceeds reported axis limit ({limit} mm/min).'), values)
    case 'travel-limit': return __uiText('components.OperationsPanel.travel_limit.1', 'Tool-centre span exceeds reported machine travel.')
    case 'laser': return __uiText('components.OperationsPanel.laser.1', 'A laser-configured controller cannot load a milling operation.')
    case 'selection': return __uiText('components.OperationsPanel.selection.1', 'Select a valid operation and coordinate system.')
  }
}

/** Feature outlines and the tool-centre paths use the exact same geometry as the generated program. */
function CamPreview({ plan, draft, activeField }: { plan: CamPlan; draft:CamDraft; activeField:CamField|null }) {
  const b = plan.bounds
  let minX = b.minX - plan.tool / 2, maxX = b.maxX + plan.tool / 2, minY = b.minY - plan.tool / 2, maxY = b.maxY + plan.tool / 2
  for (const o of plan.outlines) {
    minX = Math.min(minX, o.type === 'circle' ? o.x - o.radius : o.x)
    minY = Math.min(minY, o.type === 'circle' ? o.y - o.radius : o.y)
    maxX = Math.max(maxX, o.type === 'circle' ? o.x + o.radius : o.x + o.width)
    maxY = Math.max(maxY, o.type === 'circle' ? o.y + o.radius : o.y + o.height)
  }
  const scale = Math.min(264 / Math.max(0.001, maxX-minX), 156 / Math.max(0.001, maxY-minY))
  const X = (x: number) => 160 + (x - (minX + maxX) / 2) * scale
  const Y = (y: number) => 94 - (y - (minY + maxY) / 2) * scale
  const xy = (p: {x: number; y: number}) => `${X(p.x).toFixed(2)} ${Y(p.y).toFixed(2)}`
  const cut: string[] = [], rapid: string[] = []
  const plunges = new Map<string, { x:number; y:number }>()
  for (let i = 0; i < plan.moves.length; i++) {
    const m = plan.moves[i], prev = plan.moves[i-1]
    if (m.kind === 'plunge') plunges.set(`${m.x}/${m.y}`, m)
    if (prev && (prev.x !== m.x || prev.y !== m.y)) {
      ;(m.kind === 'rapid' ? rapid : cut).push(`M${xy(prev)} L${xy(m)}`)
    }
  }
  const first = plan.moves[0]
  const shape = plan.outlines[0]
  const selected = (f:CamField)=>activeField===f?'var(--accent)':'var(--text-muted)'
  const draftX=parseDecimalInput(draft.x)??NaN, draftY=parseDecimalInput(draft.y)??NaN
  const lengthMark=shape && shape.type!=='circle' ? {x0:X(shape.x),x1:X(shape.x+shape.width),y:Y(shape.y+shape.height)-8} : null
  const widthMark=shape && shape.type!=='circle' ? {x:X(shape.x+shape.width)+8,y0:Y(shape.y+shape.height),y1:Y(shape.y)} : null
  return <div className="ds-cam-preview">
    <div className="ds-cam-preview-title"><strong>{PREVIEW_LABEL}</strong><span className="font-mono">{plan.wcs} · {XY}</span></div>
    <svg className="ds-cam-plan" viewBox="0 0 320 205" role="img" aria-label={PREVIEW_LABEL}>
      <rect x="1" y="1" width="318" height="203" rx="3" fill="var(--bg)" stroke="var(--border)"/>
      {Array.from({length: 7}, (_, i) => <path key={`grid-${i}`} d={`M${20+i*46} 12 V176 M12 ${20+i*26} H308`} stroke="var(--border)" opacity=".35" strokeWidth=".7"/>)}
      {plan.outlines.map((o,i) => o.type === 'circle'
        ? <circle key={i} cx={X(o.x)} cy={Y(o.y)} r={o.radius*scale} fill="var(--elevated)" stroke="var(--text-muted)" strokeWidth="1.2"/>
        : <rect key={i} x={X(o.x)} y={Y(o.y+o.height)} width={o.width*scale} height={o.height*scale} rx={o.type === 'capsule' ? o.height*scale/2 : 0} fill="var(--elevated)" stroke="var(--text-muted)" strokeWidth="1.2"/>)}
      <path d={rapid.join(' ')} stroke="var(--warn)" strokeWidth="1" strokeDasharray="4 3" fill="none" opacity=".85"/>
      <path d={cut.join(' ')} stroke="var(--info)" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
      {first && <circle cx={X(first.x)} cy={Y(first.y)} r={plan.tool/2*scale} stroke="var(--ok)" strokeDasharray="3 2" fill="none"/>}
      {[...plunges.values()].map(p => <g key={`${p.x}/${p.y}`} stroke="var(--ok)" strokeWidth="1.4"><path d={`M${X(p.x)-3} ${Y(p.y)} h6 M${X(p.x)} ${Y(p.y)-3} v6`}/></g>)}
      {lengthMark && <g stroke={selected('length')} fill="none" strokeWidth={activeField==='length'?2:1}><path d={`M${lengthMark.x0} ${lengthMark.y} H${lengthMark.x1} M${lengthMark.x0} ${lengthMark.y-3} v6 M${lengthMark.x1} ${lengthMark.y-3} v6`}/></g>}
      {widthMark && <g stroke={selected('width')} fill="none" strokeWidth={activeField==='width'?2:1}><path d={`M${widthMark.x} ${widthMark.y0} V${widthMark.y1} M${widthMark.x-3} ${widthMark.y0} h6 M${widthMark.x-3} ${widthMark.y1} h6`}/></g>}
      {shape?.type==='circle' && plan.kind==='bore' && <path stroke={selected('diameter')} strokeDasharray="3 2" strokeWidth={activeField==='diameter'?2:1} d={`M${X(shape.x-shape.radius)} ${Y(shape.y)} H${X(shape.x+shape.radius)}`}/>}
      {plan.kind==='pattern' && Number.isFinite(draftX) && Number.isFinite(draftY) && <circle cx={X(draftX)} cy={Y(draftY)} r={(parseDecimalInput(draft.pitchDiameter)??0)/2*scale} fill="none" stroke={selected('pitchDiameter')} strokeWidth={activeField==='pitchDiameter'?2:1} strokeDasharray="3 3"/>}
      {activeField==='tool' && first && <circle cx={X(first.x)} cy={Y(first.y)} r={plan.tool/2*scale} fill="none" stroke="var(--accent)" strokeWidth="2"/>}
      <g stroke="var(--text-muted)" fill="var(--text-muted)" strokeWidth="1.2"><path d="M20 184 H41 l-4 -3 M41 184 l-4 3 M20 184 V163 l-3 4 M20 163 l3 4" fill="none"/><text x="45" y="188" stroke="none">X</text><text x="16" y="157" stroke="none">Y</text></g>
      <text x="307" y="193" textAnchor="end">{__uiText('components.OperationsPanel.envelope.1', 'Envelope')}: {fmt(maxX-minX)} × {fmt(maxY-minY)} {MM}</text>
    </svg>
    {activeField && <div className="ds-cam-dimension"><b>{fieldLabel(activeField,draft.kind)}</b><span>{draft[activeField]} {fieldUnit(activeField)}</span></div>}
    <div className="ds-cam-legend"><span><i className="ds-cam-legend-feature"/>{__uiText('components.OperationsPanel.feature.1', 'Feature')}</span><span><i className="ds-cam-legend-cut"/>{__uiText('components.OperationsPanel.cut.1', 'Cut')}</span><span><i className="ds-cam-legend-rapid"/>{__uiText('components.OperationsPanel.rapid.1', 'Rapid')}</span><span><i className="ds-cam-legend-plunge"/>{__uiText('components.OperationsPanel.entry.1', 'Entry')}</span></div>
    <div className="ds-cam-depth">
      <svg viewBox="0 0 120 70" role="img" aria-label={__uiText('components.OperationsPanel.depth_diagram.1', 'Clearance and final depth')}>
        <rect x="18" y="30" width="94" height="34" fill="var(--elevated)" stroke="var(--border)"/>
        <path d="M18 30 H112" stroke="var(--text-muted)" strokeWidth="1.6"/>
        <path d="M18 9 H112" stroke={activeField==='clearance'?'var(--accent)':'var(--warn)'} strokeDasharray="4 3" strokeWidth={activeField==='clearance'?2:1}/>
        {Array.from({length:Math.min(plan.layers-1,6)},(_,i)=><path key={i} d={`M18 ${30+26*(i+1)/Math.min(plan.layers,7)} H112`} stroke={activeField==='stepDown'?'var(--accent)':'var(--border-strong)'} strokeDasharray="2 2"/>)}
        <path d="M18 56 H112" stroke={activeField==='depth'?'var(--accent)':'var(--info)'} strokeWidth={activeField==='depth'?2.5:1.5}/>
        <path d="M9 9 V56 M6 9 H12 M6 30 H12 M6 56 H12" stroke="var(--text-muted)"/>
        <text x="106" y="26" textAnchor="end">Z0</text>
      </svg>
      <dl><dt>{__uiText('components.OperationsPanel.safe_z.1', 'Clearance Z')}</dt><dd>+{fmt(plan.clearance)} {MM}</dd><dt>{__uiText('components.OperationsPanel.final_z.1', 'Final Z')}</dt><dd>−{fmt(plan.depth)} {MM}</dd><dt>{__uiText('components.OperationsPanel.passes.1', 'Depth passes')}</dt><dd>{plan.layers}{plan.holeCount ? ` × ${plan.holeCount}` : ''}</dd></dl>
    </div>
  </div>
}

function useHandoffReady() {
  const machineReady = useMachineStore(s => s.connected && s.statusReceived && s.status.state === 'Idle' && !s.status.sdFilename && !s.controllerResetPending)
  const previewReady = useGCodeStore(s => !s.trackedJob && !s.loading && !s.isProcessing2D && !s.isProcessing3D && !s.sdUploadPath)
  const senderReady = useGCodeSenderStore(s => !isActiveStreamPhase(s.phase))
  return machineReady && previewReady && senderReady
}
function handoffReadyNow() {
  const m = useMachineStore.getState(), g = useGCodeStore.getState()
  return canHandoffCam({ connected: m.connected, statusReceived: m.statusReceived, state: m.status.state, sdFilename: m.status.sdFilename, resetPending: m.controllerResetPending, jobTracked: !!g.trackedJob, senderActive: isActiveStreamPhase(useGCodeSenderStore.getState().phase), loading: g.loading || g.isProcessing2D || g.isProcessing3D, uploading: !!g.sdUploadPath })
}

interface Props { draft: CamDraft; stage:Stage; onStage:(stage:Stage)=>void; camTool:WorkspaceTool|null; onTools:()=>void; onChange: (next: CamDraft) => void; onLoad: () => void }
export function OperationsPanel({ draft, stage, onStage:setStage, camTool, onTools, onChange, onLoad }: Props) {
  const [activeField,setActiveField]=useState<CamField|null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const alive = useRef(true), inFlight = useRef(false)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const controller = useMachineStore(s => s.controllerSettings)
  const ready = useHandoffReady()
  const result = useMemo(() => generateCam(draft), [draft])
  const plan = result.ok ? result.plan : null
  const issues = result.ok ? camControllerIssues(result.plan, controller) : result.issues
  const toolMismatch=!!camTool && (isDrilling(draft.kind)?camTool.kind==='mill':camTool.kind==='drill')
  const toolMismatchText=__uiText('components.OperationsPanel.tool_mismatch.1','Selected tool type does not match the operation. Select a suitable tool or enter the diameter manually.')
  const geometry = geometryFields(draft.kind), cutting = cuttingFields(draft.kind)
  const circle = draft.kind === 'bore' || isDrilling(draft.kind)
  const set = <K extends keyof CamDraft>(key: K, value: CamDraft[K]) => { onChange({ ...draft, [key]: value }); setConfirmed(false); setError('') }
  function download() {
    if (!plan || toolMismatch) return
    const url = URL.createObjectURL(new Blob([plan.text], { type: 'text/plain' }))
    const link = document.createElement('a'); link.href = url; link.download = plan.name; document.body.appendChild(link); link.click(); link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function loadRun() {
    if (!plan || toolMismatch || !confirmed || inFlight.current || !handoffReadyNow() || camControllerIssues(plan, useMachineStore.getState().controllerSettings).length) return
    const existing = useGCodeStore.getState()
    if ((existing.fileName || existing.loadedPath) && existing.sourceText !== plan.text && !window.confirm(__uiText('components.OperationsPanel.replace.1', 'Replace the currently loaded program with this generated program?'))) return
    if (!handoffReadyNow()) return
    inFlight.current = true; setBusy(true); setError('')
    try {
      await useGCodeStore.getState().loadFromText(plan.text, plan.name)
      const loaded = useGCodeStore.getState()
      if (loaded.sourceText !== plan.text || loaded.fileName !== plan.name || loaded.loadedPath !== null || !loaded.model) throw new Error(loaded.loadError || __uiText('components.OperationsPanel.load_failed.1', 'Run did not load the generated program.'))
      if (alive.current) onLoad()
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : __uiText('components.OperationsPanel.load_error.1', 'Could not load the program.'))
    } finally { inFlight.current = false; if (alive.current) setBusy(false) }
  }
  const field = (name: CamField) => <label className="ds-cam-field" data-focused={activeField===name} key={name}>
    <span>{fieldLabel(name,draft.kind)} <small>{fieldUnit(name)}</small></span>
    <input onFocus={()=>setActiveField(name)} aria-label={fieldLabel(name,draft.kind)} type="text" inputMode={['x','y','angle'].includes(name) ? 'text' : name === 'count' || name === 'rpm' ? 'numeric' : 'decimal'} spellCheck={false} value={draft[name]} onChange={e=>set(name,e.target.value)} aria-invalid={issues.some(p=>p.field===name)} disabled={busy}/>
  </label>
  return <section className="panel ds-cam" aria-label={__uiText('components.OperationsPanel.heading.1', 'Machining operations')}>
    <div className="ds-cam-kinds" role="group" aria-label={__uiText("components.OperationsPanel.operation_aria.1","Operation")}>
      {CAM_KINDS.map(kind=><button key={kind} className="ds-feature-card" aria-pressed={draft.kind===kind} disabled={busy} onClick={()=>{if(kind!==draft.kind){set('kind',kind);setStage('geometry')}}}><OperationGraphic kind={kind}/><span>{OP_LABEL[kind]}</span></button>)}
    </div>
    <div className="ds-cam-tabs">{STAGES.map(([id,label])=><button key={id} className="btn btn-ghost" aria-pressed={stage===id} onClick={()=>setStage(id)} disabled={busy}>{label}</button>)}</div>
    <div className="ds-cam-main">
      <div className="ds-cam-editor" data-stage={stage} data-kind={draft.kind}>
        {stage==='geometry' && <>
          <p className="ds-cam-hint">{circle ? __uiText('components.OperationsPanel.centre_origin.1', 'X and Y locate the centre in the selected work coordinate system.') : draft.kind === 'slot' ? __uiText('components.OperationsPanel.corner_origin.1', 'X and Y locate the lower-left corner of the feature. Slot runs along X.') : __uiText('components.OperationsPanel.corner_only.1', 'X and Y locate the lower-left corner of the feature.')}</p>
          <div className="ds-cam-fields">{geometry.map(field)}<div className="ds-cam-field ds-cam-wcs"><span>{__uiText('components.OperationsPanel.wcs.1','Work offset')}</span><div className="ds-tabs" role="group" aria-label={__uiText('components.OperationsPanel.wcs_aria.1','Work offset')}>{CAM_WCS.map(w=><button key={w} aria-pressed={draft.wcs===w} onClick={()=>set('wcs',w)} disabled={busy}>{w}</button>)}</div></div>
          {draft.kind==='contour' && <div className="ds-cam-field ds-cam-side"><span>{__uiText('components.OperationsPanel.compensation.1','Cutter side')}</span><div className="ds-tabs">{([['outside',__uiText('components.OperationsPanel.outside.1','Outside')],['inside',__uiText('components.OperationsPanel.inside.1','Inside')]] as const).map(([side,label])=><button key={side} aria-pressed={draft.side===side} onClick={()=>set('side',side)} disabled={busy}>{label}</button>)}</div></div>}</div>
          <p className="ds-cam-hint">{draft.kind==='face' ? __uiText('components.OperationsPanel.face_hint.1', 'Facing overruns both X edges by the cutter radius.') : draft.kind==='contour' ? __uiText('components.OperationsPanel.contour_hint.1', 'Offset contour, without holding tabs or lead-in/out. Internal corners retain cutter radius.') : draft.kind==='pocket' ? __uiText('components.OperationsPanel.pocket_hint.1', 'Raster clearing plus a finishing perimeter. Internal corners retain cutter radius.') : draft.kind==='slot' || draft.kind==='bore' ? __uiText('components.OperationsPanel.curve_hint.1', 'Curved paths use linear chords (0.01 mm nominal chord tolerance).') : __uiText('components.OperationsPanel.drilling_hint.1', 'Pecks fully retract to clearance between depth increments.')}</p>
          <button className="btn btn-primary ds-cam-forward" onClick={()=>setStage('cutting')}>{__uiText('components.OperationsPanel.next_cutting.1', 'Cutting settings')}</button>
        </>}
        {stage==='cutting' && <>
          <div className="ds-cam-tool"><span title={camTool?.description}>{camTool ? 'T'+camTool.number+' · '+camTool.description : __uiText('components.OperationsPanel.manual_diameter.1','Manual cutter diameter')}</span><button className="btn btn-ghost" onClick={onTools} disabled={busy}>{__uiText('components.OperationsPanel.choose_tool.1','Tool library')}</button></div>
          <div className="ds-cam-fields">{cutting.map(field)}</div>
          <p className="ds-cam-hint">{__uiText('components.OperationsPanel.defaults_notice.1', 'Example values only. Use feeds, speeds and a tool appropriate for your machine and material. Z0 is stock top.')}</p>
          <button className="btn btn-primary ds-cam-forward" onClick={()=>setStage('review')}>{__uiText('components.OperationsPanel.review_program.1', 'Review program')}</button>
        </>}
        {stage==='review' && <>
          {plan ? <>
            <strong className="ds-cam-filename">{plan.name}</strong>
            <div className="ds-cam-review-tool">{camTool ? 'T'+camTool.number+' · '+camTool.description+' · ' : ''}Ø {plan.tool} {MM} · {plan.rpm} {RPM}</div>
            <dl className="ds-cam-summary"><dt>{__uiText('components.OperationsPanel.tool_centre_span.1', 'Tool-centre span X × Y')}</dt><dd>{fmt(plan.bounds.maxX-plan.bounds.minX)} × {fmt(plan.bounds.maxY-plan.bounds.minY)} {MM}</dd><dt>{__uiText('components.OperationsPanel.feed_time.1','Feed time only')}</dt><dd title={__uiText('components.OperationsPanel.feed_time_help.1','Excludes rapid moves, acceleration and spindle delays.')}>~{formatRuntime(camFeedSeconds(plan))}</dd><dt>{__uiText('components.OperationsPanel.work_system.1', 'Work offset')}</dt><dd>{plan.wcs} · {MM}</dd></dl>
            <p className="ds-cam-hint">{isDrilling(draft.kind) ? __uiText('components.OperationsPanel.drill_review.1', 'Fit the specified drill. Check the work offset, Z0, starting position and clamp clearance before running.') : __uiText('components.OperationsPanel.mill_review.1', 'Use a centre-cutting end mill. Check tool length, work offset, Z0, starting position, fixtures and part retention.')}</p>
            <label className="ds-cam-check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy}/><span>{__uiText('components.OperationsPanel.confirm_review.1', 'I reviewed the tool, work coordinates and clearance.')}</span></label>
            <button className="btn btn-ghost ds-cam-forward" onClick={download} disabled={busy || toolMismatch}>{__uiText('components.OperationsPanel.download.1', 'Download .nc')}</button>
            <button className="btn btn-primary ds-cam-forward" onClick={()=>void loadRun()} disabled={!confirmed || !ready || busy || issues.length>0 || toolMismatch}>{busy ? __uiText('components.OperationsPanel.loading.1', 'Loading preview…') : __uiText('components.OperationsPanel.load_run.1', 'Load in Run')}</button>
            {!ready && !busy && <small className="ds-cam-hint">{__uiText('components.OperationsPanel.idle_only.1', 'Run handoff requires a connected, idle controller with no active job.')}</small>}
          </> : <p className="ds-cam-hint">{__uiText('components.OperationsPanel.fix_parameters.1', 'Correct the parameters before generating the program.')}</p>}
        </>}
      </div>
      {plan ? <CamPreview plan={plan} draft={draft} activeField={activeField && (stage==='geometry'?geometry.includes(activeField):stage==='cutting'?cutting.includes(activeField):false)?activeField:null}/> : <div className="ds-cam-preview ds-cam-empty"><strong>{PREVIEW_LABEL}</strong><p>{__uiText('components.OperationsPanel.preview_empty.1', 'Enter valid parameters to see the path.')}</p></div>}
    </div>
    <div className={`ds-cam-status ${issues.length || error || toolMismatch ? 'ds-cam-status-error' : ''}`} role="status" aria-live="polite">
      {error || (toolMismatch ? toolMismatchText : issues.length ? problemText(issues[0], draft.kind) : __uiText('components.OperationsPanel.preview_notice.1', 'Preview only. No motion is commanded; review the generated program in Run.'))}
      {issues.length>1 && <span className="font-mono"> +{issues.length-1}</span>}
    </div>
  </section>
}
