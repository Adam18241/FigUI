import { useState } from 'react'
import { uiText as __uiText } from '../lib/i18n'
import type { ReactNode } from 'react'
import type { FluidNCSetting } from '../types'
import { configAxes, configAxis, configDetails, configLeaf, configPage, configParts, configValue, homingDirection } from '../lib/machineConfigViews'
import { Axis3D, Gauge, Home, CircuitBoard, Settings2, Target, Wrench, Power } from '../icons'
import type { ConfigDetail } from '../lib/machineConfigViews'

const MM = 'mm', MM_MIN='mm/min'
const CNC = 'CNC'

function ConfigurationDiagram({ detail, axis, settings }: { detail: ConfigDetail; axis: string; settings: FluidNCSetting[] }) {
  const value = (leaf: string) => detail.rows.find(s => configLeaf(s.P) === leaf)?.V
  const axisValue = (leaf: string) => configValue(settings, `axes/${axis}/${leaf}`)
  const direction = homingDirection(settings, axis)
  const travel = axisValue('max_travel_mm')
  const motion = detail.kind === 'motion' || detail.kind === 'homing' || detail.kind === 'limits'
  const pins = detail.rows.filter(s => /(?:^|_)pin$/.test(configLeaf(s.P)))
  const title = axis ? `${axis.toUpperCase()} · ${detail.title}` : detail.title
  return <aside className="ds-config-diagram" aria-label={title}>
    <strong>{title}</strong>
    <svg viewBox="0 0 220 112" role="img" aria-label={title + ' schematic'}>
      {motion ? <>
        <rect x="19" y="48" width="182" height="23" rx="3" fill="var(--elevated)" stroke="var(--border-strong)" />
        <path d="M25 59 H195" stroke="var(--accent)" strokeDasharray="4 4" />
        <rect x="94" y="41" width="32" height="37" rx="2" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
        <path d="M19 39 V81 M201 39 V81" stroke="var(--border-strong)" strokeWidth="3" />
        <text x="19" y="99" textAnchor="middle">−</text><text x="201" y="99" textAnchor="middle">+</text>
        {detail.kind === 'homing' && direction !== undefined && <path d={direction === 1 ? 'M110 23 H184 l-9 -5 M184 23 l-9 5' : 'M110 23 H36 l9 -5 M36 23 l9 5'} fill="none" stroke="var(--accent)" strokeWidth="2" />}
        {detail.kind === 'motion' && <><path d="M19 28 H201 M19 22 V34 M201 22 V34" stroke="var(--accent)"/><text x="110" y="17" textAnchor="middle">{travel === undefined ? '—' : `${travel} ${MM}`}</text></>}
      </> : detail.kind === 'motor' ? <>
        <rect x="15" y="25" width="74" height="62" rx="3" fill="var(--elevated)" stroke="var(--border-strong)"/>
        <text x="52" y="60" textAnchor="middle">{__uiText("components.MachineConfigView.driver.1", "Driver")}</text><path d="M89 43 H147 M89 68 H147" fill="none" stroke="var(--accent)" strokeWidth="2"/>
        <circle cx="175" cy="56" r="29" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2"/><text x="175" y="60" textAnchor="middle">M</text>
      </> : detail.kind === 'spindle' ? <>
        <rect x="80" y="12" width="60" height="53" rx="4" fill="var(--elevated)" stroke="var(--accent)" strokeWidth="2"/><path d="M100 65 H120 V80 L110 102 L100 80 Z" fill="var(--surface)" stroke="var(--accent)"/>
        <rect x="10" y="20" width="45" height="35" rx="3" fill="var(--elevated)" stroke="var(--border-strong)"/><text x="32" y="41" textAnchor="middle">{CNC}</text><path d="M55 37 H80" stroke="var(--accent)" strokeWidth="2"/>
      </> : detail.kind === 'probe' ? <>
        <path d="M110 8 V40 L102 64 H118 L110 40" fill="none" stroke="var(--accent)" strokeWidth="2"/><rect x="66" y="68" width="88" height="14" rx="2" fill="var(--elevated)" stroke="var(--accent)"/><rect x="32" y="83" width="156" height="17" fill="var(--surface)" stroke="var(--border-strong)"/><path d="M154 75 H200 V22 H141" fill="none" stroke="var(--accent)" strokeDasharray="4 3"/>
      </> : <>
        <rect x="65" y="20" width="90" height="72" rx="4" fill="var(--elevated)" stroke="var(--accent)"/><text x="110" y="60" textAnchor="middle">{CNC}</text><path d="M15 36 H65 M15 56 H65 M15 76 H65 M155 36 H205 M155 56 H205 M155 76 H205" stroke="var(--border-strong)" strokeWidth="2"/>
      </>}
    </svg>
    <dl>
      {detail.kind === 'motion' && <><dt>{__uiText("components.MachineConfigView.travel.1", "Travel")}</dt><dd>{travel === undefined ? '—' : `${travel} ${MM}`}</dd><dt>{__uiText("components.MachineConfigView.steps.1", "Steps/mm")}</dt><dd>{axisValue('steps_per_mm') ?? '—'}</dd></>}
      {detail.kind === 'homing' && <><dt>{__uiText("components.MachineConfigView.direction.1", "Direction")}</dt><dd>{direction === undefined ? '—' : direction === 1 ? __uiText("components.MachineConfigView.positive.1", "Positive") : __uiText("components.MachineConfigView.negative.1", "Negative")}</dd><dt>{__uiText("components.MachineConfigView.home_mpos.1", "Home MPos")}</dt><dd>{value('mpos_mm') === undefined ? '—' : `${value('mpos_mm')} ${MM}`}</dd></>}
      {detail.kind === 'spindle' && <><dt>{__uiText("components.MachineConfigView.type.1", "Type")}</dt><dd>{configParts(detail.rows[0]?.P ?? '')[0] ?? '—'}</dd></>}
      {pins.slice(0, 3).map(s => <div key={s.P}><dt>{configLeaf(s.P).replace(/_/g, ' ')}</dt><dd>{s.V || '—'}</dd></div>)}
    </dl>
    <small>{__uiText("components.MachineConfigView.reported.1", "Reported configuration · not live I/O")}</small>
  </aside>
}

