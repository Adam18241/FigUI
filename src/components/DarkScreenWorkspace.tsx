import { useMachineStore } from '../store'
import { uiText as __uiText } from '../lib/i18n'
import { buildFullTabletTabs, type TabletTabId } from '../lib/tabletTabs'
import { DRO } from './DRO'
import { TabletJogPad, OverridesPanel, SpindlePanel } from './JogPad'
import { GCodeViewer } from './GCodeViewer'
import { JobControl } from './JobControl'
import { FileManager } from './FileManager'
import { Macros } from './Macros'
import { Terminal } from './Terminal'
import { PluginLauncher } from './PluginLauncher'
import type { Plugin } from '../types'

export function DarkScreenWorkspace({ tab, setTab, onSetup, onLaunchPanel }: {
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
  const group = ['files', 'macros', 'terminal', 'plugins'].includes(tab) ? 'files'
    : ['tooling', 'spindle', 'overrides'].includes(tab) ? 'tooling' : tab
  const primary = [
    { id: 'viewer' as const, label: __uiText("components.DarkScreenWorkspace.run.1", "Run") },
    { id: 'jog' as const, label: __uiText("components.DarkScreenWorkspace.jog.1", "Jog") },
    ...(hasProbe ? [{ id: 'probing' as const, label: label('probing') }] : []),
    { id: 'tooling' as const, label: __uiText("components.DarkScreenWorkspace.tools.1", "Tools") },
    { id: 'files' as const, label: label('files') },
  ]
  const original = () => setLayoutMode('tablet')
  return (
    <div className="ds-workspace">
      <nav className="ds-tabs">
        {primary.map(item => <button key={item.id} aria-pressed={group === item.id}
          onClick={() => setTab(item.id === 'tooling' && !hasTools ? 'overrides' : item.id)}>{item.label}</button>)}
        <button onClick={onSetup}>{__uiText("components.DarkScreenWorkspace.setup.1", "Setup")}</button>
      </nav>
      <div className="ds-content">
        <aside className="ds-left">
          <DRO isTablet />
          {tab !== 'viewer' && <JobControl />}
          {tab === 'viewer' && <OverridesPanel isTablet />}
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
          <div className="ds-panel" key={tab}>
            {tab === 'viewer' && <GCodeViewer isTablet className="h-full min-h-0" />}
            {tab === 'jog' && <TabletJogPad />}
            {tab === 'files' && <FileManager isTablet />}
            {tab === 'macros' && <Macros isTablet />}
            {tab === 'terminal' && <Terminal />}
            {tab === 'plugins' && <PluginLauncher isTablet onLaunchPanel={onLaunchPanel} activeLayout="tablet" />}
            {tab === 'spindle' && <SpindlePanel isTablet />}
            {tab === 'overrides' && <OverridesPanel isTablet />}
            {(tab === 'probing' || tab === 'tooling') && <div className="panel p-4 flex flex-col gap-3">
              <p>{__uiText("components.DarkScreenWorkspace.original_notice.1", "Use the original tablet layout for this operation until workspace lifecycle validation is complete.")}</p>
              <button className="btn btn-primary" onClick={original}>{__uiText("components.DarkScreenWorkspace.original.1", "Original tablet layout")}</button>
            </div>}
          </div>
        </section>
      </div>
    </div>
  )
}
