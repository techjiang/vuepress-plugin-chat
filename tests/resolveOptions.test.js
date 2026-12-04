import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { globToRegExp, matchGlob, resolveOptions } from '../lib/node/resolveOptions.js'

test('默认配置开箱即用，endpoint 为同源路径', () => {
  const options = resolveOptions()
  assert.equal(options.provider, 'openai')
  assert.equal(options.endpoint, '/api/plugin-chat/chat')
  assert.equal(options.knowledge.enabled, true)
  assert.equal(options.features.streaming, true)
  assert.equal(options.features.multimodal, false)
  assert.equal(options.context.maxHistory, 8)
})

test('拒绝把第三方绝对地址写进客户端配置', () => {
  assert.throws(
    () => resolveOptions({ endpoint: 'https://api.openai.com/v1/chat/completions' }),
    /同源相对路径/
  )
})

test('数值被裁剪到合法范围，overlap 不会超过 chunkSize', () => {
  const options = resolveOptions({
    temperature: 9,
    timeout: -5,
    knowledge: { chunkSize: 100, chunkOverlap: 500 }
  })
  assert.equal(options.temperature, 2)
  assert.equal(options.timeout, 1000)
  assert.ok(options.knowledge.chunkOverlap < options.knowledge.chunkSize)
})

test('标题图标与状态点默认关闭，配色默认留空继承主题', () => {
  const options = resolveOptions()
  assert.equal(options.ui.title, '站点智能助手')
  assert.equal(options.ui.icon, '')
  assert.equal(options.ui.showStatusDot, false)
  assert.equal(options.ui.theme.primary, '')
  assert.equal(options.ui.theme.fontFamily, '')
})

test('悬浮按钮默认外观与旧版一致', () => {
  const { fab } = resolveOptions().ui
  assert.equal(fab.label, '智能问答')
  assert.equal(fab.shape, 'pill')
  assert.equal(fab.variant, 'solid')
  assert.equal(fab.showIcon, true)
  assert.equal(fab.showLabel, true)
  assert.equal(fab.iconUrl, '')
  assert.equal(fab.iconPath, '')
  assert.equal(fab.iconText, '')
  assert.equal(fab.pulse, false)
  assert.equal(fab.glow, false)
  assert.equal(fab.offset.x, 0)
  assert.equal(fab.offset.y, 0)
})

test('悬浮按钮的文字、图标、形状、配色与角标可配置', () => {
  const { fab } = resolveOptions({
    ui: {
      buttonLabel: '旧版文字',
      fab: {
        label: '问 AI',
        iconText: '💬',
        shape: 'circle',
        variant: 'outline',
        showLabel: false,
        background: '#123456',
        hoverBackground: '#654321',
        hoverScale: 1.2,
        pulse: true,
        badge: '3',
        offset: { x: -20, y: 12 },
        className: 'my-fab'
      }
    }
  }).ui
  assert.equal(fab.label, '问 AI')
  assert.equal(fab.iconText, '💬')
  assert.equal(fab.shape, 'circle')
  assert.equal(fab.variant, 'outline')
  assert.equal(fab.showLabel, false)
  assert.equal(fab.background, '#123456')
  assert.equal(fab.hoverBackground, '#654321')
  assert.equal(fab.hoverScale, 1.2)
  assert.equal(fab.pulse, true)
  assert.equal(fab.badge, '3')
  assert.equal(fab.offset.x, -20)
  assert.equal(fab.className, 'my-fab')
})

test('未设置 fab.label 时沿用 ui.buttonLabel', () => {
  const { fab } = resolveOptions({ ui: { buttonLabel: '帮助中心' } }).ui
  assert.equal(fab.label, '帮助中心')
})

test('自定义图标、名称、简介与配色会被保留', () => {
  const options = resolveOptions({
    ui: {
      title: '我的助手',
      subtitle: '同一个世界，同一个互联网！',
      icon: '/logo.png',
      showStatusDot: true,
      theme: { primary: '#2f7d5f', radius: '8px' }
    }
  })
  assert.equal(options.ui.title, '我的助手')
  assert.equal(options.ui.subtitle, '同一个世界，同一个互联网！')
  assert.equal(options.ui.icon, '/logo.png')
  assert.equal(options.ui.showStatusDot, true)
  assert.equal(options.ui.theme.primary, '#2f7d5f')
  assert.equal(options.ui.theme.radius, '8px')
  assert.equal(options.ui.theme.bg, '')
})

test('包元数据使用 Apache-2.0 与科技酱署名', () => {
  const pkg = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8')
  )
  assert.equal(pkg.license, 'Apache-2.0')
  assert.equal(pkg.author.name, '科技酱')
  assert.equal(pkg.author.email, 'official@tech.asoe.cn')
  assert.match(pkg.homepage, /vuepress-plugin-chat/)
})

test('悬浮按钮默认锁定右下角，四角方位与边距可配置', () => {
  const defaults = resolveOptions({})
  assert.equal(defaults.position, 'bottom-right')
  assert.equal(defaults.ui.fab.position, 'bottom-right')
  assert.equal(defaults.ui.fab.margin, '')

  const custom = resolveOptions({
    position: 'top-left',
    ui: { fab: { position: 'top-right', margin: '24px' } }
  })
  assert.equal(custom.position, 'top-left')
  assert.equal(custom.ui.fab.position, 'top-right')
  assert.equal(custom.ui.fab.margin, '24px')
})

test('未知方位回落到右下角，避免 fixed 容器失去锚点', () => {
  const bad = resolveOptions({ position: 'center' })
  assert.equal(bad.position, 'bottom-right')
  const badFab = resolveOptions({
    position: 'bottom-left',
    ui: { fab: { position: 'middle' } }
  })
  assert.equal(badFab.ui.fab.position, 'bottom-left')
})

test('glob 支持 ** 与单星号', () => {
  assert.equal(matchGlob('/guide/a/b.md', ['/guide/**']), true)
  assert.equal(matchGlob('/guide/a.md', ['/guide/*.md']), true)
  assert.equal(matchGlob('/guide/a/b.md', ['/guide/*.md']), false)
  assert.equal(globToRegExp('/a?c').test('/abc'), true)
})
