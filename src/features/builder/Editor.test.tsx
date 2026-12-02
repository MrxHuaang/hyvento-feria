import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Router, Switch } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryAuth } from '../auth/data/memoryAuth'
import type { AuthGateway, Session } from '../auth/domain/types'
import { AppShell } from '../auth/ui/AppShell'
import { AuthProvider } from '../auth/ui/AuthProvider'
import { createMemoryProjects } from '../projects/data/memoryProjects'
import { newBlock, newProject, type Block, type Platform } from '../projects/domain/project'
import { ProjectError, type ProjectRepository } from '../projects/domain/repository'
import { ProjectsProvider } from '../projects/ui/ProjectsProvider'
import { draftKey, listDrafts, writeDraft } from './drafts'
import { Editor } from './Editor'
import { SAVE_DELAY } from './useAutosave'

const USER = 'u-ana'
const ana: Session = { userId: USER, email: 'ana@prueba.co', name: 'Ana', verified: true }
const verified = (over: Partial<AuthGateway> = {}): AuthGateway => ({ ...createMemoryAuth(), init: async () => ({ session: ana, returnError: null }), ...over })
const repo = () => createMemoryProjects({ userId: () => USER })

// jsdom has no showModal/close on <dialog>: minimal stand-ins, test only.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

/** The layout query (min-width: 1024px) answers `desktop`; jsdom has no layout of its own. */
const viewport = (desktop: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({ matches: desktop && query === '(min-width: 1024px)', media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false }) as MediaQueryList,
  )

// Autosave waits SAVE_DELAY: fake timers that also follow real time, so findBy* and waitFor keep working.
let user: ReturnType<typeof userEvent.setup>
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  sessionStorage.clear()
  localStorage.clear()
  viewport(true) // desktop unless a test says otherwise
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

async function create(platform: Platform, blocks: Block[] = [], r: ProjectRepository = repo()) {
  const doc = newProject(platform, 'Mi Tienda')
  doc.screens[0].blocks = blocks
  return { r, p: await r.create(doc) }
}

async function open(platform: Platform, blocks: Block[] = []) {
  const { r, p } = await create(platform, blocks)
  mount(p.id, r)
  await screen.findByRole('region', { name: 'Lienzo' })
  return { r, id: p.id }
}

const routes = (
  <Switch>
    <Route path="/app/p/:id">{(params) => <Editor id={params.id} />}</Route>
    <Route path="/app">
      <p>Lista de proyectos</p>
    </Route>
  </Switch>
)

/** The editor under /app/p/:id, optionally inside AppShell, with a list page at /app. */
function mount(id: string, r: ProjectRepository = repo(), { shell = false, gateway = verified() } = {}) {
  const loc = memoryLocation({ path: `/app/p/${id}`, record: true })
  const view = render(
    <AuthProvider gateway={gateway}>
      <Router hook={loc.hook} searchHook={loc.searchHook}>
        <ProjectsProvider repo={r}>{shell ? <AppShell>{routes}</AppShell> : routes}</ProjectsProvider>
      </Router>
    </AuthProvider>,
  )
  return { history: loc.history!, view }
}

const canvas = () => within(screen.getByRole('region', { name: 'Lienzo' }))
const library = () => within(screen.getByRole('complementary', { name: 'Biblioteca' }))
const card = (name: string) => library().getByRole('button', { name: new RegExp(`^${name}`) })
// The editor's status line (dnd-kit keeps its own, silent, live region outside the editor).
const status = () => within(screen.getByRole('main', { name: /^Editor de/ })).getByRole('status')

