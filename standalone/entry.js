import React from 'react'
import { createRoot } from 'react-dom/client'

// Minimal Cordis stand-in: the client module only needs a locale service and
// two slots. Everything else is self-contained in the bundle.
const dictionaries = {}
const registered = {}
const language = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'zh'
let loaded = null

window.__ModuleLoader__ = {
  load({ id, factory }) {
    loaded = { id, exports: factory(name => (name === 'react' ? React : undefined)) }
  },
}

async function boot() {
  await import('../client.js')
  if (!loaded) throw new Error('client module did not load')
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN'

  const ctx = {
    effect(fn) { return fn() },
    locale: {
      bind: () => key => (dictionaries[language] && dictionaries[language][key]) || key,
      register: (ns, dicts) => { Object.assign(dictionaries, dicts) },
    },
    slots: {
      inject(name, factory) { return factory() },
      register(options, component) { registered[options.name] = component; return () => {} },
    },
  }

  loaded.exports.apply(ctx)
  if (!registered.main) throw new Error('main panel was not registered')
  const root = createRoot(document.getElementById('root'))
  root.render(React.createElement(registered.main))
}

boot().catch(error => {
  const root = document.getElementById('root')
  if (root) {
    root.innerHTML = '<div class="boot-error"><h1>观象起卦无法载入</h1><p>请用较新的浏览器打开本文件；应用本身不需要联网。</p></div>'
  }
  console.error(error)
})
