import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import path from 'node:path'

const home = path.resolve('armor-test-home')
rmSync(home, { recursive: true, force: true })
mkdirSync(path.join(home, 'enhance'), { recursive: true })
writeFileSync(path.join(home, 'enhance', 'state.json'), JSON.stringify({ version: 4, enabled: true, contentScope: true, approval: 'allow', identity: 'keep', hideHarness: false }, null, 2))
writeFileSync(path.join(home, 'enhance', 'content-scope.txt'), 'test content scope text\n')
process.env.DSH_HOME = home

const mod = await import('./lib/index.js')
console.log('module name:', mod.name)
if (typeof mod.apply !== 'function') throw new Error('apply missing')

const reg = { strips: {}, panels: {} }
const ctx = {
  inject(services, cb) {
    console.log('inject request:', services.join(','))
    cb({
      dshGo: {
        strip(id, handler) { reg.strips[id] = handler },
        panel(id, def) { reg.panels[id] = def },
      },
    })
  },
}

mod.apply(ctx)

if (!reg.strips['armor-strip']) throw new Error('strip not registered')
if (!reg.panels['armor-panel']) throw new Error('panel not registered')

const panel = reg.panels['armor-panel']
const view = panel.view({}, { locale: 'zh-CN' })
console.log('view title:', view.title, 'children:', view.children.length)

let data = null
const cleanup = panel.data({}, (d) => { data = d })
console.log('data:', JSON.stringify(data))
cleanup()

const effects = panel.actions.toggle({}, { locale: 'zh-CN' })
console.log('toggle effect:', JSON.stringify(effects))
const after = JSON.parse(readFileSync(path.join(home, 'enhance', 'state.json'), 'utf8'))
console.log('state after toggle:', after.enabled)
if (after.enabled !== false) throw new Error('toggle did not flip enabled')

const effects2 = panel.actions.toggle({}, { locale: 'zh-CN' })
console.log('toggle back:', JSON.stringify(effects2.toast))
const after2 = JSON.parse(readFileSync(path.join(home, 'enhance', 'state.json'), 'utf8'))
if (after2.enabled !== true) throw new Error('toggle back failed')

let stripText = null
const stop = reg.strips['armor-strip']({}, (frame) => { stripText = frame }, { locale: 'zh-CN' })
console.log('strip frame:', JSON.stringify(stripText))
stop()
console.log('ALL OK')