interface Props {
  settings: FluidNCSetting[]
  groupSettings: FluidNCSetting[]
  groups: string[]
  group: string
  groupLabel: (value: string) => string
  onGroup: (value: string) => void
  renderRow: (setting: FluidNCSetting) => ReactNode
  disabled: boolean
  pageSize: number
}

export function MachineConfigView({ settings, groupSettings, groups, group, groupLabel, onGroup, renderRow, disabled, pageSize }: Props) {
  const axes = configAxes(settings)
  const [axisSelection, setAxisSelection] = useState(axes[0] ?? '')
  const [detailSelection, setDetailSelection] = useState('')
  const [page, setPage] = useState(0)
  const [overview, setOverview] = useState(true)
  const generalAxisSettings = groupSettings.some(s => !configAxis(s.P))
  const axisOptions = [...axes, ...(generalAxisSettings ? [''] : [])]
  const axis = axisOptions.includes(axisSelection) ? axisSelection : axisOptions[0] ?? ''
  const details = configDetails(groupSettings, group, axis)
  const detail = details.find(d => d.id === detailSelection) ?? details[0]
  const visible = configPage(detail?.rows ?? [], page, pageSize)
  const resetDetail = () => { setDetailSelection(''); setPage(0) }
  const selectGroup = (g: string, detailId='') => { onGroup(g); resetDetail(); setDetailSelection(detailId);setOverview(false) }
  const selectedAxis=axes.includes(axisSelection)?axisSelection:axes[0]??''
  const axisDetails=configDetails(settings,'Axes',selectedAxis)
  const shortcuts=[
    {kind:'motion',label:__uiText('components.MachineConfigView.motion_card.1','Motion & travel'),Icon:Gauge},
    {kind:'homing',label:__uiText('components.MachineConfigView.homing_card.1','Homing'),Icon:Home},
    {kind:'limits',label:__uiText('components.MachineConfigView.limits_card.1','Limits'),Icon:Target},
    {kind:'motor',label:__uiText('components.MachineConfigView.motor_card.1','Motor / I/O'),Icon:CircuitBoard},
  ] as const
  const icons:Record<string,typeof Axis3D>={General:Settings2,Axes:Axis3D,Spindle:Power,Probe:Target,Controls:CircuitBoard}
  const axisColor=(axis:string)=>axis==='x'?'var(--danger)':axis==='y'?'var(--ok)':axis==='z'?'var(--info)':'var(--accent)' 
  if (overview) return <section className="ds-config-detail">
    <div className="ds-config-map ds-config-overview">
      <div className="ds-config-axis">
        <svg viewBox="0 0 240 150" role="img" aria-label={__uiText("components.MachineConfigView.topology.1", "Reported machine axes")}>
          <path d="M35 110 L150 110 L205 75 L90 75 Z M35 110 V125 H150 L205 90 V75 M150 110 V125" fill="var(--elevated)" stroke="var(--border-strong)" />
          {axes.includes('x') && <g stroke={axisColor('x')} fill={axisColor('x')}><path d="M85 90 H185 M185 90 l-9 -5 M185 90 l-9 5" fill="none" strokeWidth="2"/><text x="192" y="94" stroke="none">X</text></g>}
          {axes.includes('y') && <g stroke={axisColor('y')} fill={axisColor('y')}><path d="M85 90 L145 50 M145 50 l-10 2 M145 50 l-3 10" fill="none" strokeWidth="2"/><text x="151" y="48" stroke="none">Y</text></g>}
          {axes.includes('z') && <g stroke={axisColor('z')} fill={axisColor('z')}><path d="M85 90 V20 M85 20 l-5 9 M85 20 l5 9" fill="none" strokeWidth="2"/><text x="96" y="24" stroke="none">Z</text></g>}
        </svg>
        <div className="ds-config-axis-list">{axes.map(a => <button className="btn btn-ghost" key={a} aria-pressed={a===selectedAxis} style={{color:axisColor(a)}} onClick={() => setAxisSelection(a)}>{a.toUpperCase()}</button>)}</div>
        {selectedAxis && <dl className="ds-config-axis-summary"><dt>{__uiText('components.MachineConfigView.travel_overview.1','Travel')}</dt><dd>{configValue(settings,`axes/${selectedAxis}/max_travel_mm`)??'—'} {MM}</dd><dt>{__uiText('components.MachineConfigView.speed_overview.1','Max rate')}</dt><dd>{configValue(settings,`axes/${selectedAxis}/max_rate_mm_per_min`)??'—'} {MM_MIN}</dd></dl>}
      </div>
      <div className="ds-config-groups">{groups.map(g => {const Icon=icons[g]??Wrench;return <button key={g} className="ds-config-node" onClick={() => selectGroup(g)}><Icon size={22}/><span>{groupLabel(g)}</span><span aria-hidden="true">›</span></button>})}
        {groups.includes('Axes') && shortcuts.map(({kind,label,Icon})=>{const d=axisDetails.find(d=>d.kind===kind);return d?<button className="ds-config-node ds-config-shortcut" key={kind} onClick={()=>selectGroup('Axes',d.id)}><Icon size={21}/><span>{selectedAxis.toUpperCase()} · {label}</span><span aria-hidden="true">›</span></button>:null})}
      </div>
    </div>
    <small className="ds-config-note">{__uiText("components.MachineConfigView.choose_section.1", "Select an axis, then open a reported configuration section.")}</small>
  </section>
  return <section className="ds-config-detail">
    <div className="ds-config-selectors">
      <button className="btn btn-ghost ds-config-back" onClick={() => setOverview(true)}>{__uiText("components.MachineConfigView.overview.1", "Overview")}</button>
      <label>{__uiText("components.MachineConfigView.section.1", "Section")}<select aria-label={__uiText("components.MachineConfigView.section_aria.1", "Configuration section")} value={group} onChange={e => selectGroup(e.target.value)}>{groups.map(g => <option key={g} value={g}>{groupLabel(g)}</option>)}</select></label>
      {group === 'Axes' && <label>{__uiText("components.MachineConfigView.axis.1", "Axis")}<select aria-label={__uiText("components.MachineConfigView.axis_aria.1", "Axis")} value={axis} onChange={e => { setAxisSelection(e.target.value); resetDetail() }}>{axisOptions.map(a => <option key={a || 'general'} value={a}>{a ? a.toUpperCase() : __uiText("components.MachineConfigView.shared.1", "Shared axis settings")}</option>)}</select></label>}
      {details.length > 0 && <label>{__uiText("components.MachineConfigView.panel.1", "Panel")}<select aria-label={__uiText("components.MachineConfigView.panel_aria.1", "Configuration panel")} value={detail?.id ?? ''} onChange={e => { setDetailSelection(e.target.value); setPage(0) }}>{details.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}</select></label>}
    </div>
    {detail ? <>
      <div className="ds-config-detail-body">
        <ConfigurationDiagram detail={detail} axis={group === 'Axes' ? axis : ''} settings={settings} />
        <fieldset className="ds-config-fields" disabled={disabled} aria-label={detail.title}>
          {visible.rows.map(renderRow)}
        </fieldset>
      </div>
      <div className="ds-config-pagination">
        <button className="btn btn-ghost" disabled={visible.index === 0} onClick={() => setPage(visible.index - 1)}>{__uiText("components.MachineConfigView.previous.1", "Previous")}</button>
        <span className="font-mono" aria-live="polite">{visible.index + 1} / {visible.count}</span>
        <button className="btn btn-ghost" disabled={visible.index + 1 >= visible.count} onClick={() => setPage(visible.index + 1)}>{__uiText("components.MachineConfigView.next.1", "Next")}</button>
      </div>
    </> : <div className="ds-config-empty">{__uiText("components.MachineConfigView.empty.1", "No reported settings in this panel.")}</div>}
    <small className="ds-config-note">{disabled ? __uiText("components.MachineConfigView.readonly.1", "Read-only while disconnected, busy or refreshing.") : __uiText("components.MachineConfigView.save_note.1", "Save each edited value before changing panels. Changes apply to the controller; save to its config file when closing Settings.")}</small>
  </section>
}
