import { useEffect, useState } from 'react'
import { useMachineStore } from '../store'
import { useGCodeStore } from '../store/gcode'
import { useGCodeSenderStore } from '../store/gcodeSender'
import { Monitor, Crosshair, Target, Wrench, FolderOpen, Settings2, ListStart, TerminalSquare } from '../icons'
import { uiText as __uiText } from '../lib/i18n'
import { buildFullTabletTabs, type TabletTabId } from '../lib/tabletTabs'
import { DRO } from './DRO'
import { TabletJogPad, OverridesPanel, SpindlePanel } from './JogPad'
import { GCodeViewer } from './GCodeViewer'
import { ProbePanel } from './ProbePanel'
import { ManualATCPanel } from './ManualATCPanel'
import { JobControl } from './JobControl'
import { FileManager } from './FileManager'
import { Macros } from './Macros'
import { Terminal } from './Terminal'
import { PluginLauncher } from './PluginLauncher'
import { WorkspaceToolLibrary } from './WorkspaceToolLibrary'
import { parseWorkspaceTools, TOOL_STORAGE_KEY, type WorkspaceTool } from '../lib/workspaceTools'
import { OperationsPanel, type Stage } from './OperationsPanel'
import { initialCamDraft } from '../lib/cam'
import { formatFeedRate, feedUnitLabel } from '../lib/units'
import type { Plugin } from '../types'

function workspaceGroup(tab: TabletTabId) {
  return ['files', 'macros', 'plugins'].includes(tab) ? 'files'
    : ['tooling', 'tool-library', 'spindle', 'overrides'].includes(tab) ? 'tooling' : tab
}

export function WorkspaceNavigation({tab, setTab, onSettings, settingsOpen, probeActive}:{
  tab:TabletTabId; setTab:(tab:TabletTabId)=>void; onSettings:()=>void; settingsOpen:boolean; probeActive:boolean
}) {
  const group=workspaceGroup(tab)
  const primary=[
    {id:'viewer' as const,label:__uiText("components.DarkScreenWorkspace.run.1","Run"),Icon:Monitor},
    {id:'jog' as const,label:__uiText("components.DarkScreenWorkspace.setup.1","Setup"),Icon:Crosshair},
    {id:'probing' as const,label:__uiText("lib.tabletTabs.probing.2.fig13_1","Probing"),Icon:Target},
    {id:'tool-library' as const,label:__uiText("components.DarkScreenWorkspace.tools.1","Tools"),Icon:Wrench},
    {id:'operations' as const,label:__uiText("components.DarkScreenWorkspace.operations.1","Operations"),Icon:ListStart},
    {id:'files' as const,label:__uiText("lib.tabletTabs.files.2.fig13_1","Files"),Icon:FolderOpen},
    {id:'terminal' as const,label:__uiText("components.DarkScreenWorkspace.diagnostics.1","Diagnostics"),Icon:TerminalSquare},
  ]
  return <nav className="ds-tabs ds-primary" aria-label={__uiText("components.DarkScreenWorkspace.navigation.1","Machine workspace")}>
    {primary.map(item=><button key={item.id} aria-pressed={!settingsOpen&&(group===item.id||item.id==='tool-library'&&group==='tooling')} disabled={probeActive} onClick={()=>setTab(item.id)}><item.Icon size={17}/><span>{item.label}</span></button>)}
    <button onClick={onSettings} aria-pressed={settingsOpen} disabled={probeActive}><Settings2 size={17}/><span>{__uiText("components.Header.settings.1","Settings")}</span></button>
  </nav>
}

