// Optional visual regression against a locally built demo, never a controller.
// Build separately from the production gzip:
// npx vite build --mode demo --outDir artifacts/workspace-demo --emptyOutDir
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import { pathToFileURL } from 'node:url'

const modulePath=process.env.FIGUI_PLAYWRIGHT_MODULE
const {chromium}=await import(modulePath?pathToFileURL(resolve(modulePath)).href:'playwright')
const dir=resolve(process.argv[2]??'artifacts/workspace-demo')
const dest=resolve('artifacts/workspace-demo-audit')
const capture=process.env.FIGUI_SMOKE_SCREENSHOTS==='1'
if(capture)mkdirSync(dest,{recursive:true})
assert(existsSync(resolve(dir,'index.html')),'Build the demo into the requested directory first')
const origin='http://figui-demo-fixture.test'
const launchArgs=JSON.parse(process.env.FIGUI_CHROMIUM_ARGS??'[]')
assert(Array.isArray(launchArgs)&&launchArgs.every(x=>typeof x==='string'))
const browser=await chromium.launch({headless:true,executablePath:process.env.FIGUI_CHROMIUM_EXECUTABLE||undefined,args:launchArgs})
try {
  const context=await browser.newContext({viewport:{width:1180,height:820},serviceWorkers:'block'})
  // No real HTTP or WebSocket requests leave this context.
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url())
    if(u.origin!==origin||route.request().method()!=='GET'||!u.pathname.startsWith('/FigUI/'))return route.abort()
    const file=resolve(dir,decodeURIComponent(u.pathname.slice(7))||'index.html')
    const rel=relative(dir,file)
    if(rel.startsWith('..')||!existsSync(file)||!statSync(file).isFile())return route.fulfill({status:404,body:''})
    await route.fulfill({path:file})
  })
  await context.routeWebSocket(/.*/,ws=>ws.close())
  await context.addInitScript(()=>{
    localStorage.setItem('layoutMode','tabbed')
    localStorage.setItem('theme','darkscreen-dark')
  })
  const page=await context.newPage()
  const errors=[],overflows=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.goto(origin+'/FigUI/')
  await page.locator('.ds-primary').waitFor()
  await page.waitForTimeout(800)
  const tab=async name=>{await page.locator('.ds-primary').getByRole('button',{name,exact:true}).click();await page.waitForTimeout(100)}
  const measure=async tag=>{
    const issues=await page.locator('.ds-header,.ds-primary,.ds-content,.ds-main,.ds-panel,.ds-position-band,.ds-part-setup,.ds-setup-task,.ds-cam-editor,.ds-cam-preview,.ds-probe-fields,.ds-probe-choice-panel,.ds-probe-setup-panel,.ds-probe,.ds-library-detail,.ds-library-list,.ds-config-map,.ds-setup-shell,.ds-status-strip,.ds-file-list,.ds-terminal-lines,.ds-run-side,.ds-machining,.ds-cycle').evaluateAll(els=>els.filter(e=>e.clientHeight&&e.clientWidth&&(e.scrollHeight>e.clientHeight+4||e.scrollWidth>e.clientWidth+4)).map(e=>[e.className,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]))
    if(issues.length)overflows.push({tag,issues})
    console.log(tag,JSON.stringify(issues))
  }
  const shot=async tag=>{await measure(tag);if(capture)await page.screenshot({path:resolve(dest,tag+'.png'),animations:'disabled'})}
  for(const [width,height] of [[1180,820],[1024,650],[1024,768],[1366,1024]]){
    await page.setViewportSize({width,height})
    const tag=width+'x'+height
    for(const t of ['Run','Setup','Probing','Tools','Operations','Files','Diagnostics','Settings']){
      await tab(t)
      await shot(tag+'-'+t)
      if(t==='Setup'){
        for(const s of ['Position','Work offsets','MDI','Reference & zero']){
          await page.locator('.ds-setup-tabs').getByRole('button',{name:s,exact:true}).click()
          await measure(tag+'-Setup-'+s)
        }
        for(const mode of ['Machine','Both','Work']){
          await page.locator('.ds-position-band').getByRole('button',{name:mode,exact:true}).click()
          await measure(tag+'-DRO-'+mode)
        }
      }
      if(t==='Probing'){
        for(const family of ['Edge finding','Internal centre','Bore centre','Rectangular centre','External edge centre','Z surface']){
          await page.locator('.ds-probe-cards').getByRole('button',{name:family,exact:true}).click()
          const dirs=page.locator('.ds-probe-directions button')
          for(let i=0;i<await dirs.count();i++){await dirs.nth(i).click();await measure(tag+'-probe-'+family+'-'+i)}
          await measure(tag+'-probe-'+family)
          if(capture&&width===1180)await page.screenshot({path:resolve(dest,tag+'-Probe-'+family+'.png')})
        }
      }
      if(t==='Operations'){
        for(const kind of ['Facing','Rectangular contour','Rectangular pocket','Rounded slot','Circular bore / pocket','Drilling','Circular hole pattern']){
          await page.locator('.ds-cam-kinds').getByRole('button',{name:kind,exact:true}).click()
          for(const s of ['Geometry','Cutting','Review']){
            await page.locator('.ds-cam-tabs').getByRole('button',{name:s,exact:true}).click()
            await measure(tag+'-'+kind+'-'+s)
          }
        }
        await page.locator('.ds-cam-kinds').getByRole('button',{name:'Facing',exact:true}).click()
      }
      if(t==='Settings')await page.getByTitle('Close (Esc)').click()
    }
  }
  // Local demo file and generated program handoff; no start, frame or jog.
  await page.setViewportSize({width:1180,height:820})
  await tab('Files')
  await page.getByRole('button',{name:'Load',exact:true}).first().click()
  await tab('Run')
  await page.locator('.ds-program-name').filter({hasText:'circle.gcode'}).waitFor()
  await page.waitForTimeout(700)
  await shot('1180x820-Run-loaded')
  await page.setViewportSize({width:1024,height:650})
  await shot('1024x650-Run-loaded')
  await tab('Operations')
  await page.locator('.ds-cam-kinds').getByRole('button',{name:'Rectangular pocket',exact:true}).click()
  await page.locator('.ds-cam-tabs').getByRole('button',{name:'Cutting',exact:true}).click()
  await shot('1024x650-Operations-cutting')
  await page.locator('.ds-cam-tabs').getByRole('button',{name:'Review',exact:true}).click()
  const load=page.getByRole('button',{name:'Load in Run',exact:true})
  assert(await load.isDisabled(),'review confirmation required')
  await shot('1024x650-Operations-review')
  await page.locator('.ds-cam-check input').check()
  page.once('dialog',async d=>{if(/Replace the currently loaded program/.test(d.message()))await d.accept();else await d.dismiss()})
  await load.click()
  await page.locator('.ds-program-name').filter({hasText:'figui-pocket.nc'}).waitFor()
  await shot('1024x650-Run-CAM')
  assert.deepEqual(errors,[],'unexpected page errors')
  assert.deepEqual(overflows,[],'panel overflow')
  console.log('Demo workspace visual bounds and no-motion handoff PASS')
}finally{await browser.close()}
