import { useEffect, useState } from 'react'
import { useMachineStore } from '../store'
import { useGCodeStore } from '../store/gcode'
import { useGCodeSenderStore } from '../store/gcodeSender'
import { Monitor, Crosshair, Target, Wrench, FolderOpen, Settings2, ListStart } from '../icons'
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
import { useViewportMetrics } from '../lib/viewport'
import type { Plugin } from '../types'

export function DarkScreenWorkspace({ tab, setTab, onSetup, onLaunchPanel, probeActive, onProbeActiveChange, setupOpen = false }: {
  setupOpen?: boolean
  probeActive: boolean
  onProbeActiveChange: (active: boolean) => void
  tab: TabletTabId
  setTab: (tab: TabletTabId) => void
  onSetup: () => void
  onLaunchPanel?: (plugin: Plugin) => void
}) {
  const settings = useMachineStore(s => s.controllerSettings)
  const hasProbe = Boolean(settings.hasProbe || settings.hasToolsetter)
  const hasTools = settings.hasManualATC === true
  const tabs = buildFullTabletTabs(hasProbe, Boolean(settings.spindleMax), hasTools)
  const label = (id: TabletTabId) => tabs.find(t => t.id === id)?.label ?? id
  const [camDraft, setCamDraft] = useState(initialCamDraft)
  const [camStage,setCamStage]=useState<Stage>('geometry')
  const [camTool,setCamTool]=useState<WorkspaceTool|null>(null)
  const [preferZ,setPreferZ]=useState(false)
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
  const group = ['files', 'macros', 'terminal', 'plugins'].includes(tab) ? 'files'
    : ['tooling', 'tool-library', 'spindle', 'overrides'].includes(tab) ? 'tooling' : tab
  const primary = [
    { id: 'viewer' as const, label: __uiText("components.DarkScreenWorkspace.run.1", "Run"), Icon: Monitor },
    { id: 'jog' as const, label: __uiText("components.DarkScreenWorkspace.jog.1", "Jog"), Icon: Crosshair },
    ...(hasProbe ? [{ id: 'probing' as const, label: label('probing'), Icon: Target }] : []),
    { id: 'operations' as const, label: __uiText('components.DarkScreenWorkspace.operations.1', 'Operations'), Icon: ListStart },
    { id: 'tool-library' as const, label: __uiText("components.DarkScreenWorkspace.tools.1", "Tools"), Icon: Wrench },
    { id: 'files' as const, label: label('files'), Icon: FolderOpen },
  ]
  const toolingTabs = [
    {id: 'tool-library' as const, label: __uiText('components.DarkScreenWorkspace.tool_library.1','Tool library')},
    {id: 'tooling' as const, label: __uiText("components.DarkScreenWorkspace.tool_setup.1", "Tool setup")},
    ...tabs.filter(t => ['spindle','overrides'].includes(t.id)),
  ]
  const machineState = useMachineStore(s=>s.status.state)
  const axes = useMachineStore(s=>s.axes)
  const viewport = useViewportMetrics()
  const compactManyAxes = axes > 3 && (viewport.visualViewportHeight ?? viewport.innerHeight) < 760
  const setPageTab = (id: TabletTabId) => { setTab(id) }
  return (
    <div className="ds-workspace">
      <nav className="ds-tabs ds-primary" aria-label={__uiText('components.DarkScreenWorkspace.navigation.1','Machine workspace')}>
        {primary.map(item => <button key={item.id} aria-pressed={!setupOpen && (group === item.id || item.id==='tool-library' && group==='tooling')} disabled={probeActive}
          onClick={() => setPageTab(item.id)}><item.Icon size={19}/><span>{item.label}</span></button>)}
        <button onClick={onSetup} aria-pressed={setupOpen} disabled={probeActive}><Settings2 size={19}/><span>{__uiText("components.DarkScreenWorkspace.setup.1", "Setup")}</span></button>
      </nav>
      <div className={`ds-content ds-content--${group}`}>
        <aside className="ds-left" ref={node => { if (node) node.inert = probeActive }}>
          <DRO isTablet layout="workspace" workspaceMotion={tab === 'jog'} />
          {tab === 'viewer' && (compactManyAxes ? <button className="btn btn-ghost ds-more-overrides" onClick={()=>setTab('overrides')}>{__uiText('components.DarkScreenWorkspace.open_overrides.1','Feed / spindle overrides')}</button> : <OverridesPanel className="panel ds-overrides" isTablet workspace />)}
          {tab !== 'jog' && tab !== 'viewer' && <WorkspaceMachineContext onRun={()=>setTab('viewer')}/>}
        </aside>
        <section className="ds-main">
          {group === 'files' && <nav className="ds-tabs ds-subtabs">
            {(['files', 'macros', 'terminal', 'plugins'] as const).map(id =>
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label(id)}</button>)}
          </nav>}
          {group === 'tooling' && <nav className="ds-tabs ds-subtabs">
            {toolingTabs.map(t =>
              <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
          </nav>}
          <div className={`ds-panel ds-panel--${tab}`} key={tab}>
            {tab === 'viewer' && <GCodeViewer isTablet workspace className="flex-1 min-h-0" />}
            {tab === 'jog' && <TabletJogPad layout="workspace" />}
            {tab === 'operations' && <OperationsPanel draft={camDraft} stage={camStage} onStage={setCamStage} camTool={camTool} onChange={next=>{if(next.tool!==camDraft.tool)setCamTool(null);setCamDraft(next)}} onTools={()=>setTab('tool-library')} onLoad={() => setTab('viewer')} />}
            {tab === 'files' && <FileManager isTablet workspace />}
            {tab === 'macros' && <Macros isTablet workspace />}
            {tab === 'terminal' && <Terminal workspace />}
            {tab === 'plugins' && <PluginLauncher isTablet workspace onLaunchPanel={onLaunchPanel} activeLayout="tablet" />}
            {tab === 'spindle' && <SpindlePanel className="panel ds-spindle" isTablet workspace />}
            {tab === 'overrides' && <OverridesPanel className="panel ds-overrides-full" isTablet workspace />}
            {tab === 'probing' && <ProbePanel isTablet embedded workspace preferZ={preferZ} onPreferredCycleHandled={()=>setPreferZ(false)} onCycleActiveChange={onProbeActiveChange} />}
            {tab === 'tool-library' && <WorkspaceToolLibrary tools={tools} onChange={saveTools} onUse={selectCamTool}/>}
            {tab === 'tooling' && <WorkspaceTools hasTools={hasTools} hasProbe={hasProbe} hasSpindle={Boolean(settings.spindleMax)} onProbe={()=>{setPreferZ(true);setTab('probing')}} onSpindle={()=>setTab('spindle')} onJog={()=>setTab('jog')}/>}

          </div>
        </section>
      </div>
      {!probeActive && (tab !== 'viewer' || machineState === 'Alarm') && <JobControl workspace />}
      <WorkspaceStatus tab={tab} />
    </div>
  )
}



// The file name is read from the job store, not inferred from the active tab or preview.
function WorkspaceMachineContext({onRun}: {onRun:()=>void}) {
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
    {file && <button className="btn btn-ghost" onClick={onRun}>{__uiText("components.DarkScreenWorkspace.open_run.1","View in Run")}</button>}
  </div>
}

function WorkspaceStatus({tab}: {tab:TabletTabId}) {
  const status = useMachineStore(s=>s.status)
  const live = useMachineStore(s=>s.connected && s.statusReceived)
  const file = useGCodeStore(s=>s.fileName)
  const path = useGCodeStore(s=>s.loadedPath)
  const active = useGCodeSenderStore(s=>['streaming','paused','draining'].includes(s.phase))
  const pinnedName = live ? status.sdFilename || (active ? file : null) : null
  const hasProgram = Boolean(pinnedName || file)
  const sd = 'SD'
  return <footer className="ds-status-strip" dir="ltr" role="status">
    {(tab === 'viewer' || pinnedName) ? <div className="ds-status-job"><span>{pinnedName ? __uiText("components.DarkScreenWorkspace.active_program.1.fig08_2","Active program") : __uiText("components.DarkScreenWorkspace.loaded_program.1.fig08_2","Loaded program")}</span><strong title={pinnedName || file || undefined}>{pinnedName || file || __uiText("components.GCodeViewer.no_file_loaded.2.fig08_3","No file loaded")}</strong>{hasProgram && <span>{(status.sdFilename && live) || (path && /^\/?sd\//i.test(path)) ? sd : path ? __uiText("components.DarkScreenWorkspace.controller_file.1","Controller") : __uiText("components.GCodeViewer.local.1.fig08_2","Local")}</span>}</div> : <div className="ds-status-job"><span>{__uiText("components.DarkScreenWorkspace.controller_mode.1","Modes")}</span><strong>{live ? [status.gcodeModes?.distance, status.gcodeModes?.plane, status.gcodeModes?.units].filter(Boolean).join(' · ') || '—' : '—'}</strong></div>}
    {tab==='viewer' && <div className="ds-status-modes"><span>{__uiText("components.DarkScreenWorkspace.modes_fig09.1","Modes")}</span><strong>{live ? [status.gcodeModes?.distance,status.gcodeModes?.plane,status.gcodeModes?.units].filter(Boolean).join(' · ') || '—' : '—'}</strong></div>}
    <div><span>{__uiText("components.DarkScreenWorkspace.active_inputs.1","Active inputs")}</span><strong className={live && status.pinState ? 'ds-status-warning' : ''}>{live ? status.pinState || '—' : '?'}</strong></div>
    <div><span>{__uiText("components.DRO.active_tool.1.fig08_2","Active tool")}</span><strong>{live && status.gcodeModes?.tool != null ? 'T'+status.gcodeModes.tool : '—'}</strong></div>
  </footer>
}

function WorkspaceTools({hasTools,hasProbe,hasSpindle,onProbe,onSpindle,onJog}: {hasTools:boolean;hasProbe:boolean;hasSpindle:boolean;onProbe:()=>void;onSpindle:()=>void;onJog:()=>void}) {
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
      <button className="btn btn-ghost" onClick={onJog}>{__uiText("components.DarkScreenWorkspace.jog_to_reference.1","Position / zero in Jog")}</button>
      {hasProbe && <button className="btn btn-ghost" onClick={onProbe}>{__uiText("components.DarkScreenWorkspace.probe_z_reference.1","Probe Z reference")}</button>}
      {hasSpindle && <button className="btn btn-ghost" onClick={onSpindle}>{__uiText("components.DarkScreenWorkspace.spindle_control.1","Spindle control")}</button>}
    </div>
    {hasTools ? <ManualATCPanel isTablet workspace/> : <p className="ds-tool-notice">{__uiText("components.DarkScreenWorkspace.manual_tool_notice.1","Manual tool-change support is not reported. Set the tool reference using Jog or the available probing cycle.")}</p>}
  </div>
}