describe('Editor', () => {
  it('abre un proyecto móvil con el marco de teléfono', async () => {
    await open('movil')
    expect(document.querySelector('[data-frame="phone"]')).not.toBeNull()
    expect(canvas().getByText('Toca un componente de la biblioteca para empezar')).toBeInTheDocument()
  })

  it('pulsar un componente de la biblioteca lo añade al lienzo, elegido, y lo anuncia', async () => {
    await open('movil')
    await user.click(card('Lista'))
    expect(canvas().getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true')
    expect(status()).toHaveTextContent('Se añadió «Lista»')
  })

  it('el buscador filtra sin tildes ni mayúsculas y conserva Personalizado', async () => {
    await open('movil')
    await user.type(library().getByRole('searchbox'), 'PESTANAS')
    expect(card('Barra de pestañas')).toBeInTheDocument()
    expect(library().queryByRole('button', { name: /^Lista/ })).toBeNull()
    expect(card('Personalizado')).toBeInTheDocument()
  })

  it('con una barra de pestañas ya puesta su tarjeta queda deshabilitada con el motivo', async () => {
    await open('movil', [newBlock('movil.barra-pestanas', { cantidad: '4', activa: '1' })])
    const c = card('Barra de pestañas')
    expect(c).toHaveAttribute('aria-disabled', 'true')
    expect(c).toHaveTextContent('Ya hay una barra de pestañas en esta pantalla')
    await user.click(c)
    expect(canvas().getAllByRole('button', { name: 'Barra de pestañas' })).toHaveLength(1)
  })

  it('en escritorio se añaden barra de menú y barra de herramientas y las dos se pintan', async () => {
    await open('escritorio')
    await user.click(card('Barra de menú'))
    await user.click(card('Barra de herramientas'))
    expect(canvas().getByRole('button', { name: 'Barra de menú' })).toBeInTheDocument()
    expect(canvas().getByRole('button', { name: 'Barra de herramientas' })).toBeInTheDocument()
    expect(document.querySelectorAll('[data-zone="superior"] [data-block-id]')).toHaveLength(2)
  })

  it('añadir una pantalla y volver conserva los bloques de cada una', async () => {
    await open('movil')
    await user.click(card('Lista'))
    await user.click(screen.getByRole('button', { name: 'Añadir pantalla' }))
    expect(screen.getByRole('tab', { name: 'Pantalla 2' })).toHaveAttribute('aria-selected', 'true')
    await user.click(card('Barra superior'))
    expect(canvas().queryByRole('button', { name: 'Lista' })).toBeNull()
    await user.click(screen.getByRole('tab', { name: 'Inicio' }))
    expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    expect(canvas().queryByRole('button', { name: 'Barra superior' })).toBeNull()
    await user.click(screen.getByRole('tab', { name: 'Pantalla 2' }))
    expect(canvas().getByRole('button', { name: 'Barra superior' })).toBeInTheDocument()
  })

  it('un campo con una opción desconocida se abre con su valor predeterminado y se guarda así', async () => {
    const { r, id } = await open('web', [newBlock('web.hero', { titulo: 'Hola', disposicion: 'rara' })])
    expect(await screen.findByText('Guardando…')).toBeInTheDocument()
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    const props = (await r.get(id)).doc.screens[0].blocks[0].props
    expect(props).toMatchObject({ titulo: 'Hola', disposicion: 'dividida' })
  })

  it('un id inexistente muestra «No encontramos ese proyecto» con enlace a /app', async () => {
    mount('00000000-0000-4000-8000-000000000000')
    expect(await screen.findByRole('heading', { name: 'No encontramos ese proyecto' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a mis proyectos' })).toHaveAttribute('href', '/app')
  })

  it('la biblioteca de un proyecto web no muestra componentes móviles', async () => {
    await open('web')
    expect(card('Portada')).toBeInTheDocument()
    expect(library().queryByRole('button', { name: /^Barra de pestañas/ })).toBeNull()
    expect(library().queryByRole('button', { name: /^Lista/ })).toBeNull()
  })

  it('añade bajo el bloque elegido dentro de su zona', async () => {
    await open('web')
    await user.click(card('Portada'))
    await user.click(card('Portada'))
    const [first] = canvas().getAllByRole('button', { name: 'Portada' })
    await user.click(first)
    await user.click(card('Personalizado'))
    expect(canvas().getAllByRole('button', { name: /^(Portada|Personalizado)$/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Portada',
      'Personalizado',
      'Portada',
    ])
  })

  it('renombra el proyecto en línea y guarda con la base conocida dos veces seguidas', async () => {
    const { r, id } = await open('movil')
    const name = screen.getByRole('textbox', { name: 'Nombre del proyecto' })
    await user.clear(name)
    await user.type(name, 'Agenda{Enter}')
    await wait(SAVE_DELAY)
    await screen.findByText('Guardado')
    await user.click(card('Lista'))
    await wait(SAVE_DELAY)
    await waitFor(async () => expect((await r.get(id)).doc.screens[0].blocks).toHaveLength(1))
    expect((await r.get(id)).doc.name).toBe('Agenda')
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
  })
})

// ---- Autosave, conflicts, drafts and leaving (plan.md §9.4, §16.3) ------------------------------------

/** Saves fail with 'red' while `state.fail`. */
function flaky(r: ProjectRepository = repo()) {
  const state = { fail: true }
  const wrapped: ProjectRepository = { ...r, save: (id, doc, base) => (state.fail ? Promise.reject(new ProjectError('red')) : r.save(id, doc, base)) }
  return { state, repo: wrapped }
}

/** localStorage.setItem throws (storage blocked); sessionStorage, used by the memory repository, still works. */
function blockLocalStorage() {
  const setItem = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
    if (this === localStorage) throw new DOMException('Bloqueado', 'SecurityError')
    setItem.call(this, k, v)
  })
}

const blocksOf = async (r: ProjectRepository, id: string) => (await r.get(id)).doc.screens[0].blocks.map((b) => b.type)
const dialog = (name: string) => screen.findByRole('heading', { name })
const addFrom = (v: ReturnType<typeof within>, name: string) =>
  user.click(within(v.getByRole('complementary', { name: 'Biblioteca' })).getByRole('button', { name: new RegExp(`^${name}`) }))

describe('Editor · guardado automático', () => {
  it('tras editar muestra «Guardando…» y luego «Guardado»', async () => {
    const { r, id } = await open('movil')
    expect(screen.getByText('Guardado')).toBeInTheDocument()
    await user.click(card('Lista'))
    expect(screen.getByText('Guardando…')).toBeInTheDocument()
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    expect(await blocksOf(r, id)).toEqual(['movil.lista'])
  })

  it('con el repositorio fallando muestra «Sin guardar · Reintentar» y el reintento guarda', async () => {
    const { r, p } = await create('movil')
    const f = flaky(r)
    mount(p.id, f.repo)
    await screen.findByRole('region', { name: 'Lienzo' })
    await user.click(card('Lista'))
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Sin guardar ·')).toBeInTheDocument()
    f.state.fail = false
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    expect(await blocksOf(r, p.id)).toEqual(['movil.lista'])
  })

  it('ofrece recuperar un borrador de la misma base; al aceptar el lienzo lo muestra y se guarda', async () => {
    const { r, p } = await create('movil')
    const doc = { ...p.doc, screens: [{ ...p.doc.screens[0], blocks: [newBlock('movil.lista', {})] }] }
    writeDraft(USER, p.id, 'otra', { doc, baseUpdatedAt: p.updatedAt })
    mount(p.id, r)
    await dialog('Recuperar cambios sin guardar')
    expect(canvas().queryByRole('button', { name: 'Lista' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Recuperar' }))
    expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    expect(await blocksOf(r, p.id)).toEqual(['movil.lista'])
    expect(listDrafts(USER, p.id)).toEqual([])
  })

  it('descartar el borrador lo borra y deja el proyecto como estaba', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Borrador' }, baseUpdatedAt: p.updatedAt })
    mount(p.id, r)
    await dialog('Recuperar cambios sin guardar')
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(listDrafts(USER, p.id)).toEqual([])
    expect(screen.getByRole('textbox', { name: 'Nombre del proyecto' })).toHaveValue('Mi Tienda')
    await wait(SAVE_DELAY * 2)
    expect((await r.get(p.id)).updatedAt).toBe(p.updatedAt)
  })

  it('con un borrador de otra base pide decidir y no guarda nada hasta entonces', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Mía' }, baseUpdatedAt: 'una-version-anterior' })
    mount(p.id, r)
    await dialog('Hay una versión guardada más reciente')
    await wait(SAVE_DELAY * 3)
    expect((await r.get(p.id)).updatedAt).toBe(p.updatedAt)
    await user.click(screen.getByRole('button', { name: 'Sobrescribir con mi versión' }))
    await wait(SAVE_DELAY)
    await waitFor(async () => expect((await r.get(p.id)).doc.name).toBe('Mía'))
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
  })

  it('al abrir la recuperación el foco está en «Recuperar» e Intro recupera', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Borrador' }, baseUpdatedAt: p.updatedAt })
    mount(p.id, r)
    await dialog('Recuperar cambios sin guardar')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Recuperar' }))
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Nombre del proyecto' })).toHaveValue('Borrador')
  })

  it('el conflicto al abrir enfoca el título: Intro no elige ninguna versión', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Mía' }, baseUpdatedAt: 'una-version-anterior' })
    mount(p.id, r)
    const title = await dialog('Hay una versión guardada más reciente')
    expect(document.activeElement).toBe(title)
    await user.keyboard('{Enter}')
    expect(listDrafts(USER, p.id)).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Hay una versión guardada más reciente' })).toBeInTheDocument()
  })

  it('si el borrador cambió después de abrir el diálogo, descartar no lo borra y vuelve a ofrecerlo', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Primera' }, baseUpdatedAt: p.updatedAt })
    mount(p.id, r)
    await dialog('Recuperar cambios sin guardar')
    await wait(5)
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Posterior' }, baseUpdatedAt: p.updatedAt }) // the other tab keeps editing
    await user.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(listDrafts(USER, p.id).map((d) => d.doc.name)).toEqual(['Posterior'])
    expect(screen.getByRole('heading', { name: 'Recuperar cambios sin guardar' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Recuperar' }))
    expect(screen.getByRole('textbox', { name: 'Nombre del proyecto' })).toHaveValue('Posterior')
  })

  it('recuperar conserva el borrador original hasta guardar la copia (sin red y sin almacenamiento)', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Recuperado' }, baseUpdatedAt: p.updatedAt })
    const f = flaky(r)
    mount(p.id, f.repo)
    await dialog('Recuperar cambios sin guardar')
    blockLocalStorage()
    await user.click(screen.getByRole('button', { name: 'Recuperar' }))
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Sin guardar ·')).toBeInTheDocument()
    expect(listDrafts(USER, p.id).map((d) => d.draftId)).toEqual(['otra'])
    f.state.fail = false
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    await waitFor(() => expect(listDrafts(USER, p.id)).toEqual([]))
  })

  it('no ofrece el borrador que un editor abierto (en otra pestaña) todavía tiene', async () => {
    const { r, p } = await create('movil')
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'De la otra pestaña' }, baseUpdatedAt: p.updatedAt })
    const held = new Set([draftKey(USER, p.id, 'otra')])
    const locks = {
      request: (name: string, _o: unknown, cb: () => Promise<void>) => (held.add(name), cb()),
      query: async () => ({ held: [...held].map((name) => ({ name })) }),
    }
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { locks }))
    try {
      mount(p.id, r)
      await screen.findByRole('region', { name: 'Lienzo' })
      await wait(10)
      expect(screen.queryByRole('heading', { name: 'Recuperar cambios sin guardar' })).toBeNull()
      expect(listDrafts(USER, p.id).map((d) => d.draftId)).toEqual(['otra'])
      held.delete(draftKey(USER, p.id, 'otra')) // that editor closed: the draft is offered on the next open
      cleanup()
      mount(p.id, r)
      expect(await dialog('Recuperar cambios sin guardar')).toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('si otro elimina el proyecto mientras se edita, deja de reintentar y ofrece guardarlo como proyecto nuevo', async () => {
    const { r, p } = await create('movil')
    const save = vi.spyOn(r, 'save')
    const { history } = mount(p.id, r)
    await screen.findByRole('region', { name: 'Lienzo' })
    await r.remove(p.id) // another tab
    await user.click(card('Lista'))
    await wait(SAVE_DELAY)
    expect(await dialog('No encontramos ese proyecto')).toBeInTheDocument()
    const calls = save.mock.calls.length
    await wait(60_000)
    expect(save.mock.calls.length).toBe(calls)
    expect(listDrafts(USER, p.id)).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Guardarlos como proyecto nuevo' }))
    await waitFor(() => expect(history.at(-1)).not.toBe(`/app/p/${p.id}`))
    const id = history.at(-1)!.split('/').at(-1)!
    expect(await blocksOf(r, id)).toEqual(['movil.lista'])
    expect(listDrafts(USER, p.id)).toEqual([])
  })

  it('al volver al enlace de un proyecto eliminado ofrece el borrador que quedó', async () => {
    const { r, p } = await create('movil')
    await r.remove(p.id)
    writeDraft(USER, p.id, 'otra', { doc: { ...p.doc, name: 'Huérfano' }, baseUpdatedAt: p.updatedAt })
    mount(p.id, r)
    await dialog('No encontramos ese proyecto')
    expect(screen.getByText(/Huérfano/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardarlos como proyecto nuevo' })).toBeInTheDocument()
  })

  it('un nombre a medio escribir (campo aún enfocado) ya cuenta como cambio y queda en el borrador', async () => {
    const { id } = await open('movil')
    const field = screen.getByRole('textbox', { name: 'Nombre del proyecto' })
    await user.clear(field)
    await user.type(field, 'Nueva')
    expect(field).toHaveFocus()
    expect(screen.getByText('Guardando…')).toBeInTheDocument() // the leave guard and beforeunload see it
    expect(listDrafts(USER, id)[0].doc.name).toBe('Nueva')
    await user.keyboard('{Escape}')
    expect(field).toHaveValue('Mi Tienda')
  })

  it('el nombre de una pantalla a medio escribir también queda en el borrador', async () => {
    const { id } = await open('movil')
    await user.dblClick(within(screen.getByRole('tablist', { name: 'Pantallas' })).getAllByRole('tab')[0])
    const field = await screen.findByRole('textbox', { name: 'Nombre de la pantalla' })
    expect(field).toHaveFocus()
    await user.keyboard('Portada') // replaces the selected name
    expect(field).toHaveFocus()
    expect(listDrafts(USER, id)[0].doc.screens[0].name).toBe('Portada')
  })

  describe('dos editores sobre el mismo proyecto', () => {
    async function race() {
      const { r, p } = await create('movil')
      const a = within(mount(p.id, r).view.container)
      const b = within(mount(p.id, r).view.container)
      await a.findByRole('region', { name: 'Lienzo' })
      await b.findByRole('region', { name: 'Lienzo' })
      await addFrom(a, 'Lista')
      await wait(SAVE_DELAY)
      await waitFor(() => expect(a.getByText('Guardado')).toBeInTheDocument())
      await addFrom(b, 'Barra superior')
      await wait(SAVE_DELAY)
      await b.findByRole('heading', { name: 'Hay una versión guardada más reciente' })
      return { r, p, b }
    }

    it('el segundo en guardar ve el conflicto, su borrador sigue y «Sobrescribir con mi versión» guarda', async () => {
      const { r, p, b } = await race()
      expect(await blocksOf(r, p.id)).toEqual(['movil.lista'])
      const drafts = listDrafts(USER, p.id)
      expect(drafts).toHaveLength(1)
      expect(drafts[0].doc.screens[0].blocks.map((x) => x.type)).toEqual(['movil.barra-superior'])
      await user.click(b.getByRole('button', { name: 'Sobrescribir con mi versión' }))
      await waitFor(() => expect(b.getByText('Guardado')).toBeInTheDocument())
      expect(await blocksOf(r, p.id)).toEqual(['movil.barra-superior'])
      expect(listDrafts(USER, p.id)).toEqual([])
    })

    it('«Quedarme con la versión guardada» carga la del otro y borra el borrador', async () => {
      const { p, b } = await race()
      await user.click(b.getByRole('button', { name: 'Quedarme con la versión guardada' }))
      const lienzo = within(b.getByRole('region', { name: 'Lienzo' }))
      await waitFor(() => expect(lienzo.getByRole('button', { name: 'Lista' })).toBeInTheDocument())
      expect(lienzo.queryByRole('button', { name: 'Barra superior' })).toBeNull()
      expect(b.getByText('Guardado')).toBeInTheDocument()
      expect(listDrafts(USER, p.id)).toEqual([])
    })
  })

  describe('salir', () => {
    it('«Mis proyectos» con cambios pendientes guarda antes de navegar', async () => {
      const { r, p } = await create('movil')
      const { history } = mount(p.id, r, { shell: true })
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      await user.click(screen.getByRole('link', { name: 'Mis proyectos' }))
      await screen.findByText('Lista de proyectos')
      expect(history.at(-1)).toBe('/app')
      expect(await blocksOf(r, p.id)).toEqual(['movil.lista'])
    })

    it('si el guardado falla no navega y ofrece reintentar o salir con el borrador', async () => {
      const { r, p } = await create('movil')
      const f = flaky(r)
      const { history } = mount(p.id, f.repo, { shell: true })
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      await user.click(screen.getByRole('link', { name: 'Mis proyectos' }))
      await dialog('No pudimos guardar tus cambios')
      expect(history).toEqual([`/app/p/${p.id}`])
      f.state.fail = false
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reintentar' }))
      await screen.findByText('Lista de proyectos')
      expect(await blocksOf(r, p.id)).toEqual(['movil.lista'])
    })

    it('«Salir» cierra la sesión solo después de guardar', async () => {
      const log: string[] = []
      const { r, p } = await create('movil')
      const logged: ProjectRepository = {
        ...r,
        save: async (...a) => {
          const u = await r.save(...a)
          log.push('guardado')
          return u
        },
      }
      const gateway = verified()
      const signOut = gateway.signOut
      gateway.signOut = async () => {
        log.push('salida')
        await signOut()
      }
      const { history } = mount(p.id, logged, { shell: true, gateway })
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      await user.click(screen.getByRole('button', { name: 'Salir' }))
      await waitFor(() => expect(history.at(-1)).toBe('/acceso'))
      expect(log).toEqual(['guardado', 'salida'])
    })

    it('«Salir» con el guardado fallando espera la decisión y conserva el borrador', async () => {
      const { r, p } = await create('movil')
      const { history } = mount(p.id, flaky(r).repo, { shell: true })
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      await user.click(screen.getByRole('button', { name: 'Salir' }))
      await dialog('No pudimos guardar tus cambios')
      expect(history.at(-1)).toBe(`/app/p/${p.id}`)
      await user.click(screen.getByRole('button', { name: 'Salir y conservar el borrador en este equipo' }))
      await waitFor(() => expect(history.at(-1)).toBe('/acceso'))
      expect(listDrafts(USER, p.id)).toHaveLength(1)
    })
  })

  describe('Atrás del navegador', () => {
    // The browser's own history (wouter's default location), as Atrás really works.
    function mountInBrowser(id: string, r: ProjectRepository) {
      history.replaceState(null, '', '/app')
      history.pushState(null, '', `/app/p/${id}`)
      render(
        <AuthProvider gateway={verified()}>
          <ProjectsProvider repo={r}>{routes}</ProjectsProvider>
        </AuthProvider>,
      )
    }
    afterEach(() => history.replaceState(null, '', '/'))

    it('sin respaldo local y con cambios sin guardar, Atrás deja la URL del editor y abre el diálogo', async () => {
      blockLocalStorage()
      const { r, p } = await create('movil')
      mountInBrowser(p.id, r)
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      expect(screen.getByText('Sin respaldo local')).toBeInTheDocument()
      history.back()
      await dialog('No pudimos guardar tus cambios')
      expect(location.pathname).toBe(`/app/p/${p.id}`)
      expect(screen.queryByText('Lista de proyectos')).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Salir y perder los cambios' }))
      expect(await screen.findByText('Lista de proyectos')).toBeInTheDocument()
      expect(location.pathname).toBe('/app')
    })

    it('sin Navigation API, Adelante con cambios sin respaldo va a la página de adelante al confirmar (no hacia atrás)', async () => {
      blockLocalStorage()
      const { r, p } = await create('movil')
      history.replaceState(null, '', '/inicio-de-la-prueba')
      history.pushState(null, '', `/app/p/${p.id}`)
      history.pushState(null, '', '/app')
      history.back()
      await waitFor(() => expect(location.pathname).toBe(`/app/p/${p.id}`))
      render(
        <AuthProvider gateway={verified()}>
          <ProjectsProvider repo={r}>{routes}</ProjectsProvider>
        </AuthProvider>,
      )
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      history.forward()
      await dialog('No pudimos guardar tus cambios')
      expect(location.pathname).toBe(`/app/p/${p.id}`)
      await user.click(screen.getByRole('button', { name: 'Salir y perder los cambios' }))
      expect(await screen.findByText('Lista de proyectos')).toBeInTheDocument()
      expect(location.pathname).toBe('/app')
    })

    it('con Navigation API reanuda el mismo recorrido por su clave y, si no se completa, la guarda sigue activa', async () => {
      blockLocalStorage()
      const nav = Object.assign(new EventTarget(), { traverseTo: vi.fn(() => ({ finished: Promise.reject(new Error('abortado')) })) })
      vi.stubGlobal('navigation', nav)
      const traverse = (key: string) => {
        const e = Object.assign(new Event('navigate', { cancelable: true }), { navigationType: 'traverse', destination: { key } })
        nav.dispatchEvent(e)
        return e
      }
      try {
        const { r, p } = await create('movil')
        mountInBrowser(p.id, r)
        await screen.findByRole('region', { name: 'Lienzo' })
        await user.click(card('Lista'))
        expect(traverse('adelante').defaultPrevented).toBe(true)
        await user.click(await screen.findByRole('button', { name: 'Salir y perder los cambios' }))
        expect(nav.traverseTo).toHaveBeenCalledWith('adelante')
        await act(async () => {})
        expect(traverse('otra').defaultPrevented).toBe(true) // the traversal failed: the guard asks again
        expect(await dialog('No pudimos guardar tus cambios')).toBeInTheDocument()
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it('con respaldo local Atrás sale y al volver al proyecto se ofrece recuperar', async () => {
      const { r, p } = await create('movil')
      mountInBrowser(p.id, flaky(r).repo)
      await screen.findByRole('region', { name: 'Lienzo' })
      await user.click(card('Lista'))
      history.back()
      expect(await screen.findByText('Lista de proyectos')).toBeInTheDocument()
      history.pushState(null, '', `/app/p/${p.id}`)
      await dialog('Recuperar cambios sin guardar')
      await user.click(screen.getByRole('button', { name: 'Recuperar' }))
      expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    })
  })
})

describe('Editor · resumen', () => {
  it('guarda al abrir el resumen, enlaza a WhatsApp con la referencia y marca el proyecto', async () => {
    const { r, id } = await open('movil')
    await user.click(card('Lista'))
    await user.click(screen.getByRole('button', { name: 'Ver resumen' }))
    const link = await screen.findByRole('link', { name: /Abrir en WhatsApp/ })
    const text = decodeURIComponent(new URL(link.getAttribute('href')!).searchParams.get('text')!)
    expect(text.split('\n')[0]).toContain(id)
    expect((await r.get(id)).doc.screens[0].blocks).toHaveLength(1)
    await user.click(link)
    await waitFor(async () => expect((await r.list())[0].whatsappAt).not.toBeNull())
  })
})

describe('Editor · teléfono (< 1024 px)', () => {
  beforeEach(() => viewport(false))
  const panel = () => within(screen.getByRole('complementary', { name: 'Panel del bloque' }))

  it('el panel inferior tiene Biblioteca, Capas, Estilo y Bloque; la biblioteca va dentro y tocar añade', async () => {
    await open('web')
    expect(screen.queryByRole('complementary', { name: 'Biblioteca' })).toBeNull()
    expect(panel().getAllByRole('tab').map((t) => t.textContent)).toEqual(['Biblioteca', 'Capas', 'Estilo', 'Bloque'])
    expect(panel().getByRole('tab', { name: 'Biblioteca' })).toHaveAttribute('aria-selected', 'true')
    await user.click(within(screen.getByRole('tabpanel')).getByRole('button', { name: /^Portada/ }))
    expect(canvas().getByRole('button', { name: 'Portada' })).toHaveAttribute('aria-pressed', 'true')
    expect(panel().getByRole('tab', { name: 'Biblioteca' })).toHaveAttribute('aria-selected', 'true')
  })

  it('elegir un bloque en el lienzo abre «Bloque» y volver a Biblioteca conserva la búsqueda', async () => {
    await open('web', [newBlock('web.hero', { titulo: 'Hola', subtitulo: 'x', boton: 'Ir', disposicion: 'dividida' })])
    await user.type(within(screen.getByRole('tabpanel')).getByRole('searchbox'), 'pie')
    await user.click(canvas().getByRole('button', { name: 'Portada' }))
    expect(panel().getByRole('tab', { name: 'Bloque' })).toHaveAttribute('aria-selected', 'true')
    expect(within(screen.getByRole('tabpanel')).getByLabelText('Título')).toHaveValue('Hola')
    await user.click(panel().getByRole('tab', { name: 'Biblioteca' }))
    expect(within(screen.getByRole('tabpanel')).getByRole('searchbox')).toHaveValue('pie')
  })
})

// ---- Drag and drop (plan.md §9.3) ---------------------------------------------------------------------

/** Names of the canvas blocks in screen order. */
const order = () => [...document.querySelectorAll('[data-canvas-block] > [role="button"]')].map((e) => e.getAttribute('aria-label'))
const blocks = (...types: string[]) => types.map((t) => newBlock(t, {}))

/** jsdom has no layout: canvas blocks and Capas rows get stacked rects (two columns) for the keyboard sensor. */
function stackRects() {
  const rect = (el: Element): DOMRect => {
    const kind = el.getAttribute('data-dnd')?.slice(0, 4)
    const list = kind === 'blk:' || kind === 'lay:' ? [...document.querySelectorAll(`[data-dnd^="${kind}"]`)] : []
    const i = list.indexOf(el)
    const [x, y, width, height] = i < 0 ? [0, 0, 0, 0] : [kind === 'blk:' ? 0 : 600, 100 + i * 60, 300, 50]
    return { x, y, left: x, top: y, width, height, right: x + width, bottom: y + height, toJSON: () => ({}) } as DOMRect
  }
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rect(this)
  })
}

describe('Editor · arrastrar y soltar', () => {
  it('las tarjetas siguen siendo botones e Intro añade de inmediato', async () => {
    await open('movil')
    const c = card('Lista')
    expect(c.tagName).toBe('BUTTON')
    c.focus()
    await user.keyboard('{Enter}')
    expect(order()).toEqual(['Lista'])
  })

  it('subir y bajar siguen funcionando en el lienzo y en Capas', async () => {
    await open('movil', blocks('movil.mapa', 'movil.chat'))
    await user.click(canvas().getByRole('button', { name: 'Mapa' }))
    await user.click(canvas().getByRole('button', { name: 'Bajar' }))
    expect(order()).toEqual(['Chat', 'Mapa'])
    await user.click(screen.getByRole('tab', { name: 'Capas' }))
    await user.click(screen.getByRole('button', { name: 'Subir Mapa' }))
    expect(order()).toEqual(['Mapa', 'Chat'])
  })

  it('los ids de tarjetas, bloques, filas y zonas llevan su prefijo y no se repiten entre lienzo y Capas', async () => {
    await open('movil', blocks('movil.barra-superior', 'movil.mapa', 'movil.chat'))
    await user.click(screen.getByRole('tab', { name: 'Capas' }))
    const ids = [...document.querySelectorAll('[data-dnd]')].map((e) => e.getAttribute('data-dnd')!)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => /^(lib|blk|lay|zone):./.test(id))).toBe(true)
    const of = (kind: string) => ids.filter((id) => id.startsWith(`${kind}:`)).map((id) => id.slice(kind.length + 1))
    expect(of('blk')).toHaveLength(3)
    expect(of('lay')).toEqual(of('blk'))
    expect(of('zone')).toEqual(['superior', 'contenido'])
    expect(of('lib')).toContain('movil.lista')
  })

  describe('colocar desde la biblioteca con el teclado', () => {
    it('Espacio, dos flechas abajo y Espacio la insertan en la tercera posición y el foco pasa al bloque nuevo', async () => {
      await open('movil', blocks('movil.mapa', 'movil.chat', 'movil.tarjetas'))
      card('Lista').focus()
      await user.keyboard(' ')
      expect(status()).toHaveTextContent('Se tomó «Lista». Posición 1 de 4')
      expect(document.querySelector('[data-line="antes"] [role="button"]')).toHaveAccessibleName('Mapa')
      await user.keyboard('{ArrowDown}')
      expect(status()).toHaveTextContent('Se tomó «Lista». Posición 2 de 4')
      await user.keyboard('{ArrowDown}')
      expect(status()).toHaveTextContent('Se tomó «Lista». Posición 3 de 4')
      expect(document.querySelector('[data-line="antes"] [role="button"]')).toHaveAccessibleName('Tarjetas')
      await user.keyboard(' ')
      expect(order()).toEqual(['Mapa', 'Chat', 'Lista', 'Tarjetas'])
      expect(status()).toHaveTextContent('Se añadió «Lista» en la posición 3')
      expect(document.activeElement).toBe(canvas().getByRole('button', { name: 'Lista' }))
      expect(document.querySelector('[data-line]')).toBeNull()
    })

    it('en un lienzo vacío hay un único destino y Espacio la añade', async () => {
      await open('movil')
      card('Lista').focus()
      await user.keyboard(' ')
      expect(status()).toHaveTextContent('Se tomó «Lista». Posición 1 de 1')
      expect(document.querySelector('[data-drop-edge="contenido"]')).not.toBeNull()
      await user.keyboard('{ArrowDown}')
      expect(status()).toHaveTextContent('Posición 1 de 1')
      await user.keyboard(' ')
      expect(order()).toEqual(['Lista'])
      expect(document.activeElement).toBe(canvas().getByRole('button', { name: 'Lista' }))
    })

    it('Escape cancela, no añade nada y devuelve el foco a la tarjeta', async () => {
      await open('movil', blocks('movil.mapa'))
      const c = card('Lista')
      c.focus()
      await user.keyboard(' {ArrowDown}{Escape}')
      expect(order()).toEqual(['Mapa'])
      expect(status()).toHaveTextContent('Movimiento cancelado')
      expect(document.activeElement).toBe(c)
      expect(document.querySelector('[data-line]')).toBeNull()
    })

    it('una barra de pestañas tiene un único destino, en la zona inferior', async () => {
      await open('movil', blocks('movil.mapa', 'movil.chat'))
      card('Barra de pestañas').focus()
      await user.keyboard(' ')
      expect(status()).toHaveTextContent('Se tomó «Barra de pestañas». Posición 1 de 1')
      expect(document.querySelector('[data-drop-edge="inferior"]')).not.toBeNull()
      await user.keyboard('{ArrowUp}{ArrowDown}')
      expect(status()).toHaveTextContent('Posición 1 de 1')
      await user.keyboard(' ')
      expect(document.querySelectorAll('[data-zone="inferior"] [data-block-id]')).toHaveLength(1)
      expect(status()).toHaveTextContent('Se añadió «Barra de pestañas» en la posición 1')
    })
  })

  describe('reordenar con el teclado', () => {
    beforeEach(stackRects)

    it('en el lienzo: Espacio toma, las flechas mueven, Espacio suelta y el foco queda en el bloque', async () => {
      await open('movil', blocks('movil.mapa', 'movil.chat', 'movil.tarjetas'))
      canvas().getByRole('button', { name: 'Mapa' }).focus()
      await user.keyboard(' ')
      expect(status()).toHaveTextContent('Se tomó «Mapa»')
      await wait(0)
      await user.keyboard('{ArrowDown}')
      expect(status()).toHaveTextContent('«Mapa» en la posición 2 de 3')
      await user.keyboard('{ArrowDown}')
      expect(status()).toHaveTextContent('«Mapa» en la posición 3 de 3')
      await user.keyboard(' ')
      expect(order()).toEqual(['Chat', 'Tarjetas', 'Mapa'])
      expect(status()).toHaveTextContent('Se soltó «Mapa» en la posición 3 de 3')
      await waitFor(() => expect(document.activeElement).toBe(canvas().getByRole('button', { name: 'Mapa' })))
    })

    it('en el lienzo: Escape lo devuelve a su sitio y el foco sigue en el bloque', async () => {
      await open('movil', blocks('movil.mapa', 'movil.chat', 'movil.tarjetas'))
      const mapa = canvas().getByRole('button', { name: 'Mapa' })
      mapa.focus()
      await user.keyboard(' ')
      await wait(0)
      await user.keyboard('{ArrowDown}{Escape}')
      expect(order()).toEqual(['Mapa', 'Chat', 'Tarjetas'])
      expect(status()).toHaveTextContent('Movimiento cancelado')
      await waitFor(() => expect(document.activeElement).toBe(mapa))
    })

    it('en Capas: el asa toma la fila, las flechas la mueven dentro de su zona y Espacio la suelta', async () => {
      await open('movil', blocks('movil.barra-superior', 'movil.mapa', 'movil.chat', 'movil.tarjetas'))
      await user.click(screen.getByRole('tab', { name: 'Capas' }))
      expect(screen.queryByRole('button', { name: 'Mover Barra superior' })).toBeNull() // alone in a fixed zone
      // jsdom measures the DragOverlay at (0,0): starting from the first content row keeps the nearest centre on it
      screen.getByRole('button', { name: 'Mover Mapa' }).focus()
      await user.keyboard(' ')
      expect(status()).toHaveTextContent('Se tomó «Mapa»')
      await wait(0)
      await user.keyboard('{ArrowDown}')
      expect(status()).toHaveTextContent('«Mapa» en la posición 2 de 3')
      await user.keyboard('{ArrowDown}{ArrowDown}')
      expect(status()).toHaveTextContent('«Mapa» en la posición 3 de 3')
      await user.keyboard(' ')
      expect(order()).toEqual(['Barra superior', 'Chat', 'Tarjetas', 'Mapa'])
      expect(status()).toHaveTextContent('Se soltó «Mapa» en la posición 3 de 3')
      await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mover Mapa' })))
    })
  })
})

describe('Editor · deshacer y rehacer', () => {
  const undoBtn = () => screen.getByRole('button', { name: 'Deshacer' })
  const redoBtn = () => screen.getByRole('button', { name: 'Rehacer' })

  it('deshacer devuelve un bloque eliminado, rehacer lo quita y los botones se deshabilitan sin pasos', async () => {
    await open('movil')
    expect(undoBtn()).toBeDisabled()
    expect(redoBtn()).toBeDisabled()
    await user.click(card('Lista'))
    await user.click(canvas().getAllByRole('button', { name: 'Eliminar' })[0])
    expect(canvas().queryByRole('button', { name: 'Lista' })).toBeNull()
    await user.click(undoBtn())
    expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    expect(redoBtn()).toBeEnabled()
    await user.click(redoBtn())
    expect(canvas().queryByRole('button', { name: 'Lista' })).toBeNull()
    expect(redoBtn()).toBeDisabled()
    await user.click(undoBtn())
    await user.click(undoBtn())
    expect(undoBtn()).toBeDisabled()
  })

  it('Ctrl+Z y Ctrl+Mayús+Z fuera de un campo; dentro de un campo de texto no deshacen el editor', async () => {
    await open('movil')
    await user.click(card('Lista'))
    screen.getByRole('textbox', { name: 'Nombre del proyecto' }).focus()
    await user.keyboard('{Control>}z{/Control}')
    expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    act(() => (document.activeElement as HTMLElement).blur())
    await user.keyboard('{Control>}z{/Control}')
    expect(canvas().queryByRole('button', { name: 'Lista' })).toBeNull()
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}')
    expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
  })

  it('deshacer dispara el guardado automático', async () => {
    const { r, id } = await open('movil')
    await user.click(card('Lista'))
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    await user.click(undoBtn())
    expect(screen.getByText('Guardando…')).toBeInTheDocument()
    await wait(SAVE_DELAY)
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    expect(await blocksOf(r, id)).toEqual([])
  })
})

describe('Editor · formato anterior y asistente', () => {
  it('un proyecto guardado antes de los estilos de barra se abre sin guardar nada y el inspector muestra el estilo por defecto', async () => {
    const viejo = [newBlock('movil.barra-superior', { titulo: 'Pedidos' }), newBlock('movil.barra-pestanas', { cantidad: '4', activa: '1' })]
    const { r, id } = await open('movil', viejo)
    await wait(SAVE_DELAY * 2)
    expect(screen.queryByText('Guardando…')).toBeNull()
    expect((await r.get(id)).doc.screens[0].blocks.map((b) => b.props)).toEqual([{ titulo: 'Pedidos' }, { cantidad: '4', activa: '1' }])
    await user.click(canvas().getByRole('button', { name: 'Barra de pestañas' }))
    expect(screen.getByRole('radio', { name: 'Clásica con etiquetas' })).toHaveAttribute('aria-checked', 'true')
    await user.click(canvas().getByRole('button', { name: 'Barra superior' }))
    expect(screen.getByRole('radio', { name: 'Centrada con atrás y acción' })).toHaveAttribute('aria-checked', 'true')
  })

  it('el asistente se añade, se elige sin asa, se oculta, impide un segundo y se elimina desde Capas', async () => {
    const { r, id } = await open('movil', [newBlock('movil.lista')])
    await user.click(card('Botón de asistente'))
    const fab = canvas().getByRole('button', { name: 'Botón de asistente' })
    expect(fab).toHaveAttribute('aria-pressed', 'true')
    expect(fab).toHaveAttribute('aria-roledescription', 'bloque')
    expect(fab).not.toHaveAttribute('aria-disabled')
    expect(status()).toHaveTextContent('Se añadió «Botón de asistente»')
    const bar = canvas().getByRole('group', { name: 'Acciones de Botón de asistente' })
    expect(within(bar).queryByTitle('Arrastrar')).toBeNull()

    await user.click(within(bar).getByRole('button', { name: 'Ocultar' }))
    expect(canvas().queryByRole('button', { name: 'Botón de asistente' })).toBeNull()
    expect(card('Botón de asistente')).toHaveAttribute('aria-disabled', 'true') // hidden still counts
    await user.click(card('Botón de asistente'))
    await wait(SAVE_DELAY)
    expect((await r.get(id)).doc.screens[0].blocks.filter((b) => b.type === 'comun.agente')).toHaveLength(1)

    await user.click(screen.getByRole('tab', { name: 'Capas' }))
    expect(screen.queryByRole('button', { name: 'Mover Botón de asistente' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Eliminar Botón de asistente' }))
    await wait(SAVE_DELAY)
    expect((await r.get(id)).doc.screens[0].blocks.map((b) => b.type)).toEqual(['movil.lista'])
    expect(card('Botón de asistente')).not.toHaveAttribute('aria-disabled', 'true')
  })
})