export function DarkScreenWorkspace({ tab, setTab, onLaunchPanel, probeActive, onProbeActiveChange }: {
  probeActive: boolean
  onProbeActiveChange: (active: boolean) => void
  tab: TabletTabId
  setTab: (tab: TabletTabId) => void
  onLaunchPanel?: (plugin: Plugin) => void
}) {
  const settings = useMachineStore(s => s.controllerSettings)
  const hasTools = settings.hasManualATC === true
  const tabs = buildFullTabletTabs(true, Boolean(settings.spindleMax), hasTools)
  const label = (id: TabletTabId) => tabs.find(t => t.id === id)?.label ?? id
  const [camDraft, setCamDraft] = useState(initialCamDraft)
  const [camStage,setCamStage]=useState<Stage>('geometry')
  const [camTool,setCamTool]=useState<WorkspaceTool|null>(null)
  const [preferZ,setPreferZ]=useState(false)
  const [cycleHost,setCycleHost]=useState<HTMLDivElement|null>(null)
  const [tools,setTools]=useState(()=>{try{return parseWorkspaceTools(localStorage.getItem(TOOL_STORAGE_KEY))}catch{return []}})
  function saveTools(next:WorkspaceTool[]) {
    try {localStorage.setItem(TOOL_STORAGE_KEY,JSON.stringify(next));setTools(next);return true}catch{return false}
  }
  function selectCamTool(tool:WorkspaceTool) {
    setCamDraft(old=>({...old,tool:String(tool.diameter)}));setCamTool(tool);setCamStage('cutting');setTab('operations')
  }
  const validTab = tab === 'operations' || tab === 'jog' || tab === 'tooling' || tab === 'tool-library' || tabs.some(t => t.id === tab)
  useEffect(() => {
    if (!validTab && !probeActive) setTab('viewer')
  }, [validTab, setTab, probeActive])
  const group = workspaceGroup(tab)
  const toolingTabs = [
    {id: 'tool-library' as const, label: __uiText('components.DarkScreenWorkspace.tool_library.1','Tool library')},
    {id: 'tooling' as const, label: __uiText("components.DarkScreenWorkspace.tool_setup.1", "Tool setup")},
    ...tabs.filter(t => ['spindle','overrides'].includes(t.id)),
  ]
  const machineState = useMachineStore(s=>s.status.state)
  return (
    <div className={`ds-workspace ds-workspace--${group}`}>
      <DRO isTablet layout="workspace" workspaceMotion={tab === 'jog'} workspaceLocked={probeActive}/>
      <div className={`ds-content ds-content--${group}`}>
        <section className="ds-main">
          {group === 'files' && <nav className="ds-tabs ds-subtabs">
            {(['files', 'macros', 'plugins'] as const).map(id =>
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label(id)}</button>)}
          </nav>}
          {group === 'tooling' && <nav className="ds-tabs ds-subtabs">
            {toolingTabs.map(t =>
              <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
          </nav>}
          <div className={`ds-panel ds-panel--${tab}`} key={tab}>
            {tab === 'viewer' && <GCodeViewer isTablet workspace workspaceControlsHost={cycleHost} className="flex-1 min-h-0" />}
            {tab === 'jog' && <><div className="panel-header">{__uiText('components.DarkScreenWorkspace.manual_jogging.1','Manual jogging')}</div><TabletJogPad layout="workspace" /></>}
            {tab === 'operations' && <OperationsPanel draft={camDraft} stage={camStage} onStage={setCamStage} camTool={camTool} onChange={next=>{if(next.tool!==camDraft.tool)setCamTool(null);setCamDraft(next)}} onTools={()=>setTab('tool-library')} onLoad={() => setTab('viewer')} />}
            {tab === 'files' && <FileManager isTablet workspace />}
            {tab === 'macros' && <Macros isTablet workspace />}
            {tab === 'terminal' && <div className="ds-diagnostics"><ControllerSummary/><div className="panel ds-diagnostic-terminal"><Terminal workspace /></div></div>}
            {tab === 'plugins' && <PluginLauncher isTablet workspace onLaunchPanel={onLaunchPanel} activeLayout="tablet" />}
            {tab === 'spindle' && <SpindlePanel className="panel ds-spindle" isTablet workspace />}
            {tab === 'overrides' && <OverridesPanel className="panel ds-overrides-full" isTablet workspace />}
            {tab === 'probing' && <ProbePanel isTablet embedded workspace preferZ={preferZ} onPreferredCycleHandled={()=>setPreferZ(false)} onCycleActiveChange={onProbeActiveChange} />}
            {tab === 'tool-library' && <WorkspaceToolLibrary tools={tools} onChange={saveTools} onUse={selectCamTool}/>}
            {tab === 'tooling' && <WorkspaceTools hasTools={hasTools} hasSpindle={Boolean(settings.spindleMax)} onProbe={()=>{setPreferZ(true);setTab('probing')}} onSpindle={()=>setTab('spindle')} onJog={()=>setTab('jog')}/>}

          </div>
        </section>
        {tab==='viewer' && <aside className="ds-run-side"><WorkspaceMachineContext onRun={()=>setTab('viewer')} inRun/><div className="panel ds-cycle"><div className="panel-header">{__uiText("components.DarkScreenWorkspace.cycle_control.1","Cycle control")}</div><div ref={setCycleHost} className="ds-cycle-host"/></div><div className="panel ds-machining"><div className="panel-header">{__uiText('components.DarkScreenWorkspace.machining.1','Machining')}</div><MachiningReadouts/><OverridesPanel className="panel ds-overrides" isTablet workspace /></div></aside>}
      </div>
      {!probeActive && (tab !== 'viewer' || machineState === 'Alarm') && <JobControl workspace />}
      <WorkspaceStatus tab={tab} />
    </div>
  )
}



// The file name is read from the job store, not inferred from the active tab or preview.
function WorkspaceMachineContext({onRun,inRun=false}: {onRun:()=>void;inRun?:boolean}) {
  const name = useGCodeStore(s=>s.fileName)
  const activeFile = useMachineStore(s=>s.connected && s.statusReceived ? s.status.sdFilename : undefined)
  const sender = useGCodeSenderStore(s=>s.phase)
  const active = !!activeFile || ['streaming','paused','draining'].includes(sender)
  const loading = useGCodeStore(s=>s.loading || s.isProcessing2D)
  const title = active ? __uiText("components.DarkScreenWorkspace.active_program.1", "Active program") : __uiText("components.DarkScreenWorkspace.loaded_program.1", "Loaded program")
  const file = activeFile || name
  return <div className="panel ds-program-context">
    <div className="ds-section-head">{title}</div>
    <strong className="ds-program-name" title={file || undefined}>{loading ? __uiText("components.OperationsPanel.loading.1.fig08_2", "Loading preview…") : file || __uiText("components.GCodeViewer.no_file_loaded.2.fig08_2","No file loaded")}</strong>
    {file && !inRun && <button className="btn btn-ghost" onClick={onRun}>{__uiText("components.DarkScreenWorkspace.open_run.1","View in Run")}</button>}
  </div>
}

function MachiningReadouts() {
  const rpm="rpm"
  const status=useMachineStore(s=>s.status), live=useMachineStore(s=>s.connected&&s.statusReceived), units=useMachineStore(s=>s.units)
  return <div className="ds-machining-values"><div><span>{__uiText("components.JogPad.prop_label.5","Feed")} · {feedUnitLabel(units)}</span><b>{live?formatFeedRate(status.feed,units):'—'}</b></div><div><span>{__uiText("lib.tabletTabs.spindle.1.fig08_1","Spindle")} · {rpm}</span><b>{live?status.spindle:'—'}</b></div></div>
}

function ControllerSummary() {
  const startupPending=useMachineStore(s=>s.startupPending)
  const status=useMachineStore(s=>s.status), live=useMachineStore(s=>s.connected&&s.statusReceived), connected=useMachineStore(s=>s.connected)
  const settings=useMachineStore(s=>s.controllerSettings)
  return <div className="panel ds-diagnostic-summary"><div className="panel-header">{__uiText('components.DarkScreenWorkspace.controller_summary.1','Controller status')}</div>
    <dl><dt>{__uiText("components.Header.connected.1","Connected")}</dt><dd>{connected?__uiText('components.DarkScreenWorkspace.connected.1','Yes'):__uiText('components.DarkScreenWorkspace.disconnected.1','No')}</dd>
    <dt>{__uiText("components.DarkScreenWorkspace.machine_state.1","Machine state")}</dt><dd>{live?status.state:'—'}</dd>
    <dt>{__uiText("components.DarkScreenWorkspace.active_inputs.1","Active inputs")}</dt><dd>{live?(status.pinState||'—'):'?'}</dd>
    <dt>{__uiText("components.ProbePanel.workspace_input.1","Probe input")}</dt><dd>{!live||startupPending||settings.hasProbe!==true&&settings.hasToolsetter!==true?__uiText("components.ProbePanel.not_confirmed.1","Not confirmed"):status.pinState.includes('P')?__uiText("components.ProbePanel.workspace_triggered.1","Triggered"):__uiText("components.ProbePanel.workspace_inactive.1","Inactive")}</dd>
    <dt>{__uiText("components.DarkScreenWorkspace.alarm.1","Alarm")}</dt><dd>{live&&status.state==='Alarm'?(status.alarmName||status.alarmCode||'—'):'—'}</dd></dl>
  </div>
}

function WorkspaceStatus({tab}: {tab:TabletTabId}) {
  const status = useMachineStore(s=>s.status)
  const live = useMachineStore(s=>s.connected && s.statusReceived)
  const connected = useMachineStore(s=>s.connected)
  const file = useGCodeStore(s=>s.fileName)
  const path = useGCodeStore(s=>s.loadedPath)
  const active = useGCodeSenderStore(s=>['streaming','paused','draining'].includes(s.phase))
  const pinnedName = live ? status.sdFilename || (active ? file : null) : null
  const hasProgram = Boolean(pinnedName || file)
  const sd = 'SD'
  return <footer className="ds-status-strip" dir="ltr" role="status"><div className="ds-connection"><span className={live?"ds-live-dot":"ds-stale-dot"}/><strong>{connected?(live?__uiText("components.Header.connected.1.fig13_1","Connected"):__uiText("components.Header.workspace_waiting.1","Waiting for status")):__uiText("components.ProbePanel.controller_offline.1.fig08_2","Controller offline")}</strong></div>
    {(tab === 'viewer' || pinnedName) ? <div className="ds-status-job"><span>{pinnedName ? __uiText("components.DarkScreenWorkspace.active_program.1.fig08_2","Active program") : __uiText("components.DarkScreenWorkspace.loaded_program.1.fig08_2","Loaded program")}</span><strong title={pinnedName || file || undefined}>{pinnedName || file || __uiText("components.GCodeViewer.no_file_loaded.2.fig08_3","No file loaded")}</strong>{hasProgram && <span>{(status.sdFilename && live) || (path && /^\/?sd\//i.test(path)) ? sd : path ? __uiText("components.DarkScreenWorkspace.controller_file.1","Controller") : __uiText("components.GCodeViewer.local.1.fig08_2","Local")}</span>}</div> : <div className="ds-status-job"><span>{__uiText("components.DarkScreenWorkspace.controller_mode.1","Modes")}</span><strong>{live ? [status.gcodeModes?.distance, status.gcodeModes?.plane, status.gcodeModes?.units].filter(Boolean).join(' · ') || '—' : '—'}</strong></div>}
    {tab==='viewer' && <div className="ds-status-modes"><span>{__uiText("components.DarkScreenWorkspace.modes_fig09.1","Modes")}</span><strong>{live ? [status.gcodeModes?.distance,status.gcodeModes?.plane,status.gcodeModes?.units].filter(Boolean).join(' · ') || '—' : '—'}</strong></div>}
    <div><span>{__uiText("components.DarkScreenWorkspace.active_inputs.1.fig13_1","Active inputs")}</span><strong className={live && status.pinState ? 'ds-status-warning' : ''}>{live ? status.pinState || '—' : '?'}</strong></div>
    <div><span>{__uiText("components.DRO.active_tool.1.fig08_2","Active tool")}</span><strong>{live && status.gcodeModes?.tool != null ? 'T'+status.gcodeModes.tool : '—'}</strong></div>
  </footer>
}

function WorkspaceTools({hasTools,hasSpindle,onProbe,onSpindle,onJog}: {hasTools:boolean;hasSpindle:boolean;onProbe:()=>void;onSpindle:()=>void;onJog:()=>void}) {
  const tool = useMachineStore(s=>s.connected && s.statusReceived ? s.status.gcodeModes?.tool : undefined)
  const settings = useMachineStore(s=>s.controllerSettings)
  return <div className="panel ds-tool-setup">
    <div className="ds-tool-overview">
      <div className="ds-tool-illustration" aria-hidden="true">
        <svg viewBox="0 0 180 200"><rect x="67" y="9" width="46" height="68" rx="2" fill="var(--elevated)" stroke="var(--text-muted)" strokeWidth="1.5"/><path d="M72 77 H108 L103 110 H77Z" fill="var(--elevated)" stroke="var(--text-muted)" strokeWidth="1.5"/><path d="M86 110 V162 L94 162 V110" stroke="var(--accent)" fill="var(--accent)" fillOpacity=".2" strokeWidth="2"/><path d="M86 116 L94 126 M86 130 L94 140 M86 144 L94 154" stroke="var(--accent)" strokeWidth="1.5"/><rect x="26" y="172" width="128" height="13" fill="var(--elevated)" stroke="var(--text-muted)"/><path d="M90 164 V171 M18 172 H162" stroke="var(--warn)" strokeDasharray="4 3"/><path d="M122 144 V172 M118 144 H126 M118 172 H126" stroke="var(--text-muted)"/></svg>
        <span>{__uiText("components.DarkScreenWorkspace.tool_reference.1","Tool reference")}</span>
      </div>
      <div className="ds-tool-data">
        <div><span>{__uiText("components.DRO.active_tool.1.fig08_3","Active tool")}</span><strong>{tool != null ? 'T'+tool : '—'}</strong></div>
        <div><span>{__uiText("components.ManualATCPanel.manual_atc.1.fig08_2","Manual ATC")}</span><strong>{hasTools ? __uiText("components.DarkScreenWorkspace.reported.1","Reported") : __uiText("components.DarkScreenWorkspace.not_reported.1","Not reported")}</strong></div>
        <div><span>{__uiText("components.DarkScreenWorkspace.toolsetter.1","Toolsetter")}</span><strong>{settings.hasToolsetter === true ? __uiText("components.DarkScreenWorkspace.reported.1.fig08_2","Reported") : __uiText("components.DarkScreenWorkspace.not_reported.1.fig08_2","Not reported")}</strong></div>
        <div><span>{__uiText("lib.tabletTabs.spindle.1.fig08_2","Spindle")}</span><strong>{hasSpindle ? __uiText("components.DarkScreenWorkspace.reported.1.fig08_3","Reported") : __uiText("components.DarkScreenWorkspace.not_reported.1.fig08_3","Not reported")}</strong></div>
      </div>
    </div>
    <div className="ds-tool-actions">
      <button className="btn btn-ghost" onClick={onJog}>{__uiText("components.DarkScreenWorkspace.jog_to_reference.1","Position / zero in Setup")}</button>
      <button className="btn btn-ghost" onClick={onProbe}>{__uiText("components.DarkScreenWorkspace.probe_z_reference.1","Probe Z reference")}</button>
      {hasSpindle && <button className="btn btn-ghost" onClick={onSpindle}>{__uiText("components.DarkScreenWorkspace.spindle_control.1","Spindle control")}</button>}
    </div>
    {hasTools ? <ManualATCPanel isTablet workspace/> : <p className="ds-tool-notice">{__uiText("components.DarkScreenWorkspace.manual_tool_notice.1","Manual tool-change support is not reported. Set the tool reference using Setup or the available probing cycle.")}</p>}
  </div>
}
