import { describe, expect, it } from 'vitest'

// The only guard for the architecture boundaries. `check` is pure: it takes { path: source } so the
// rules can be tested against in-memory trees; the last test runs it on the real `src`.

type Edge = { from: string; target: string; external: boolean; dynamic: boolean }

const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\w'"`])\/\/.*$/gm, '$1')

const base = (p: string) => p.replace(/(\/index)?\.tsx?$/, '')

function resolve(from: string, spec: string, files: Record<string, string>) {
  const parts = from.split('/').slice(0, -1)
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop()
    else if (seg !== '.') parts.push(seg)
  }
  const p = parts.join('/')
  return [p, `${p}.ts`, `${p}.tsx`, `${p}/index.ts`, `${p}/index.tsx`].find((c) => c in files)
}

function edgesOf(from: string, files: Record<string, string>): Edge[] {
  const src = stripComments(files[from])
  const found: { spec: string; dynamic: boolean }[] = []
  const add = (re: RegExp, dynamic: boolean) => {
    for (const m of src.matchAll(re)) found.push({ spec: m[1], dynamic })
  }
  add(/\b(?:import|export)\s+(?:type\s+)?[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]/g, false)
  add(/\bimport\s*['"]([^'"]+)['"]/g, false)
  add(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g, true)
  const edges: Edge[] = []
  for (const { spec, dynamic } of found) {
    if (!spec.startsWith('.')) edges.push({ from, target: spec, external: true, dynamic })
    else {
      const target = resolve(from, spec, files)
      if (target) edges.push({ from, target, external: false, dynamic })
    }
  }
  return edges
}

const INNER = /^src\/(features|shared|app)\//
const isLanding = (p: string) => p.startsWith('src/components/') || p.startsWith('src/lib/') || p === 'src/App.tsx'
const ALLOWED_FROM_INNER = ['src/components/Art', 'src/components/Logos', 'src/lib/config']
const DEFERRED_OK = ['src/features/builder/ScreenView', 'src/features/builder/samples']
const LANDING_ROOTS = ['src/App.tsx', 'src/components/Pitch.tsx', 'src/components/Print.tsx']
const pkg = (e: Edge, name: string) => e.external && (e.target === name || e.target.startsWith(name + '/'))

