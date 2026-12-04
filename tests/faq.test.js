import assert from 'node:assert/strict'
import test from 'node:test'
import { matchFaq } from '../lib/client/utils/faq.js'

const rules = [
  { match: ['如何安装', '安装插件'], answer: '使用 npm install plugin-chat。', links: ['/guide/start'] },
  { match: ['API Key'], answer: '密钥放在服务端代理。' }
]

test('完全包含时得分最高', () => {
  const hit = matchFaq('请问如何安装这个插件？', rules, 0.6)
  assert.ok(hit)
  assert.equal(hit.score, 1)
  assert.equal(hit.rule.answer, '使用 npm install plugin-chat。')
})

test('模糊命中中文关键词', () => {
  const hit = matchFaq('API Key 要配置在哪里', rules, 0.6)
  assert.ok(hit)
  assert.equal(hit.rule.answer, '密钥放在服务端代理。')
})

test('低于阈值时不命中', () => {
  assert.equal(matchFaq('今天天气怎么样', rules, 0.6), null)
})
