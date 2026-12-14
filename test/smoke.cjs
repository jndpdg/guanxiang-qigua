// Focused integration test for the reading (解读) section.
const assert = require('node:assert/strict')
const React = require('react')
const TestRenderer = require('react-test-renderer')

const storage = new Map()
global.window = {
  __ModuleLoader__: {
    load({ id, factory }) {
      global.__loaded = { id, exports: factory(require) }
    },
  },
  localStorage: {
    getItem: key => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key),
  },
  innerWidth: 1200,
  setTimeout,
  clearTimeout,
  requestAnimationFrame: callback => callback(),
}
global.IS_REACT_ACT_ENVIRONMENT = true

require('../client.js')

const dictionary = {}
const registered = {}
const ctx = {
  effect(fn) { fn() },
  locale: {
    bind: () => key => dictionary[key] || key,
    register: (ns, dicts) => { Object.assign(dictionary, dicts.zh) },
  },
  slots: {
    inject(name, factory) { factory() },
    register(options, component) { registered[options.name] = component; return () => {} },
  },
}
global.__loaded.exports.apply(ctx)

const textOf = node => {
  if (node == null) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (node.children) return node.children.map(textOf).join('')
  if (node.props) return textOf(node.props.children)
  return ''
}
const findButton = (root, label) => root.findAllByType('button').find(button => textOf(button) === label)
const byClass = (root, name) => root.findAll(node => node.props && node.props.className === name)
const setNums = (root, values) => {
  const inputs = root.findAllByType('input').filter(node => node.props.className === 'qg-numInput')
  inputs.forEach((input, index) => input.props.onChange({ target: { value: values[index] } }))
}

let tree
TestRenderer.act(() => {
  tree = TestRenderer.create(React.createElement(registered.main))
})

// 家人: 3 % 8 = lower 离, 5 % 8 = upper 巽, 6 → top line moving.
TestRenderer.act(() => { setNums(tree.root, ['3', '5', '6']) })
TestRenderer.act(() => { findButton(tree.root, '起卦').props.onClick() })

const hero = byClass(tree.root, 'qg-hexName').map(textOf).join('')
assert.equal(hero, '家人䷤', 'casts 家人')
const lead = byClass(tree.root, 'qg-readingLead').map(textOf).join('')
assert.match(lead, /正家有序/, 'reading lead uses 家人 key')
assert.match(lead, /家道正则事定/, 'reading lead uses 家人 summary')

const stages = byClass(tree.root, 'qg-stage').map(textOf)
assert.equal(stages.length, 3, 'three stages')
assert.match(stages[0], /当下 · 本卦.*正家有序/s, 'stage now')
assert.match(stages[1], /过程 · 互卦.*未济待成/s, 'nuclear stage 未济')
assert.match(stages[2], /归宿 · 变卦.*既济防乱/s, 'changed stage 既济')

const notes = byClass(tree.root, 'qg-readingNote').map(textOf)
assert.match(notes[0], /上九/, 'line position uses 上九')
assert.match(notes[0], /事到终局/, 'line position note for line 6')
assert.match(notes[0], /偏吉/, 'line tone reads 终吉 as favourable')
assert.match(notes[1], /用生体/, 'body/use note carries the primary relation')
assert.match(notes[1], /用克体/, 'body/use note carries the changed relation')

const combined = byClass(tree.root, 'qg-conclusion').map(textOf).join('')
assert.match(combined, /综合 偏吉/, 'combined tone is favourable for 家人 top line')
assert.match(combined, /中段仍有未定/, 'conclusion mentions the unsettled middle')
assert.match(byClass(tree.root, 'qg-do').map(textOf).join(''), /立规矩、明分工/, 'advice comes from 家人')
assert.match(byClass(tree.root, 'qg-guard').map(textOf).join(''), /补制度、查漏洞/, 'guard comes from 既济')

// History keeps the reading and it can be recalled with the new section.
const saved = JSON.parse(storage.get('dsh.qigua.history.v1'))
assert.equal(saved.length, 1)
assert.equal(saved[0].numbers.join(','), '3,5,6')

// Cast 益 上九: 凶 line tone should pull the combined reading down to 平.
TestRenderer.act(() => { setNums(tree.root, ['4', '5', '6']) })
TestRenderer.act(() => { findButton(tree.root, '起卦').props.onClick() })
assert.match(byClass(tree.root, 'qg-hexName').map(textOf).join(''), /益/)
assert.match(byClass(tree.root, 'qg-conclusion').map(textOf).join(''), /综合 平/, '益 top line combines to 平')
assert.match(byClass(tree.root, 'qg-do').map(textOf).join(''), /好处分出去/, '益 advice')

console.log('reading smoke OK — 家人/既济/未济 stages, 上九偏吉, 宜忌, 综合; 益 combines to 平')
