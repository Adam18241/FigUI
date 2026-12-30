import assert from 'node:assert/strict'
import { workspacePage, workspaceMotionPermissions } from '../src/lib/workspaceUi.ts'
import { handleTextCommand, handleRealtime, statusReport } from '../src/demo/machine.ts'
import { parseGcStateLine } from '../src/lib/parser.ts'
const ready={connected:true,statusReceived:true,state:'Idle',resetting:false,starting:false,jobTracked:false,senderBusy:false,atcBusy:false}
assert.deepEqual(workspaceMotionPermissions(ready),{position:true,home:true})
assert.deepEqual(workspaceMotionPermissions({...ready,state:'Alarm'}),{position:false,home:true})
for(const blocked of [{connected:false},{statusReceived:false},{state:'Run'},{state:'Hold'},{state:'Jog'},{state:'Door'},{resetting:true},{starting:true},{jobTracked:true},{senderBusy:true},{atcBusy:true},{sdFilename:'job.nc'},{axisPending:true}]) {
  assert.deepEqual(workspaceMotionPermissions({...ready,...blocked}),{position:false,home:false})
}
assert.deepEqual(workspacePage(0,99,5), {index:0,pages:1,start:0,end:0})
assert.deepEqual(workspacePage(17,99,5), {index:3,pages:4,start:15,end:17})
assert.deepEqual(workspacePage(17,-3,0), {index:0,pages:17,start:0,end:1})
assert.deepEqual(workspacePage(17,1,8), {index:1,pages:3,start:8,end:16})
const lines:string[]=[]
const command=async(cmd:string)=>{lines.length=0;assert.equal(await handleTextCommand(cmd,s=>lines.push(s.trim())),true)}
await command('$G')
assert.equal(parseGcStateLine(lines[0])?.gcodeModes?.wcs,'G54')
await command('$J=G91 G21 F5000 X10')
await command('$J=G91 G21 F5000 Y5')
assert.match(statusReport(),/WPos:10\.000,5\.000,0\.000/)
await command('G10 L20 P0 X0 Y0 Z0')
assert.match(statusReport(),/WPos:0\.000,0\.000,0\.000\|MPos:10\.000,5\.000,0\.000/)
await command('G55')
assert.match(statusReport(),/WPos:10\.000,5\.000,0\.000/)
await command('$J=G90 G21 F5000 X0')
assert.match(statusReport(),/WPos:0\.000,5\.000,0\.000\|MPos:0\.000,5\.000,0\.000/)
await command('G54')
assert.match(statusReport(),/WPos:-10\.000,0\.000,0\.000/)
await command('M3 S12000')
assert.equal(parseGcStateLine(lines[0])?.spindle,12000)
await command('M5')
assert.equal(parseGcStateLine(lines[0])?.spindle,0)
await command('$SD/Run=/sd/demo.gcode')
assert.match(statusReport(),/^<Run/)
handleRealtime(0x21)
assert.match(statusReport(),/^<Hold:0/)
handleRealtime(0x7e)
assert.match(statusReport(),/^<Run/)
handleRealtime(0x18)
assert.match(statusReport(),/^<Idle/)
assert.doesNotMatch(statusReport(),/\|SD:/)
console.log('Workspace page bounds, motion permissions, simulated WCS/zero/jog/spindle/hold and abort checks passed')
