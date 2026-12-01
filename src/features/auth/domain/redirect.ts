const ALLOWED = /^\/app(\/p\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/i
const KEY = 'hyvento:return-to'

/** Returns a same-origin path from the allow-list (/app or /app/p/<uuid>), else '/app'. No search, no hash. */
export function safeReturnTo(value: string | null | undefined, origin: string): string {
  try {
    const url = new URL(value ?? '', origin)
    return url.origin === new URL(origin).origin && ALLOWED.test(url.pathname) ? url.pathname : '/app'
  } catch {
    return '/app'
  }
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const defaultStore = (): Store | undefined => {
  try {
    return globalThis.sessionStorage
  } catch {
    return undefined
  }
}

/** Remembers the wanted destination across the sign-up / email round trip. Storage failures are ignored. */
export function saveReturnTo(value: string, origin: string, store: Store | undefined = defaultStore()): void {
  try {
    store?.setItem(KEY, safeReturnTo(value, origin))
  } catch {
    /* storage unavailable: the user will land on /app */
  }
}

/** Reads the saved destination once (it is removed) and validates it again. */
export function takeReturnTo(origin: string, store: Store | undefined = defaultStore()): string {
  try {
    const raw = store?.getItem(KEY)
    store?.removeItem(KEY)
    return safeReturnTo(raw, origin)
  } catch {
    return '/app'
  }
}
