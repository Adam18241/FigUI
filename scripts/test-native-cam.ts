import assert from 'node:assert/strict'
import { CAM_KINDS, generateCam, initialCamDraft, camControllerIssues, canHandoffCam } from '../src/lib/cam.ts'
import type { CamDraft, CamPlan } from '../src/lib/cam.ts'
import { parseGCode } from '../src/lib/gcode.ts'
const base = initialCamDraft()
function plan(fields: Partial<CamDraft> = {}): CamPlan {
  const result = generateCam({...base, ...fields})
  assert.ok(result.ok, result.ok ? '' : JSON.stringify(result.issues))
  return result.plan
}
function invalid(fields: Partial<CamDraft>, code: string) {
  const result = generateCam({...base, ...fields})
  assert.ok(!result.ok && result.issues.some(i => i.code === code))
}
const near = (a: number, b: number, tolerance = 0.0002) => assert.ok(Math.abs(a-b) <= tolerance, `${a} != ${b}`)

// Every exported XY path is derived directly from the preview moves. Each
// horizontal rapid follows a Z-only retract; every path ends at clearance.
for(const kind of CAM_KINDS) {
  const p = plan({kind, depth:'1.1',stepDown:'0.4', wcs:'G55'})
  assert.equal(p.layers,3)
  assert.equal(p.bounds.minZ,-1.1)
  assert.match(p.text,/G21 G90 G17 G94 G40 G80\nG55\nM5\nG0 Z5\nM3 S10000\n/)
  assert.match(p.text,/G0 Z5\nM5\nM30\n$/)
  assert.ok(!/\b(?:G8[123]|G53|G28|G92|M6)\b/.test(p.text))
  const commands = p.text.split('\n').filter(l=>/^(?:G0|G1)\s/.test(l))
  assert.equal(commands.length,p.moves.length+1)
  let state={x:0,y:0,z:5}
  for (let i=0;i<p.moves.length;i++) {
    const m=p.moves[i], cmd=commands[i+1]
    const words=Object.fromEntries([...cmd.matchAll(/([XYZF])(-?\d+(?:\.\d+)?)/g)].map(match=>[match[1],Number(match[2])]))
    if(cmd.startsWith('G0') && ('X' in words || 'Y' in words)) { assert.equal(state.z,p.clearance);assert.ok(!('Z' in words)) }
    if(m.kind==='plunge') { assert.equal(words.F,p.plunge);assert.ok(!('X' in words || 'Y' in words)) }
    if(m.kind==='cut') { assert.equal(words.F,p.feed);assert.ok(state.z<0) }
    state={x:words.X??state.x,y:words.Y??state.y,z:words.Z??state.z}
    assert.deepEqual(state,{x:m.x,y:m.y,z:m.z})
  }
  const parsed=parseGCode(p.text)
  assert.ok(parsed.segments.length>0)
  near(parsed.bounds.minZ,p.bounds.minZ)
  near(parsed.bounds.maxZ,p.clearance)
}
// Offset and shape bounds.
const face=plan({kind:'face',x:'10',y:'20',length:'40',width:'20'})
assert.deepEqual(face.bounds,{minX:7,maxX:53,minY:20,maxY:40,minZ:-1,maxZ:5})
const outer=plan({kind:'contour',side:'outside'})
assert.equal(outer.bounds.minX,-3);assert.equal(outer.bounds.maxY,33)
const inner=plan({kind:'contour',side:'inside'})
assert.equal(inner.bounds.minX,3);assert.equal(inner.bounds.maxY,27)
const pocket=plan({kind:'pocket'})
assert.equal(pocket.bounds.minX,3);assert.equal(pocket.bounds.maxX,47)
const slot=plan({kind:'slot',length:'30',width:'8',tool:'8',stepOver:'4'})
assert.equal(slot.bounds.minX,4);assert.equal(slot.bounds.maxX,26);assert.equal(slot.bounds.minY,4);assert.equal(slot.bounds.maxY,4)
const wide=plan({kind:'slot',length:'30',width:'12',tool:'6',stepOver:'2'})
assert.ok(wide.bounds.minX>=3 && wide.bounds.maxX<=27 && wide.bounds.minY>=3 && wide.bounds.maxY<=9)
const bore=plan({kind:'bore',diameter:'20',tool:'6',stepOver:'2'})
assert.ok(bore.moves.every(m=>Math.hypot(m.x,m.y)<=7.0001))
const pattern=plan({kind:'pattern',count:'4',pitchDiameter:'40',angle:'90',depth:'3',stepDown:'1'})
assert.equal(pattern.outlines.length,4)
assert.equal(pattern.holeCount,4)
assert.equal(pattern.moves.filter(m=>m.kind==='plunge').length,12)
assert.deepEqual(pattern.outlines.map(o=>[o.x,o.y]),[[0,20],[-20,0],[0,-20],[20,0]])
assert.ok(pattern.moves.every((m,i)=>m.kind!=='plunge'||pattern.moves[i-1].z===5))
assert.equal(plan({kind:'drill', feed:'junk',stepOver:'junk',x:'0,5'}).bounds.minX,0.5)
// Reject impossible, malformed, excessive and overlapping inputs.
invalid({depth:'0'},'range');invalid({depth:'Infinity'},'number');invalid({tool:'bad'},'number')
invalid({stepOver:'7'},'stepover');invalid({kind:'pocket',width:'5'},'tool-fit');invalid({kind:'contour',side:'inside',width:'6'},'tool-fit')
invalid({kind:'slot',length:'5',width:'8'},'slot-length');invalid({kind:'slot',width:'5'},'tool-fit');invalid({kind:'bore',diameter:'6'},'tool-fit')
invalid({kind:'pattern',pitchDiameter:'5',count:'10'},'overlap');invalid({kind:'pattern',count:'2.5'},'whole')
invalid({kind:'face',depth:'100',stepDown:'0.01'},'complexity');invalid({kind:'face', width:'1000',stepOver:'0.01'},'complexity')
invalid({kind:'bore',diameter:'10000',tool:'6',stepOver:'0.01'},'complexity')
assert.deepEqual(camControllerIssues(face,{maxRateX:100,spindleMax:9000,maxTravelX:30,laserMode:true}).map(i=>i.code),['laser','spindle-limit','feed-limit','travel-limit'])
assert.deepEqual(camControllerIssues(face,{}),[])
const ready={connected:true,statusReceived:true,state:'Idle',resetPending:false,jobTracked:false,senderActive:false,loading:false,uploading:false}
assert.equal(canHandoffCam(ready),true)
for(const p of [{state:'Jog'},{state:'Alarm'},{sdFilename:'job.nc'},{jobTracked:true},{senderActive:true},{connected:false},{statusReceived:false},{uploading:true},{loading:true},{resetPending:true}]) assert.equal(canHandoffCam({...ready,...p}),false)
console.log('Native CAM geometry, NC parity, bounds, input validation and Run guard checks passed for all seven operations.')
