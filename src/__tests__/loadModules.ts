/**
 * Loads the vanilla-JS data.js and app.js scripts into an isolated vm context
 * so their logic can be exercised from Node.js tests.
 *
 * data.js exposes: DB, Session (both top-level const → patched to var)
 * app.js exposes: initials, formatDate, gradeColor, whatsappLink, scoreBarHtml
 *                 (function declarations land on the context automatically)
 */
import { readFileSync } from 'fs'
import { resolve } from 'path'
import vm from 'vm'

const ROOT = resolve(__dirname, '../../')

function createLocalStorageMock() {
  let store: Record<string, string> = {}
  return {
    getItem:    (key: string)           => store[key] ?? null,
    setItem:    (key: string, val: string) => { store[key] = val },
    removeItem: (key: string)           => { delete store[key] },
    clear:      ()                      => { store = {} },
  }
}

function minimalDocument() {
  const el = () => ({
    className: '',
    innerHTML: '',
    style: {},
    appendChild: () => {},
    querySelector: () => null,
    addEventListener: (_: string, cb: () => void) => {},
    remove: () => {},
  })
  return {
    getElementById:   () => el(),
    createElement:    () => el(),
    querySelector:    () => null,
    body: { appendChild: () => {} },
  }
}

export function loadModules() {
  const localStorage = createLocalStorageMock()
  const ctx: Record<string, unknown> = vm.createContext({
    localStorage,
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    parseInt,
    parseFloat,
    isNaN,
    encodeURIComponent,
    setTimeout: () => 0,
    clearTimeout: () => {},
    window: { addEventListener: () => {}, open: () => {} },
    document: minimalDocument(),
  })

  // data.js uses `const DB = …` and `const Session = …`.
  // Top-level `const` in vm contexts does NOT land on the context object,
  // so we rewrite those two declarations to `var` before evaluation.
  const dataCode = readFileSync(resolve(ROOT, 'public/static/data.js'), 'utf-8')
    .replace('const DB =',      'var DB =')
    .replace('const Session =', 'var Session =')

  vm.runInContext(dataCode, ctx)

  // app.js function declarations land on the context automatically.
  // It calls window.addEventListener at the bottom which is a no-op above.
  const appCode = readFileSync(resolve(ROOT, 'public/static/app.js'), 'utf-8')
  vm.runInContext(appCode, ctx)

  return {
    DB:        ctx['DB']        as ReturnType<typeof import('../../public/static/data.js')['DB']>,
    Session:   ctx['Session']   as ReturnType<typeof import('../../public/static/data.js')['Session']>,
    initials:       ctx['initials']       as (name: string) => string,
    formatDate:     ctx['formatDate']     as (d: string) => string,
    gradeColor:     ctx['gradeColor']     as (g: string) => string,
    whatsappLink:   ctx['whatsappLink']   as (phone: string, msg?: string) => string | null,
    scoreBarHtml:   ctx['scoreBarHtml']   as (score: number, max: number) => string,
    _localStorage:  localStorage,
  }
}
