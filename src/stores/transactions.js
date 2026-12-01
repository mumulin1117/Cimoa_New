import { clone_data } from './seed.js'
import * as select from './selectors.js'
import { default_persistence, STATE_KEY } from '../utils/statePersistence.js'
import { media_repository } from '../utils/mediaRepository.js'
import { inspect_media } from '../utils/mediaCapabilities.js'
import { auth_context_key } from './accountDefaults.js'
import { auth_message } from '../utils/authFeedback.js'
import { verify_native_purchase, load_purchase_products } from '../utils/nativePurchases.js'

const runtimes = new WeakMap()
export const get_runtime = (store) => runtimes.get(store) || { persistence: default_persistence, media: media_repository, inspect_media, clock: Date.now, services: { verify_purchase: verify_native_purchase, purchase_products: load_purchase_products } }
export const configure_store_runtime = (store, options) => runtimes.set(store, { ...get_runtime(store), ...options })
export const make_id = (prefix = 'op') => `${prefix}_${globalThis.crypto?.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`}`
export const failure = (reason, message) => ({ success: false, reason, message })
export const unavailable = (label) => failure('service_unavailable', `${label} is currently unavailable. No changes were made.`)
export const require_auth = (data, now) => select.ensure(select.authenticated(data, now), 'Your session has expired. Please log in again.')
export const require_target = (data, target) => select.ensure(target !== select.owner_id(data) && select.visible(data, target), 'This profile is unavailable.')
export const require_student = (data) => select.ensure(select.social_eligible(data), 'Complete account verification and profile setup first.')

export function transact(store, operation, mutation, options = {}) {
  if (store.hydration_status !== 'ready') return failure('storage_not_ready', 'Your information is unavailable. Please try again.')
  try {
    const data = clone_data(store.data)
    const now = get_runtime(store).clock()
    if (!options.public) require_auth(data, now)
    if (options.expected_owner) select.ensure(options.expected_owner === select.owner_id(data), 'The account changed. Please retry.')
    if (options.expected_context !== undefined) select.ensure(options.expected_context === auth_context_key(data), 'Your session changed. Reopen this page and retry.')
    if (options.is_current) select.ensure(options.is_current(), 'This operation was cancelled. No changes were made.')
    if (operation) {
      select.ensure(typeof operation.id === 'string' && operation.id.length > 0, 'This request is incomplete. Please return and try again.')
      const existing = data.operation_receipts.find((row) => row.owner_user_id === select.owner_id(data) && row.operation_id === operation.id)
      if (existing) {
        select.ensure(existing.fingerprint === operation.fingerprint, 'This request has changed. Please return and try again.')
        return { success: true, data: clone_data(existing.result), repeated: true }
      }
    }
    const result = mutation(data, now) ?? null
    if (operation) data.operation_receipts.push({ owner_user_id: select.owner_id(data), operation_id: operation.id, fingerprint: operation.fingerprint, result, created_at: now })
    data.revision += 1
    data.updated_at = now
    select.validate_data(data)
    get_runtime(store).persistence.write(STATE_KEY, clone_data(data))
    if (auth_context_key(store.data) !== auth_context_key(data)) {
      store.introduction_forms = []
      store.discover_cursor = null
      store.requested_voice = ''
      store.autoplay_voice = ''
      store.discover_mode = 'Voices'
      store.discover_voice_index = 0
      store.auto_match_guide_session = null
      store.discover_guide_session = null
    }
    store.data = data
    store.clock_ms = now
    if (store.discover_guide_session && !store.discover_guide.started) store.discover_guide_session = null
    store.last_error = ''
    return { success: true, data: result }
  } catch (error) {
    store.last_error = auth_message(error.message, 'Your changes couldn’t be completed. Please try again.')
    return failure('operation_failed', store.last_error)
  }
}
export const operation = (id, type, payload) => ({ id, fingerprint: JSON.stringify([type, payload]) })
export function add_transaction(data, amount, key, kind, related_id, now) {
  const owner = select.owner_id(data)
  select.ensure(Number.isInteger(amount) && amount !== 0, 'Invalid coin amount.')
  select.ensure(!data.coin_transactions.some((row) => row.owner_user_id === owner && row.business_key === key), 'This coin operation was already completed.')
  select.ensure(select.balance(data) + amount >= 0, 'Not enough coins.')
  const row = { transaction_id: make_id('txn'), owner_user_id: owner, business_key: key, kind, related_id, amount, status: 'completed', created_at: now }
  data.coin_transactions.push(row)
  return row
}
export function connect_users(data, other, now, source = {}) {
  const owner = select.owner_id(data)
  for (const [from_user_id, to_user_id] of [[owner, other], [other, owner]]) {
    let consent = data.relationships.find(row => row.from_user_id === from_user_id && row.to_user_id === to_user_id)
    if (!consent) { consent = { relationship_id: make_id('rel'), from_user_id, to_user_id }; data.relationships.push(consent) }
    Object.assign(consent, { created_at: now, source_request_id: source.request_id || null, source_match_id: source.match_id || null })
  }
  let conversation = data.conversations.find((row) => row.kind === 'direct' && row.participant_ids.includes(owner) && row.participant_ids.includes(other))
  if (!conversation) {
    conversation = { conversation_id: make_id('conversation'), kind: 'direct', participant_ids: [owner, other], event_id: null }
    data.conversations.push(conversation)
  }
  for (const match of data.match_sessions) if ([match.owner_user_id, match.candidate_id].includes(owner) && [match.owner_user_id, match.candidate_id].includes(other) && ['searching', 'paused', 'found', 'waiting'].includes(match.status)) { match.status = 'left'; match.resolved_at = now; match.resolution = 'connected_elsewhere' }
  for (const request of data.requests) if (request.status === 'pending' && [request.sender_id, request.recipient_id].includes(owner) && [request.sender_id, request.recipient_id].includes(other)) { request.status = 'cancelled'; request.resolved_at = now }
  return conversation.conversation_id
}
export function disconnect_for_block(data, target, now) {
  const owner = select.owner_id(data)
  data.relationships = data.relationships.filter((row) => ![row.from_user_id, row.to_user_id].includes(owner) || ![row.from_user_id, row.to_user_id].includes(target))
  for (const row of data.requests) {
    if (row.status === 'pending' && [row.sender_id, row.recipient_id].includes(owner) && [row.sender_id, row.recipient_id].includes(target)) {
      row.status = 'cancelled'
      row.resolved_at = now
    }
  }
  for (const row of data.match_sessions) if ([row.owner_user_id, row.candidate_id].includes(owner) && [row.owner_user_id, row.candidate_id].includes(target) && !['connected', 'passed', 'expired', 'no_match', 'left'].includes(row.status)) row.status = 'left'
  const direct_ids = data.conversations.filter((row) => row.kind === 'direct' && row.participant_ids.includes(owner) && row.participant_ids.includes(target)).map((row) => row.conversation_id)
  data.conversations = data.conversations.filter((row) => !direct_ids.includes(row.conversation_id))
  data.call_sessions = data.call_sessions.filter(row => !direct_ids.includes(row.conversation_id))
  data.messages = data.messages.filter((row) => !direct_ids.includes(row.conversation_id))
}
export const password_hash = async (password) => {
  select.ensure(globalThis.crypto?.subtle, 'Secure authentication is unavailable.')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`cimoa-fixture:${password}`))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
