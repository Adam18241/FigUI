// Optional developer smoke test for the *packed production WebUI*, not demo.
// All HTTP/WebSocket traffic uses intercepted responses; never target hardware.
// See docs/DEVELOPMENT.md for Playwright provisioning.
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'

const playwrightModule = process.env.FIGUI_PLAYWRIGHT_MODULE
const { chromium } = await import(playwrightModule
  ? pathToFileURL(resolve(playwrightModule)).href
  : 'playwright')
const artifact = resolve(process.argv[2] ?? 'dist/index.html.gz')
const html = gunzipSync(readFileSync(artifact))
const capture = process.env.FIGUI_SMOKE_SCREENSHOTS === '1'
const screenshotDir = 'artifacts/workspace-smoke'
if (capture) mkdirSync(screenshotDir, { recursive: true })

const host = 'figui-fixture.test'
const origin = 'http://' + host
const socketOrigin = 'ws://' + host
const idle3 = '<Idle|MPos:5,8,-3|FS:0,0|WCO:0,0,0>\n'
const idle6 = '<Idle|MPos:5,8,-3,45,60,90|FS:0,0|WCO:0,0,0,0,0,0>\n'
const gcodeModes = '[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]\nok\n'
const cases = [
  { name: 'no-io', ss: '[MSG:INFO: Machine Default (Test Drive no I/O)]\nok\n', pins: ['no_pin', 'void.0'], available: false },
  { name: 'conflicting-evidence', ss: '[MSG:INFO: Probe Pin: no_pin]\nok\n', pins: ['gpio.34:low', 'no_pin'], available: false },
  { name: 'configured-fallback', ss: 'ok\n', pins: ['gpio.34:low', 'no_pin'], available: true },
  { name: 'toolsetter-only', ss: 'ok\n', pins: ['no_pin', 'gpio.25:low'], available: true, zOnly: true },
  { name: 'startup-report', ss: '[MSG:INFO: Probe Pin: GPIO_22]\nok\n', pins: null, available: true },
  { name: 'six-axis', ss: 'ok\n', pins: ['gpio.34:low', 'no_pin'], available: true, axes: 6 },
]
const readQueries = new Set(['[ESP800]json=yes', '$SS', '$$', '[ESP400]'])
const launchArgs = JSON.parse(process.env.FIGUI_CHROMIUM_ARGS ?? '[]')
assert(Array.isArray(launchArgs) && launchArgs.every(x => typeof x === 'string'), 'FIGUI_CHROMIUM_ARGS must be a JSON string array')
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.FIGUI_CHROMIUM_EXECUTABLE || undefined,
  args: launchArgs,
})

