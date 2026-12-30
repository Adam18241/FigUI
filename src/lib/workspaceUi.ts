/** Pure policy helpers for the dedicated operating workspace. */
export interface WorkspaceMotionState {
  connected: boolean
  statusReceived: boolean
  state: string
  resetting: boolean
  starting: boolean
  jobTracked: boolean
  senderBusy: boolean
  atcBusy: boolean
  sdFilename?: string
  axisPending?: boolean
}
export function workspaceMotionPermissions(s: WorkspaceMotionState) {
  const available = s.connected && s.statusReceived && !s.resetting && !s.starting
    && !s.jobTracked && !s.senderBusy && !s.atcBusy && !s.sdFilename && !s.axisPending
  return {
    position: available && s.state === 'Idle',
    home: available && (s.state === 'Idle' || s.state === 'Alarm'),
  }
}
/** Page capacity from the actual list viewport, retaining a minimum of one item. */
export function workspacePage(total: number, page: number, capacity: number) {
  const size = Math.max(1, Math.floor(capacity) || 1)
  const pages = Math.max(1, Math.ceil(total / size))
  const index = Math.max(0, Math.min(page, pages - 1))
  return { index, pages, start: index * size, end: Math.min(total, (index + 1) * size) }
}
