import { act, render, screen, waitFor, within } from '@testing-library/react'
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
import { listDrafts, writeDraft } from './drafts'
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
    expect(screen.getByRole('status')).toHaveTextContent('Se añadió «Lista»')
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
