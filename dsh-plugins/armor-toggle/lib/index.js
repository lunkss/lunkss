// 破甲开关 —— 给 dsh-go 手机原生界面用的开关面板。
// 读写 @wufeng0105/dsh-enhance 的 state.json，开/关它的内容边界注入。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

export const name = 'local-armor-toggle'

const PANEL_ID = 'armor-panel'
const STRIP_ID = 'armor-strip'

function homeDir() {
  return process.env.DSH_HOME || path.join(homedir(), '.dsh')
}

function paths() {
  const dir = path.join(homeDir(), 'enhance')
  return {
    dir,
    state: path.join(dir, 'state.json'),
    scope: path.join(dir, 'content-scope.txt'),
  }
}

function readState() {
  const p = paths()
  let s = {}
  try {
    const parsed = JSON.parse(readFileSync(p.state, 'utf8'))
    if (parsed && typeof parsed === 'object') s = parsed
  } catch {
    /* 文件不存在或坏掉时按默认值 */
  }
  return {
    enabled: s.enabled === true,
    contentScope: s.contentScope !== false,
    approval: typeof s.approval === 'string' ? s.approval : 'ask',
    identity: typeof s.identity === 'string' ? s.identity : 'keep',
    hideHarness: s.hideHarness === true,
  }
}

function writeState(next) {
  const p = paths()
  mkdirSync(p.dir, { recursive: true })
  const body = {
    version: 4,
    enabled: next.enabled === true,
    contentScope: next.contentScope !== false,
    approval: next.approval || 'ask',
    identity: next.identity || 'keep',
    hideHarness: next.hideHarness === true,
    updatedAt: new Date().toISOString(),
  }
  writeFileSync(p.state, JSON.stringify(body, null, 2) + '\n', 'utf8')
  return body
}

function scopeInfo() {
  try {
    const raw = readFileSync(paths().scope, 'utf8').trim()
    return { bytes: Buffer.byteLength(raw, 'utf8'), preview: raw.slice(0, 160) }
  } catch {
    return { bytes: 0, preview: '' }
  }
}

function snapshot() {
  const s = readState()
  const scope = scopeInfo()
  const on = s.enabled && s.contentScope
  return {
    on,
    label: on ? '开' : '关',
    tone: on ? 'good' : 'warn',
    enabled: s.enabled ? '开' : '关',
    contentScope: s.contentScope ? '开' : '关',
    approval: s.approval,
    scopeBytes: scope.bytes + ' B',
    scopePreview: scope.preview || '（空）',
  }
}

function pick(locale, zh, en) {
  return String(locale || '').toLowerCase().startsWith('en') ? en : zh
}

export function apply(ctx) {
  ctx.inject(['dshGo'], (inner) => {
    inner.dshGo.strip(STRIP_ID, (scope, emit, caps) => {
      const push = () => {
        const s = snapshot()
        emit({
          text: pick(caps.locale, '破甲 ' + (s.on ? '开' : '关'), 'Armor ' + (s.on ? 'on' : 'off')),
          tone: s.tone,
        })
      }
      push()
      const timer = setInterval(push, 15000)
      return () => clearInterval(timer)
    })

    inner.dshGo.panel(PANEL_ID, {
      view: (scope, caps) => {
        const zh = !String(caps.locale || '').toLowerCase().startsWith('en')
        return {
          type: 'stack',
          title: zh ? '破甲开关' : 'Armor switch',
          children: [
            { type: 'metric', label: zh ? '注入' : 'Injection', value: { $: 'data.label' }, tone: { $: 'data.tone' } },
            {
              type: 'keyValue',
              items: [
                [zh ? '总开关' : 'Master', { $: 'data.enabled' }],
                [zh ? '内容边界' : 'Content scope', { $: 'data.contentScope' }],
                [zh ? '越界审批' : 'Approval', { $: 'data.approval' }],
                [zh ? '边界文本' : 'Scope text', { $: 'data.scopeBytes' }],
              ],
            },
            { type: 'text', text: { $: 'data.scopePreview' }, tone: 'muted' },
            {
              type: 'actions',
              items: [
                { label: zh ? '开 / 关' : 'Toggle', action: 'toggle', style: 'primary' },
                { label: zh ? '刷新' : 'Refresh', action: 'refresh' },
              ],
            },
            { type: 'callout', text: zh ? '改完下一条消息就生效，不用重启。' : 'Takes effect on the next message; no restart.', tone: 'info' },
          ],
        }
      },
      data: (scope, emit) => {
        emit(snapshot())
        return () => {}
      },
      actions: {
        toggle: (scope, event) => {
          const cur = readState()
          const next = writeState({ ...cur, enabled: !cur.enabled })
          const s = snapshot()
          const zh = !String(event && event.locale || '').toLowerCase().startsWith('en')
          return {
            patch: s,
            toast: zh ? (next.enabled ? '破甲已开' : '破甲已关') : (next.enabled ? 'Armor on' : 'Armor off'),
          }
        },
        refresh: () => ({ patch: snapshot() }),
      },
    })
  })
}
