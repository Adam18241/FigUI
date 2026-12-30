import assert from 'node:assert/strict'
import {
  isConfiguredProbePin, parseProbeCapabilityLine, probeCapabilitiesFromConfig,
  probeCapabilitiesFromStartup, probeCycleSupported,
} from '../src/lib/probeCapabilities'
import type { FluidNCSetting } from '../src/types'

for (const pin of ['gpio.34', 'GPIO_22', 'gpio.34:low:pu', 'pinext1.2:low']) {
  assert.equal(isConfiguredProbePin(pin), true, pin)
}
for (const pin of ['', 'NO_PIN', 'no_pin:low', 'void', 'void.0', 'unsupported', 'disabled']) {
  assert.equal(isConfiguredProbePin(pin), false, pin)
}
assert.deepEqual(parseProbeCapabilityLine('[MSG:INFO: Probe Pin: GPIO_22]'), {kind:'probe', enabled:true})
assert.deepEqual(parseProbeCapabilityLine('[MSG:INFO: Toolsetter Pin: void.0]'), {kind:'toolsetter', enabled:false})
assert.deepEqual(parseProbeCapabilityLine('[MSG:INFO: Probe: gpio.34:low]'), {kind:'probe', enabled:true})
assert.equal(parseProbeCapabilityLine('[MSG:INFO: Probe]'), null)
assert.equal(parseProbeCapabilityLine('[MSG:INFO: Probe check mode start]'), null)
const setting = (P:string,V:string):FluidNCSetting=>({P,V,T:'S',H:P})
const unknown = probeCapabilitiesFromStartup('[MSG:INFO: Machine Default (Test Drive no I/O)]\nok')
assert.deepEqual(unknown, {hasProbe:undefined,hasToolsetter:undefined})
assert.deepEqual(probeCapabilitiesFromConfig([setting('/axes/x/motor0/limit_neg_pin','gpio.34')]), {})
const configured = {...unknown,...probeCapabilitiesFromConfig([setting('/Probe/Pin','gpio.34:low'),setting('/probe/toolsetter_pin','no_pin')])}
assert.deepEqual(configured,{hasProbe:true,hasToolsetter:false})
assert.equal(probeCycleSupported(configured,'x-negative'),true)
assert.equal(probeCycleSupported(configured,'z-surface'),true)
const noIo = {...probeCapabilitiesFromStartup('[MSG:INFO: Probe Pin: GPIO_22]'),...probeCapabilitiesFromConfig([setting('/probe/pin','void.0'),setting('/probe/toolsetter_pin','NO_PIN:low')])}
assert.equal(probeCycleSupported(noIo,'z-surface'),false)
assert.equal(probeCycleSupported(noIo,'y-negative'),false)
const toolsetter = {...unknown,...probeCapabilitiesFromConfig([setting('/probe/pin','no_pin'),setting('/probe/toolsetter_pin','gpio.25:low')])}
assert.equal(probeCycleSupported(toolsetter,'z-surface'),true)
assert.equal(probeCycleSupported(toolsetter,'x-negative'),false)
assert.equal(probeCycleSupported(unknown,'z-surface'),false)
assert.deepEqual(probeCapabilitiesFromConfig([setting('/probe/pin','gpio.34')],{hasProbe:false}),{hasProbe:false})
console.log('Probe capability detection: startup reports, configuration fallback, unassigned pins and Z-only toolsetter guard passed')