try {
  console.log('Testing', artifact)
  for (const scenario of cases) {
    const idle=scenario.axes===6?idle6:idle3
    const context = await browser.newContext({
      viewport: { width: 1180, height: 820 },
      serviceWorkers: 'block',
    })
    try {
      const errors = [], commands = [], requests = [], unexpected = []
      await context.addInitScript(() => {
        localStorage.setItem('layoutMode', 'tabbed')
        localStorage.setItem('theme', 'darkscreen-dark')
      })
      // Never forward requests to a server. Even upstream update checks/assets
      // that appear during initialization are blocked rather than downloaded.
      await context.route('**/*', async route => {
        const u = new URL(route.request().url())
        if (u.origin !== origin) return route.abort()
        if (route.request().method() !== 'GET') {
          unexpected.push(route.request().method() + ' ' + u.pathname)
          return route.abort()
        }
        let body = '', type = 'text/plain', status = 200
        if (u.pathname === '/') {
          body = html
          type = 'text/html'
        } else if (u.pathname === '/command') {
          const cmd = u.searchParams.get('cmd') || u.searchParams.get('plain')
          requests.push(cmd)
          if (!readQueries.has(cmd)) {
            unexpected.push('HTTP ' + cmd)
            return route.abort()
          }
          if (cmd === '[ESP800]json=yes') {
            body = JSON.stringify({ data: {
              FWVersion: 'FluidNC 4.1.1 fixture', WebCommunication: 'Synchronous',
              WebSocketPort: '80', WebSocketIP: host, HostName: host, Axisletters: scenario.axes===6?'XYZABC':'XYZ',
            } })
            type = 'application/json'
          } else if (cmd === '$SS') {
            body = scenario.ss
          } else if (cmd === '$$') {
            body = '$13=0\n$30=24000\nok\n'
          } else if (cmd === '[ESP400]') {
            body = JSON.stringify({ EEPROM: scenario.pins
              ? scenario.pins.map((V, i) => ({ P: i ? '/probe/toolsetter_pin' : '/probe/pin', V, T: 'S', H: 'Probe fixture' }))
              : [] })
            type = 'application/json'
          }
        } else if (u.pathname === '/macrocfg.json') {
          body = '[]'
        } else if (u.pathname === '/files' || u.pathname === '/upload') {
          body = JSON.stringify({ files: [], path: '/', total: '1000000', used: '0', occupation: 0, status: 'Ok' })
        } else {
          status = 404
        }
        await route.fulfill({ status, contentType: type, body })
      })
      // Intercept *all* WebSockets. No connectToServer() and no actual machine.
      await context.routeWebSocket(/.*/, ws => {
        if (new URL(ws.url()).origin !== socketOrigin) {
          ws.close()
          return
        }
        ws.onMessage(message => {
          const val = typeof message === 'string' ? message : Buffer.from(message).toString()
          commands.push(val)
          // Only realtime status and modal-state requests are expected.
          const query = val.trim()
          if (query === '?') ws.send(idle)
          else if (query === '$G') ws.send(gcodeModes)
          else {
            unexpected.push('WS ' + JSON.stringify(val))
            ws.send('error:3\n')
          }
        })
        ws.send(idle)
      })
      const page = await context.newPage()
      page.setDefaultTimeout(12000)
      page.on('pageerror', e => errors.push(e.message))
      await page.goto(origin + '/')
      await page.locator('.ds-primary').getByRole('button', { name: 'Probing', exact: true }).click()
      const cycle = page.getByRole('group', { name: 'Probe cycle' })
      await cycle.waitFor()
      const family=name=>cycle.getByRole('button',{name,exact:true})
      const direction=name=>page.locator('.ds-probe-directions').getByRole('button',{name,exact:true})
      for (let i = 0; i < 100 && !requests.includes('[ESP400]'); i++) await page.waitForTimeout(100)
      assert(requests.includes('[ESP400]'), 'config request must occur')
      if (!scenario.available) {
        const disabled = page.getByRole('button', { name: 'Probe input required' })
        await disabled.waitFor()
        assert(await disabled.isDisabled())
        await family('External edge centre').click()
        await direction('Edge Center Y').click()
        assert(await disabled.isDisabled())
        assert.match(await page.locator('.ds-probe').innerText(), /No probe or toolsetter pin confirmed/)
        if (scenario.name === 'no-io') {
          for (const [width, height] of [[1180, 820], [1024, 650]]) {
            await page.setViewportSize({ width, height })
            await page.waitForTimeout(150)
            const overflow = await page.locator('.ds-probe,.ds-main,.ds-probe-fields').evaluateAll(els =>
              els.filter(e => e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3).map(e => e.className))
            assert.deepEqual(overflow, [], 'unexpected panel overflow at ' + width + '×' + height)
            if (capture) await page.screenshot({ path: screenshotDir + '/no-io-' + width + 'x' + height + '.png' })
          }
        }
        await page.locator('.ds-primary').getByRole('button', { name: 'Tools', exact: true }).click()
        await page.locator('.ds-subtabs').getByRole('button', { name: 'Tool setup', exact: true }).click()
        await page.getByRole('button', { name: 'Probe Z reference' }).click()
        await page.waitForFunction(() => [...document.querySelectorAll('.ds-probe-cards button')].some(b=>b.textContent.trim()==='Z surface'&&b.getAttribute('aria-pressed')==='true'))
        assert.equal(await family('Z surface').getAttribute('aria-pressed'),'true')
        assert(await disabled.isDisabled())
      } else {
        await family('Z surface').click()
        const run = page.getByRole('button', { name: 'Run Z surface', exact: true })
        await run.waitFor()
        assert(await run.isEnabled())
        if (scenario.zOnly) assert(await family('Edge finding').isDisabled())
        else {
          for (const [group, labels] of [
            ['Edge finding', ['Probe X−','Probe X+','Probe Y−','Probe Y+']],
            ['Internal centre', ['X center','Y center']],
            ['Bore centre', ['Bore center']],
            ['Rectangular centre', ['Rectangle center']],
            ['External edge centre', ['Edge Center X','Edge Center Y']],
          ]) {
            await family(group).click()
            for (const label of labels) {
              if (labels.length > 1) await direction(label).click()
              assert(await page.getByRole('button', { name: 'Run ' + label, exact: true }).isEnabled(), label)
            }
          }
        }
      }
      await page.locator('.ds-primary').getByRole('button', { name: 'Setup', exact: true }).click()
      for (const name of ['Position','Work offsets','MDI','Reference & zero']) {
        await page.locator('.ds-setup-tabs').getByRole('button', { name, exact: true }).click()
      }
      for (const name of ['Machine','Both','Work']) {
        await page.locator('.ds-position-band').getByRole('button', { name, exact: true }).click()
      }
      if(scenario.axes===6){
        await page.setViewportSize({width:1024,height:650})
        await page.waitForTimeout(200)
        assert.equal(await page.locator('.ds-band-axis').count(),6)
        for(const mode of ['Both','Work']){
          await page.locator('.ds-position-band').getByRole('button',{name:mode,exact:true}).click()
          const overflow=await page.locator('.ds-part-setup,.ds-setup-task,.ds-position-band').evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+4||e.scrollHeight>e.clientHeight+4).map(e=>e.className))
          assert.deepEqual(overflow,[],'six-axis overflow')
        }
        if(capture)await page.screenshot({path:screenshotDir+'/six-axis-setup.png'})
      }
      for (const name of ['Run','Operations','Files','Diagnostics']) {
        await page.locator('.ds-primary').getByRole('button', { name, exact: true }).click()
      }
      // No Run button is clicked. The explicit read-only request allowlist
      // also detects regression to unintended motion/configuration commands.
      assert.deepEqual(errors, [], 'unexpected page error')
      assert.deepEqual(unexpected, [], 'unexpected request/command')
      assert(!commands.some(s => /G38\./i.test(s)), 'probe motion must not be sent')
      console.log(scenario.name, 'PASS', requests.join(', '))
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
