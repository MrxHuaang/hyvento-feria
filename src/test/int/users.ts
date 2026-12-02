import { randomBytes } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { ultimoCorreo } from './mailpit'
import { supabaseLocal } from './supabase'

export const PASSWORD = 'contrasena-segura-1'

/** A client with no stored session, like a fresh browser. */
export function freshClient(): SupabaseClient {
  const { url, key } = supabaseLocal()
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
}

export const randomEmail = (tag = 'u') => `${tag}-${randomBytes(6).toString('hex')}@example.test`

/** Signs up a new user and confirms it with the real link from Mailpit. Returns a signed-in client. */
export async function confirmedUser(tag = 'u'): Promise<{ client: SupabaseClient; email: string; userId: string }> {
  const email = randomEmail(tag)
  const client = freshClient()
  const { error } = await client.auth.signUp({ email, password: PASSWORD })
  if (error) throw error
  const { link } = await ultimoCorreo(email)
  const tokenHash = new URL(link).searchParams.get('token_hash')
  if (!tokenHash) throw new Error(`sin token_hash en ${link}`)
  const { data, error: e2 } = await client.auth.verifyOtp({ token_hash: tokenHash, type: 'email' })
  if (e2 || !data.user) throw e2 ?? new Error('verifyOtp sin usuario')
  return { client, email, userId: data.user.id }
}
