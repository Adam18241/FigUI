/** Schematic screen coordinates: X+ right, Y+ up, Z+ up. */
export function probeEdgeGeometry(horizontal: boolean, negative: boolean) {
  const start = negative ? (horizontal ? 78 : 42) : (horizontal ? 42 : 78)
  const face = negative ? (horizontal ? 40 : 80) : (horizontal ? 80 : 40)
  return { start, face, farSide: face < 60 ? 'low' as const : 'high' as const }
}
export function parseProbePreset(raw:string|null, fallback:number) {
  if(raw==null) return fallback
  try { const n:unknown=JSON.parse(raw);return typeof n==='number' && Number.isFinite(n) && n>=0?n:fallback }catch{return fallback}
}
