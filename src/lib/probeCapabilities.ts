import type { ControllerSettings, FluidNCSetting } from '../types'

type ProbeKind = 'probe' | 'toolsetter'
type ProbeCapabilities = Pick<ControllerSettings, 'hasProbe' | 'hasToolsetter'>
type ProbeCapabilityReport = { kind: ProbeKind; enabled: boolean }

/** Recognise assigned FluidNC input pins, never treating placeholders as hardware. */
export function isConfiguredProbePin(value: string): boolean {
  return /^(?:gpio|i2so|uart_channel\d+|pinext\d+)[._]\d+(?::(?:high|low|pu|pd|ds[0-3]))*$/i.test(value.trim())
}

export function parseProbeCapabilityLine(line: string): ProbeCapabilityReport | null {
  const match = line.match(/^\[MSG:INFO:\s*(Probe|Toolsetter)(\s+Pin)?\s*:?\s+(.+?)\]$/i)
  if (!match) return null
  const enabled = isConfiguredProbePin(match[3])
  // Unrelated probe informational messages must not erase a reported pin.
  if (!match[2] && !enabled && !/^(?:no[ _-]?pin|void(?:\.\d+)?|disabled)(?::.*)?$/i.test(match[3].trim())) return null
  return { kind: match[1].toLowerCase() as ProbeKind, enabled }
}

export function probeCapabilitiesFromStartup(text: string): ProbeCapabilities {
  const result: ProbeCapabilities = { hasProbe: undefined, hasToolsetter: undefined }
  for (const line of text.split('\n')) {
    const report = parseProbeCapabilityLine(line.trim())
    if (!report) continue
    result[report.kind === 'probe' ? 'hasProbe' : 'hasToolsetter'] = report.enabled
  }
  return result
}

/** Exact paths from the controller's reported configuration tree. Absent entries
 * leave the startup report unchanged; either explicit disabled report wins.
 * A conflicting assignment requires fresh controller evidence after reconnect. */
export function probeCapabilitiesFromConfig(settings: FluidNCSetting[], prior: ProbeCapabilities = {}): ProbeCapabilities {
  const result: ProbeCapabilities = {}
  for (const [path, key] of [['probe/pin', 'hasProbe'], ['probe/toolsetter_pin', 'hasToolsetter']] as const) {
    const entries = settings.filter(s => s.P.replace(/^\/+/, '').toLowerCase() === path)
    if (entries.length) result[key] = prior[key] !== false && entries.every(s => isConfiguredProbePin(s.V))
  }
  return result
}

export function probeCycleSupported(settings: ProbeCapabilities, cycle: string): boolean {
  return settings.hasProbe === true || (cycle === 'z-surface' && settings.hasToolsetter === true)
}
