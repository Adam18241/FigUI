import assert from 'node:assert/strict'
import { parseWorkspaceTools, updateWorkspaceTool } from '../src/lib/workspaceTools'
import { probeEdgeGeometry, parseProbePreset } from '../src/lib/probeUi'
import { generateCam, initialCamDraft, camFeedSeconds } from '../src/lib/cam'
const tool={number:7,description:'  6 mm end mill  ',diameter:6,kind:'mill' as const}
const list=updateWorkspaceTool([],null,tool)!
assert.equal(list[0].description,'6 mm end mill')
assert.equal(updateWorkspaceTool(list,null,tool),null,'must not assign duplicate tool number')
assert.equal(updateWorkspaceTool(list,7,{...tool,diameter:0}),null,'must reject non-positive diameter')
assert.equal(updateWorkspaceTool(list,7,{...tool,diameter:Infinity}),null)
assert.equal(updateWorkspaceTool(list,7,{...tool,number:7.5}),null)
assert.equal(updateWorkspaceTool(list,7,{...tool,number:8})?.[0].number,8)
assert.deepEqual(parseWorkspaceTools(JSON.stringify([...list,...list,{...tool,diameter:null,number:8}])),list)
assert.deepEqual(parseWorkspaceTools('not-json'),[])
assert.equal(parseProbePreset('0',4),0)
assert.equal(parseProbePreset('-1',4),4)
assert.equal(parseProbePreset('null',4),4)
assert.equal(parseProbePreset('15',4),15)
assert.deepEqual(probeEdgeGeometry(true,true),{start:78,face:40,farSide:'low'})
assert.deepEqual(probeEdgeGeometry(true,false),{start:42,face:80,farSide:'high'})
assert.deepEqual(probeEdgeGeometry(false,true),{start:42,face:80,farSide:'high'})
assert.deepEqual(probeEdgeGeometry(false,false),{start:78,face:40,farSide:'low'})
for(const kind of ['face','slot','drill','pattern'] as const) {
  const result=generateCam({...initialCamDraft(),kind})
  assert(result.ok)
  assert(camFeedSeconds(result.plan)>0)
  const faster=generateCam({...initialCamDraft(),kind,feed:'600',plunge:'160'})
  assert(faster.ok)
  assert(Math.abs(camFeedSeconds(result.plan)/2-camFeedSeconds(faster.plan))<1e-6)
}
console.log('FIG-09 local tool records, probe geometry/presets and feed-time estimate passed')
