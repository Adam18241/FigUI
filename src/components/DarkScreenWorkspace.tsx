import { useEffect, useState } from 'react'
import { useMachineStore } from '../store'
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
import { OperationsPanel } from './OperationsPanel'
import { initialCamDraft } from '../lib/cam'
import type { Plugin } from '../types'

export function DarkScreenWorkspace({ tab, setTab, onSetup, onLaunchPanel, probeActive, onProbeActiveChange }: {
  probeActive: boolean
  onProbeActiveChange: (active: boolean) => void
  tab: TabletTabId
  setTab: (tab: TabletTabId) => void
  onSetup: () => void
  onLaunchPanel?: (plugin: Plugin) => void
}) {
  const settings = useMachineStore(s => s.controllerSettings)
  const setLayoutMode = useMachineStore(s => s.setLayoutMode)
  const hasProbe = Boolean(settings.hasProbe || settings.hasToolsetter)
  const hasTools = settings.hasManualATC === true
  const tabs = buildFullTabletTabs(hasProbe, Boolean(settings.spindleMax), hasTools)
  const label = (id: TabletTabId) => tabs.find(t => t.id === id)?.label ?? id
  const [camDraft, setCamDraft] = useState(initialCamDraft)
  const validTab = tab === 'operations' || tab === 'jog' || tabs.some(t => t.id === tab)
  useEffect(() => {
    if (!validTab && !probeActive) setTab('viewer')
  }, [validTab, setTab, probeActive])
  const group = ['files', 'macros', 'terminal', 'plugins'].includes(tab) ? 'files'
    : ['tooling', 'spindle', 'overrides'].includes(tab) ? 'tooling' : tab
  const primary = [
    { id: 'viewer' as const, label: __uiText("components.DarkScreenWorkspace.run.1", "Run") },
    { id: 'jog' as const, label: __uiText("components.DarkScreenWorkspace.jog.1", "Jog") },
    ...(hasProbe ? [{ id: 'probing' as const, label: label('probing') }] : []),
    { id: 'operations' as const, label: __uiText('components.DarkScreenWorkspace.operations.1', 'Operations') },
    { id: 'tooling' as const, label: __uiText("components.DarkScreenWorkspace.tools.1", "Tools") },
    { id: 'files' as const, label: label('files') },
  ]
  const original = () => setLayoutMode('tablet')
  return (
    <div className="ds-workspace">
      <nav className="ds-tabs ds-primary">
        {primary.map(item => <button key={item.id} aria-pressed={group === item.id} disabled={probeActive}
          onClick={() => setTab(item.id === 'tooling' && !hasTools ? 'overrides' : item.id)}>{item.label}</button>)}
        <button onClick={onSetup} disabled={probeActive}>{__uiText("components.DarkScreenWorkspace.setup.1", "Setup")}</button>
      </nav>
      <div className={`ds-content ds-content--${group}`}>
        <aside className="ds-left" ref={node => { if (node) node.inert = probeActive }}>
          <DRO isTablet layout="workspace" />
          {tab !== 'viewer' && <JobControl />}
          {(tab === 'viewer' || tab === 'jog') && <OverridesPanel className="panel ds-overrides" isTablet />}
        </aside>
        <section className="ds-main">
          {group === 'files' && <nav className="ds-tabs ds-subtabs">
            {(['files', 'macros', 'terminal', 'plugins'] as const).map(id =>
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label(id)}</button>)}
          </nav>}
          {group === 'tooling' && <nav className="ds-tabs ds-subtabs">
            {tabs.filter(t => ['tooling', 'spindle', 'overrides'].includes(t.id)).map(t =>
              <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
          </nav>}
          <div className={`ds-panel ds-panel--${tab}`} key={tab}>
            {tab === 'viewer' && <GCodeViewer isTablet className="flex-1 min-h-0" />}
            {tab === 'jog' && <TabletJogPad />}
            {tab === 'operations' && <OperationsPanel draft={camDraft} onChange={setCamDraft} onLoad={() => setTab('viewer')} />}
            {tab === 'files' && <FileManager isTablet workspace />}
            {tab === 'macros' && <Macros isTablet />}
            {tab === 'terminal' && <Terminal />}
            {tab === 'plugins' && <PluginLauncher isTablet onLaunchPanel={onLaunchPanel} activeLayout="tablet" />}
            {tab === 'spindle' && <SpindlePanel className="panel" isTablet />}
            {tab === 'overrides' && <OverridesPanel className="panel" isTablet />}
            {tab === 'probing' && <ProbePanel isTablet embedded workspace onCycleActiveChange={onProbeActiveChange} />}
            {tab === 'tooling' && hasTools && <ManualATCPanel isTablet />}
            {tab === 'tooling' && !hasTools && <div className="panel p-4 flex flex-col gap-3">
              <p>{__uiText("components.DarkScreenWorkspace.original_notice.1", "Use the original tablet layout for this operation until workspace lifecycle validation is complete.")}</p>
              <button className="btn btn-primary" onClick={original}>{__uiText("components.DarkScreenWorkspace.original.1", "Original tablet layout")}</button>
            </div>}
          </div>
        </section>
      </div>
    </div>
  )
}