export function check(all: Record<string, string>): string[] {
  const files = Object.fromEntries(Object.entries(all).filter(([p]) => !/\.test\.tsx?$/.test(p) && !p.startsWith('src/test/')))
  const edges = new Map(Object.keys(files).map((f) => [f, edgesOf(f, files)]))
  const out = new Set<string>()
  const fail = (file: string, rule: number, msg: string) => out.add(`${file}: [regla ${rule}] ${msg}`)

  // Files reachable from `starts`, optionally not following dynamic imports of the allowed deferred modules.
  const closure = (starts: string[], skipDeferred = false) => {
    const seen = new Set<string>()
    const walk = (f: string) => {
      if (seen.has(f)) return
      seen.add(f)
      for (const e of edges.get(f) ?? []) {
        if (e.external || (skipDeferred && e.dynamic && DEFERRED_OK.includes(base(e.target)))) continue
        walk(e.target)
      }
    }
    starts.filter((s) => s in files).forEach(walk)
    return seen
  }
  const hits = (visited: Set<string>, bad: (e: Edge) => boolean) => [...visited].flatMap((f) => (edges.get(f) ?? []).filter(bad))
  const badForInner = (e: Edge) => (!e.external && base(e.target) === 'src/lib/scroll') || pkg(e, 'three') || pkg(e, 'lenis')

  for (const [file, list] of edges) {
    const inner = INNER.test(file)
    for (const e of list) {
      // 1. inner layers never reach scroll/three/lenis and only use three landing modules
      if (inner && badForInner(e)) fail(file, 1, `imports ${e.target}, which belongs to the landing (scroll, three, lenis)`)
      if (inner && !e.external && isLanding(e.target)) {
        if (!ALLOWED_FROM_INNER.includes(base(e.target))) fail(file, 1, `imports ${e.target} from the landing (only Art, Logos and config are allowed)`)
        else for (const h of hits(closure([e.target]), badForInner)) fail(file, 1, `reaches ${h.target} through ${e.target}`)
      }
      // 3. the supabase client lives in one place
      if (pkg(e, '@supabase/supabase-js') && file !== 'src/shared/lib/supabase.ts' && !/^src\/features\/[^/]+\/data\//.test(file))
        fail(file, 3, 'imports @supabase/supabase-js outside shared/lib/supabase.ts and features/*/data')
      // 4. domain is pure
      if (file.split('/').includes('domain')) {
        const impure = e.external
          ? e.target === 'react' || e.target.startsWith('react/') || pkg(e, 'react-dom') || pkg(e, '@supabase')
          : e.target.split('/').some((s) => s === 'data' || s === 'ui')
        if (impure) fail(file, 4, `domain imports ${e.target} (no react, supabase, data or ui)`)
      }
    }
    // 5. no raw HTML injection
    if (inner && /dangerouslySetInnerHTML/.test(stripComments(files[file]))) fail(file, 5, 'uses dangerouslySetInnerHTML')
  }

  // 2. the landing never loads supabase, env or dnd-kit; deferred builder previews may use dnd-kit but not supabase
  const bad2 = (dnd: boolean) => (e: Edge) =>
    pkg(e, '@supabase') || (dnd && pkg(e, '@dnd-kit')) || (!e.external && ['src/shared/lib/env', 'src/shared/lib/supabase'].includes(base(e.target)))
  const landing = closure(LANDING_ROOTS, true)
  for (const h of hits(landing, bad2(true))) fail(h.from, 2, `the landing reaches ${h.target}`)
  const deferred = [...landing].flatMap((f) =>
    (edges.get(f) ?? []).filter((e) => e.dynamic && !e.external && DEFERRED_OK.includes(base(e.target))).map((e) => e.target),
  )
  for (const h of hits(closure(deferred), bad2(false))) fail(h.from, 2, `the landing (deferred) reaches ${h.target}`)

  return [...out]
}

const clean: Record<string, string> = {
  'src/App.tsx': `import Pitch from './components/Pitch'\nexport default Pitch`,
  'src/components/Pitch.tsx': `// import 'three'\nimport { x } from '../lib/config'\nexport const P = () => import('../features/builder/ScreenView')`,
  'src/components/Art.tsx': `import { m } from '../shared/lib/motion'\nexport const A = m`,
  'src/lib/config.ts': `export { onColor } from '../shared/lib/color'\nexport const x = 1`,
  'src/shared/lib/color.ts': `export const onColor = 1`,
  'src/shared/lib/motion.ts': `export const m = 1`,
  'src/features/builder/ScreenView.tsx': `import { A } from '../../components/Art'\nimport '@dnd-kit/core'\nexport const S = A`,
  'src/features/p/domain/d.ts': `import { onColor } from '../../../shared/lib/color'\nexport const d = onColor`,
  'src/features/p/data/repo.ts': `import { createClient } from '@supabase/supabase-js'\nexport const r = createClient`,
  'src/features/p/ui/Ok.tsx': `import { d } from '../domain/d'\nimport { r } from '../data/repo'\nexport const Ok = [d, r]`,
  'src/features/p/ui/Ok.test.tsx': `import 'three'\nimport '@supabase/supabase-js'`,
}

const bad: Record<string, string> = {
  ...clean,
  // 1: inner code reaches lenis through an allowed module (config -> scroll), and imports a forbidden landing file
  'src/lib/config.ts': `import './scroll'\nexport const x = 1`,
  'src/lib/scroll.ts': `import Lenis from 'lenis'\nexport const l = Lenis`,
  'src/features/p/ui/Hero.tsx': `import { Hero } from '../../../components/Hero'\nexport const H = Hero`,
  'src/components/Hero.tsx': `export const Hero = 1`,
  'src/features/p/ui/UsesConfig.tsx': `import { x } from '../../../lib/config'\nexport const U = x`,
  'src/shared/lib/t.ts': `import * as THREE from 'three'\nexport const t = THREE`,
  // 2: the landing reaches env and dnd-kit statically
  'src/components/Print.tsx': `import '@dnd-kit/core'\nimport '../shared/lib/env'`,
  'src/shared/lib/env.ts': `export const env = {}`,
  // 3: supabase client in the ui
  'src/features/p/ui/Bad3.tsx': `import { createClient } from '@supabase/supabase-js'\nexport const b = createClient`,
  // 4: domain impurity
  'src/features/p/domain/bad.ts': `import { useState } from 'react'\nimport { r } from '../data/repo'\nexport const b = [useState, r]`,
  // 5: raw html
  'src/features/p/ui/Bad5.tsx': `export const B = () => <div dangerouslySetInnerHTML={{ __html: '' }} />`,
}

describe('architecture boundaries', () => {
  it('passes on a clean tree', () => {
    expect(check(clean)).toEqual([])
  })

  it('detects each of the five violations with file and rule', () => {
    const out = check(bad)
    const has = (file: string, rule: number) => expect(out.some((m) => m.startsWith(file + ':') && m.includes(`[regla ${rule}]`))).toBe(true)
    has('src/features/p/ui/Hero.tsx', 1)
    has('src/features/p/ui/UsesConfig.tsx', 1) // transitive: config -> scroll -> lenis
    has('src/shared/lib/t.ts', 1)
    has('src/components/Print.tsx', 2)
    has('src/features/p/ui/Bad3.tsx', 3)
    has('src/features/p/domain/bad.ts', 4)
    has('src/features/p/ui/Bad5.tsx', 5)
  })

  it('tolerates dnd-kit in the deferred closure but not supabase', () => {
    expect(check(clean).filter((m) => m.includes('[regla 2]'))).toEqual([])
    const tree = { ...clean, 'src/features/builder/ScreenView.tsx': `import '@supabase/supabase-js'` }
    expect(check(tree).some((m) => m.includes('[regla 2]') && m.includes('deferred'))).toBe(true)
  })

  it('passes on the real src', () => {
    const raw = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const files = Object.fromEntries(Object.entries(raw).map(([p, s]) => [p.slice(1), s]))
    expect(Object.keys(files).length).toBeGreaterThan(5)
    expect(check(files)).toEqual([])
  })
})
