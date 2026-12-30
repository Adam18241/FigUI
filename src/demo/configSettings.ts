import type { FluidNCSetting } from '../types.ts'

// Explicitly simulated settings; this module is only imported by demo transport.
export function makeDemoTreeSettings(): FluidNCSetting[] {
  const rows: FluidNCSetting[] = []
  const add = (P: string, T: string, V: string, M?: string, S?: string, O?: FluidNCSetting['O']) => rows.push({ F: 'tree', P: '/' + P, T, V, H: P, M, S, O })
  const numeric = (p: string, value: number, min = 0, max = 100000) => add(p, 'R', String(value), String(min), String(max))
  const bool = (p: string, value: boolean) => add(p, 'B', String(value), undefined, undefined, [{ False: 0 }, { True: 1 }])
  const str = (p: string, value: string) => add(p, 'S', value)
  str('name', 'FigUI Demo Machine')
  str('axes/shared_stepper_disable_pin', 'gpio.2')
  for (const [axis, steps, rate, acceleration, travel, step, dir, limit] of [
    ['x', 200, 5000, 200, 300, 12, 14, 32],
    ['y', 200, 5000, 200, 300, 26, 27, 33],
    ['z', 400, 1500, 80, 100, 15, 4, 25],
  ] as const) {
    const p = `axes/${axis}`
    numeric(`${p}/steps_per_mm`, steps, 1)
    numeric(`${p}/max_rate_mm_per_min`, rate, 1)
    numeric(`${p}/acceleration_mm_per_sec2`, acceleration, 1)
    numeric(`${p}/max_travel_mm`, travel, 1)
    bool(`${p}/soft_limits`, false)
    add(`${p}/homing/cycle`, 'I', axis === 'z' ? '1' : '2', '0', '6')
    bool(`${p}/homing/positive_direction`, axis === 'z')
    numeric(`${p}/homing/mpos_mm`, 0, -100000)
    numeric(`${p}/homing/feed_mm_per_min`, 100, 1)
    numeric(`${p}/homing/seek_mm_per_min`, 500, 1)
    str(`${p}/motor0/limit_neg_pin`, axis !== 'z' ? `gpio.${limit}:low:pu` : 'no_pin')
    str(`${p}/motor0/limit_pos_pin`, axis === 'z' ? `gpio.${limit}:low:pu` : 'no_pin')
    str(`${p}/motor0/limit_all_pin`, 'no_pin')
    bool(`${p}/motor0/hard_limits`, false)
    numeric(`${p}/motor0/pulloff_mm`, 2)
    str(`${p}/motor0/stepstick/step_pin`, `gpio.${step}`)
    str(`${p}/motor0/stepstick/direction_pin`, `gpio.${dir}`)
  }
  str('PWM/output_pin', 'gpio.13')
  str('PWM/enable_pin', 'no_pin')
  str('PWM/direction_pin', 'no_pin')
  numeric('PWM/pwm_hz', 5000, 1)
  str('PWM/speed_map', '0=0% 24000=100%')
  str('probe/pin', 'gpio.34:low')
  str('probe/toolsetter_pin', 'no_pin')
  bool('probe/check_mode_start', false)
  bool('probe/hard_stop', false)
  return rows
}

/** Match only a known demo ESP401 path; unknown settings must not appear saved. */
export function applyDemoSetting(settings: FluidNCSetting[], command: string): boolean {
  const match = command.match(/^\[ESP401\]P=(\S+) T=(\S+) V=(.+)$/s)
  if (!match) return false
  const setting = settings.find(s => s.P === match[1] && s.T === match[2])
  if (!setting) return false
  setting.V = match[3].replace(/\\(.)/g, '$1')
  return true
}
