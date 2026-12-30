import { useRef, useState } from 'react'
import { uiText as __uiText } from '../lib/i18n'
import { parseDecimalInput } from '../lib/numberInput'
import { MAX_WORKSPACE_TOOLS, updateWorkspaceTool, type WorkspaceTool } from '../lib/workspaceTools'
import { useMachineStore } from '../store'
import { WorkspacePager, useWorkspaceCapacity } from './WorkspacePager'

interface Props { tools: WorkspaceTool[]; onChange:(tools:WorkspaceTool[])=>boolean; onUse:(tool:WorkspaceTool)=>void }
const MM="mm"
const KINDS = [
  ['mill', __uiText('components.WorkspaceToolLibrary.mill.1','End mill')],
  ['drill', __uiText('components.WorkspaceToolLibrary.drill.1','Drill')],
  ['other', __uiText('components.WorkspaceToolLibrary.other.1','Other')]
] as const
export function WorkspaceToolLibrary({tools,onChange,onUse}:Props) {
  const [selected,setSelected]=useState<number|null>(null)
  const [editing,setEditing]=useState(false)
  const [number,setNumber]=useState('')
  const [description,setDescription]=useState('')
  const [diameter,setDiameter]=useState('')
  const [kind,setKind]=useState<WorkspaceTool['kind']>('mill')
  const [message,setMessage]=useState('')
  const [requestedPage,setPage]=useState(0)
  const ref=useRef<HTMLDivElement>(null)
  const capacity=useWorkspaceCapacity(ref,true,52,0,12,4)
  const active=useMachineStore(s=>s.connected && s.statusReceived ? s.status.gcodeModes?.tool : undefined)
  const selectedTool=tools.find(t=>t.number===selected)
  const pages=Math.max(1,Math.ceil(tools.length/capacity))
  const page=Math.min(requestedPage,pages-1)
  function begin(tool?:WorkspaceTool) {
    setSelected(tool?.number ?? null);setNumber(tool ? String(tool.number) : String(Array.from({length:1000},(_,i)=>i).find(i=>!tools.some(t=>t.number===i)) ?? 0));setDescription(tool?.description ?? '');setDiameter(tool ? String(tool.diameter) : '');setKind(tool?.kind ?? 'mill');setEditing(true);setMessage('')
  }
  function save() {
    const n=parseDecimalInput(number), d=parseDecimalInput(diameter)
    const next=updateWorkspaceTool(tools, selected, {number:n,description,diameter:d,kind})
    if (!next) {setMessage(__uiText('components.WorkspaceToolLibrary.invalid.1','Enter a unique whole tool number, description and positive diameter.'));return}
    if (!onChange(next)) {setMessage(__uiText('components.WorkspaceToolLibrary.storage.1','Could not save to browser storage.'));return}
    setSelected(n);setPage(Math.floor(next.findIndex(t=>t.number===n)/capacity));setEditing(false);setMessage(__uiText('components.WorkspaceToolLibrary.saved.1','Local tool record saved.'))
  }
  return <section className="panel ds-library">
    <div className="ds-library-head"><div><strong>{__uiText('components.WorkspaceToolLibrary.heading.1','Local tool library')}</strong><small>{__uiText('components.WorkspaceToolLibrary.reference_only.1','Reference data · no controller writes')}</small></div><div className="ds-library-reported"><span>{__uiText('components.WorkspaceToolLibrary.reported.1','Controller tool')}</span><b>{active==null?'—':'T'+active}</b></div></div>
    <div className="ds-library-main">
      <div className="ds-library-list">
        <div ref={ref} className="ds-library-rows">
          {tools.slice(page*capacity,(page+1)*capacity).map(t=><button key={t.number} aria-pressed={selected===t.number && !editing} onClick={()=>{setSelected(t.number);setEditing(false);setMessage('')}}><b>T{t.number}</b><span>{t.description}</span><small>Ø {t.diameter} {MM}</small></button>)}
          {!tools.length && <p>{__uiText('components.WorkspaceToolLibrary.empty.1','No local tools. Add your cutter details to reuse its diameter in Operations.')}</p>}
        </div>
        {tools.length>capacity && <WorkspacePager page={page} total={tools.length} capacity={capacity} onPage={setPage}/>}
        <button className="btn btn-primary" onClick={()=>begin()} disabled={tools.length>=MAX_WORKSPACE_TOOLS}>{__uiText('components.WorkspaceToolLibrary.add.1','Add tool')}</button>
      </div>
      <div className="ds-library-detail">
        {editing ? <>
          <div className="ds-library-fields">
            <label>{__uiText('components.WorkspaceToolLibrary.number.1','Tool number')}<input value={number} onChange={e=>setNumber(e.target.value)} inputMode="numeric"/></label>
            <label>{__uiText('components.WorkspaceToolLibrary.kind.1','Tool type')}<select value={kind} onChange={e=>setKind(e.target.value as WorkspaceTool['kind'])}>{KINDS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
            <label className="ds-library-description">{__uiText('components.WorkspaceToolLibrary.description.1','Description')}<input value={description} maxLength={64} onChange={e=>setDescription(e.target.value)}/></label>
            <label className="ds-library-description">{__uiText('components.WorkspaceToolLibrary.diameter.1','Diameter (mm)')}<input value={diameter} onChange={e=>setDiameter(e.target.value)} inputMode="decimal"/></label>
          </div>
          <div className="ds-library-actions"><button className="btn btn-ghost" onClick={()=>{setEditing(false);setMessage('')}}>{__uiText('components.WorkspaceToolLibrary.cancel.1','Cancel')}</button><button className="btn btn-primary" onClick={save}>{__uiText('components.WorkspaceToolLibrary.save.1','Save local tool')}</button></div>
        </> : selectedTool ? <>
          <svg viewBox="0 0 150 125" className="ds-library-tool" role="img" aria-label={__uiText('components.WorkspaceToolLibrary.diagram.1','Schematic cutter diameter')}>
            <path d="M60 8 H90 V52 H83 V92 H67 V52 H60 Z" fill="var(--elevated)" stroke="var(--accent)" strokeWidth="1.5"/>
            <path d="M67 55 L83 66 M67 66 L83 77 M67 77 L83 88 M58 95 V108 M92 95 V108 M58 102 H92" stroke="var(--text-muted)" fill="none"/>
            <text x="75" y="120" textAnchor="middle">Ø {selectedTool.diameter} {MM}</text>
          </svg>
          <strong>T{selectedTool.number} · {selectedTool.description}</strong><span>{KINDS.find(([id])=>id===selectedTool.kind)?.[1]}</span>
          <button className="btn btn-primary" onClick={()=>onUse(selectedTool)}>{__uiText('components.WorkspaceToolLibrary.use.1','Use diameter in Operations')}</button>
          <div className="ds-library-actions"><button className="btn btn-ghost" onClick={()=>begin(selectedTool)}>{__uiText('components.WorkspaceToolLibrary.edit.1','Edit')}</button><button className="btn btn-danger" onClick={()=>{if(confirm(__uiText('components.WorkspaceToolLibrary.confirm_delete.1','Delete this local tool record?'))){if(onChange(tools.filter(t=>t.number!==selectedTool.number))){setSelected(null);setMessage('')}else setMessage(__uiText('components.WorkspaceToolLibrary.delete_failed.1','Could not delete the local record.'))}}}>{__uiText('components.WorkspaceToolLibrary.delete.1','Delete')}</button></div>
        </> : <div className="ds-library-empty">{__uiText('components.WorkspaceToolLibrary.select.1','Select a tool or add a record. Tool selection here does not install a tool, command motion or apply compensation.')}</div>}
      </div>
    </div>
    <div role="status" className="ds-library-status">{message || __uiText('components.WorkspaceToolLibrary.notice.1','Verify the installed cutter separately. Records are stored in this browser in millimetres.')}</div>
  </section>
}
