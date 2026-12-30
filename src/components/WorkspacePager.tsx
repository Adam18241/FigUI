import { useEffect, useState, type RefObject } from 'react'
import { uiText as __uiText } from '../lib/i18n'
import { workspacePage } from '../lib/workspaceUi'

export function useWorkspaceCapacity(ref: RefObject<HTMLElement>, enabled: boolean, rowHeight: number, reserved = 0, max = Infinity, initial = 4) {
  const [capacity, setCapacity] = useState(initial)
  useEffect(() => {
    const node = ref.current
    if (!enabled || !node) return
    const update = () => setCapacity(Math.max(1, Math.min(max, Math.floor((node.clientHeight-reserved)/rowHeight))))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref,enabled,rowHeight,reserved,max])
  return capacity
}

export function WorkspacePager({total,page,capacity,onPage}: {total:number;page:number;capacity:number;onPage:(page:number)=>void}) {
  const { index,pages,start,end }=workspacePage(total,page,capacity)
  return <div className="ds-list-pager">
    <button className="btn btn-ghost" onClick={()=>onPage(index-1)} disabled={index===0} aria-label={__uiText("components.FileManager.previous_page.1","Previous page")}>‹</button>
    <span aria-live="polite">{total ? start+1 : 0}–{end} / {total}</span>
    <button className="btn btn-ghost" onClick={()=>onPage(index+1)} disabled={index+1>=pages} aria-label={__uiText("components.FileManager.next_page.1","Next page")}>›</button>
  </div>
}
