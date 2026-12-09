import { can_reply } from '../utils/voiceListening.js'
import { profile_greeting_action } from '../utils/discoverNavigation.js'
import { order_discovery, voice_feed } from './voiceFeed.js'
import { computed } from 'vue'
import { defineStore } from 'pinia'
import { create_seed, clone_data } from './seed.js'
import { ensure_account_defaults, registration_profile, session_for, auth_context_key } from './accountDefaults.js'
import { auto_match_actions, matching_context } from './autoMatching.js'
import { apply_priority } from './matchState.js'
import { match_presentation } from './matchPresentation.js'
import { migrate_legacy, upgrade_additive_data } from './migration.js'
import { normalize_email, valid_email, password_error, signup_error, age_from_date, create_local_credential, verify_local_credential } from '../utils/localAuth.js'
import { APP_CONSENT_REVISION, empty_app_consent, has_app_consent } from '../utils/appConsent.js'
import { community_rules, registration_agreements } from '../utils/registrationCatalog.js'
import { onboarding_context, onboarding_actions } from './onboarding.js'
import { profile_context, profile_edit_actions } from './profileEditing.js'
import { profile_preference_groups } from './profilePreferences.js'
import { coin_ledger_detail } from './coinSelectors.js'
import { available_coin_packages, configured_coin_package } from './coinPackages.js'
import { load_purchase_products, purchase_payload } from '../utils/nativePurchases.js'
import { ONBOARDING_FLOW, ONBOARDING_GOALS, ONBOARDING_INTEREST_IDS, onboarding_catalog } from '../utils/onboardingFlow.js'
import { local_verification_context, valid_local_code } from '../utils/localVerification.js'
import { auth_message } from '../utils/authFeedback.js'
import * as s from './selectors.js'
import * as ev from './eventSelectors.js'
import { event_group, event_message_actions } from './eventMessaging.js'
import { direct_conversation, direct_message_actions } from './directMessaging.js'
import { waiting_call, waiting_call_actions } from './waitingCalls.js'
import { connection_for, connection_request } from './connectionEntities.js'
import { home_feed } from './homeFeed.js'
import { auto_match_guide_context, auto_match_guide_actions } from './autoMatchGuide.js'
import { discover_guide_context, discover_guide_actions } from './discoverGuide.js'
import { introduction_context } from './discoverFlow.js'
import { introduction_form_actions, introduction_form_data } from './introductionForms.js'
import { discover_cursor_actions, discover_cursor_index } from './discoverCursor.js'
import { STATE_KEY, LEGACY_KEY } from '../utils/statePersistence.js'
import { get_locale, set_locale, SUPPORTED_LOCALES } from '../i18n/index.js'
import { get_runtime, transact, operation, make_id, failure, unavailable, require_auth, require_target, require_student, password_hash, add_transaction, connect_users, disconnect_for_block } from './transactions.js'
export { configure_store_runtime, make_id as make_operation_id } from './transactions.js'
const own = (data, rows) => rows.filter((row) => row.owner_user_id === s.owner_id(data))
const require_owned = (data, rows, key, id) => {
  const row = rows.find((entry) => entry[key] === id && entry.owner_user_id === s.owner_id(data))
  s.ensure(row, 'This item is unavailable.')
  return row
}
const validate_report = (data, now, { target_type, target_id, reason, context_id = null }) => {
  require_auth(data, now)
  s.ensure(['user', 'event', 'group'].includes(target_type) && typeof reason === 'string' && reason.trim(), 'Choose a report reason.')
  if (target_type === 'user') require_target(data, target_id)
  else if (target_type === 'group') {
    s.ensure(event_group(data, context_id, target_id, now), 'This event group is unavailable. Join the event to continue.')
    s.ensure(ev.GROUP_REPORT_REASONS.includes(reason), 'Choose a group chat report reason.')
  } else s.ensure(data.events.some((row) => row.event_id === target_id), 'Event unavailable.')
}
const ready = (state) => state.hydration_status === 'ready' && s.authenticated(state.data, state.clock_ms)
const legacy_unconfigured_purchase = (data, id) => {
  const row = data.purchase_requests.find(entry => entry.request_id === id && entry.owner_user_id === s.owner_id(data)), pack = row && data.coin_packages.find(entry => entry.package_id === row.package_id)
  return !!(row && pack && ['pending', 'timeout'].includes(row.status) && row.product_id == null && pack.product_id == null && row.accepted_at == null && (row.phase == null || row.phase === 'awaiting_host'))
}
const profile = (data, id) => {
  const user = s.user_by_id(data, id)
  if (!user) return null
  const audio = data.media_files.find(row => row.media_id === user.bio_audio_id && row.owner_user_id === id && row.kind === 'audio')
  return { ...user, ...(audio ? { voice_intro: { audio_url: audio.media_url, duration_ms: audio.duration_ms, transcript: audio.transcript || '' } } : user.bio_voice_removed ? { voice_intro: null } : {}), interests: user.interest_ids.map((id) => data.interests.find((row) => row.item_id === id)?.label).filter(Boolean), connection_goal: s.goals_for_user(data, id)[0]?.label || '', verified: user.verification_status === 'verified' }
}
const check_media = async (store, id, kind) => {
  const row = require_owned(store.data, store.data.media_files, 'media_id', id)
  s.ensure(!kind || row.kind === kind, 'Incorrect media type.')
  const blob = await get_runtime(store).media.get(id)
  s.ensure(blob instanceof Blob && blob.size === row.byte_size && blob.type === row.mime, 'This media is unavailable. Please select it again.')
  return row
}
export const use_app_store = defineStore('app', {
  state: () => ({ data: create_seed(), requested_voice: '', autoplay_voice: '', discover_voice_index: 0, auto_match_guide_session: null, discover_guide_session: null, introduction_forms: [], discover_cursor: null, purchase_products: [], purchase_catalog_status: 'idle', purchase_catalog_error: '', hydration_status: 'idle', hydration_error: '', last_error: '', clock_ms: Date.now() }),
  getters: {
    auto_match_guide: state => auto_match_guide_context(state.data, state.clock_ms, state.hydration_status, state.auto_match_guide_session),
    discover_excluded_ids(state) {
      const data = state.data
      const owner = s.owner_id(data)
      const excluded = new Set()
      for (const relation of data.relationships) {
        if (relation.from_user_id === owner && s.connected(data, relation.to_user_id)) {
          excluded.add(relation.to_user_id)
        }
      }
      // 匹配池已分配的对象和历史匹配结果都从推荐移除，双方账号分别生效。
      for (const match of data.match_sessions) {
        if (!match.candidate_id || match.status === 'no_match') continue
        if (match.owner_user_id === owner) excluded.add(match.candidate_id)
        else if (match.candidate_id === owner) excluded.add(match.owner_user_id)
      }
      return excluded
    },
    discover_voices(state) {
      if (!ready(state)) return []
      return voice_feed(state.data, state.clock_ms).filter(row => !this.discover_excluded_ids.has(row.user_id))
    },
    current_discover_voice() {
      const rows = this.discover_voices
      if (!rows.length) return null
      return rows.find(row => row.user_id === this.requested_voice) || rows[this.discover_voice_index % rows.length]
    },
    discover_guide(state) {
      return discover_guide_context(state.data, state.clock_ms, state.hydration_status, state.discover_guide_session, this.current_discover_voice?.user_id || '', this.discover_guide_greeting?.kind === 'introduction')
    },
    discover_guide_greeting() {
      const voice = this.current_discover_voice
      if (!voice) return null
      return profile_greeting_action(this, this.introduction_context(voice.user_id), voice)
    },
    discover_guide_last_step() {
      if (!this.current_discover_voice) return 0
      if (this.discover_guide_greeting?.kind === 'introduction') return 6
      return 2
    },
    has_app_consent: state => state.hydration_status === 'ready' && has_app_consent(state.data),
    waiting_call: state => id => state.hydration_status === 'ready' ? waiting_call(state.data, id, state.clock_ms) : null,
    match_presentation: state => (id='',draft=null,query='') => match_presentation(state.data,id,state.clock_ms,state.hydration_status,draft,query),
    profile_editor: state => state.hydration_status === 'ready' ? profile_context(state.data, state.clock_ms) : null,
    profile_preference_groups: state => draft => ready(state) ? profile_preference_groups(state.data, draft, state.clock_ms) : [],
    profile_verification: state => {
      if (!ready(state)) return null
      const user = state.data.users.find(row => row.user_id === s.owner_id(state.data)), account = state.data.accounts.find(row => row.account_id === state.data.session.account_id)
      const [name, domain] = account.email.split('@')
      return { university: user.university, verified: user.verification_status === 'verified', status: user.verification_status, masked_email: `${name.slice(0, 2)}•••@${domain}`, verified_at: Number.isFinite(user.student_verified_at) ? user.student_verified_at : null, local_code_verified: account.local_verification?.status === 'verified' }
    },
    profile_catalog: state => ({ ...clone_data(state.data.picker_options), songs: clone_data(state.data.songs) }),
    auth_draft: state => clone_data(state.data.auth_flow),
    registration_catalog: () => ({ rules: clone_data(community_rules), agreements: clone_data(registration_agreements) }),
    onboarding: state => {
      if (state.hydration_status !== 'ready') return null
      const context = onboarding_context(state.data, state.clock_ms)
      return context ? { account_id: context.account.account_id, step: context.step, completed: context.completed, profile: clone_data({ ...context.user, date_of_birth: context.account.date_of_birth, questions: context.user.icebreaker_ids.map(id => state.data.icebreakers.find(row => row.question_id === id)?.text).filter(Boolean) }) } : null
    },
    onboarding_catalog: state => ({ ...clone_data(onboarding_catalog), steps: [...ONBOARDING_FLOW], goals: clone_data(ONBOARDING_GOALS), interests: ONBOARDING_INTEREST_IDS.map(id => state.data.interests.find(row => row.item_id === id)).filter(Boolean).map(clone_data) }),
    local_verification: state => state.hydration_status === 'ready' ? local_verification_context(state.data, state.clock_ms) : null,
    last_deleted_account: state => state.hydration_status === 'ready' && !s.authenticated(state.data, state.clock_ms) ? clone_data(state.data.accounts.find(row => row.account_id === state.data.auth_flow.deleted_account_id && row.status === 'deleted' && Number.isFinite(row.deleted_at)) || null) : null,
    requires_local_verification() { return this.session.is_authenticated && this.data.accounts.find(row => row.account_id === this.data.session.account_id)?.auth_provider === 'local' && !this.local_verification?.verified },
    session: (state) => ({ ...state.data.session, is_authenticated: ready(state) }),
    auth_context: state => auth_context_key(state.data),
    current_user: (state) => ready(state) ? { ...profile(state.data, s.owner_id(state.data)), email: state.data.accounts.find((row) => row.account_id === state.data.session.account_id)?.email, coin_balance: s.balance(state.data) } : { user_name: '', interests: [], coin_balance: 0 },
    current_user_profile() { return this.current_user },
    current_interests: (state) => ready(state) ? clone_data((s.user_by_id(state.data, s.owner_id(state.data))?.interest_ids || []).map(id => state.data.interests.find(row => row.item_id === id)).filter(Boolean)) : [],
    user_by_id: (state) => (id) => ready(state) ? profile(state.data, id) : null,
    goals_for_user: (state) => (id) => ready(state) ? s.goals_for_user(state.data, id) : [],
    interests_for_user: (state) => (id) => ready(state) ? clone_data((s.user_by_id(state.data, id)?.interest_ids || []).map(item_id => state.data.interests.find(row => row.item_id === item_id)).filter(Boolean)) : [],
    photos_for_user: (state) => (id) => ready(state) ? clone_data(state.data.profile_photos.filter(row => row.user_id === id && s.user_by_id(state.data, id)?.photo_ids.includes(row.photo_id)).sort((a, b) => a.position - b.position)) : [],
    questions_for_user: (state) => (id) => ready(state) ? clone_data((s.user_by_id(state.data, id)?.icebreaker_ids || []).map(question_id => state.data.icebreakers.find(row => row.question_id === question_id)).filter(Boolean).sort((a, b) => a.position - b.position)) : [],
    song_for_user: (state) => (id) => ready(state) ? clone_data(state.data.songs.find(row => row.song_id === s.user_by_id(state.data, id)?.song_id) || null) : null,
    visible_people: (state) => ready(state) ? state.data.users.filter((row) => row.user_id !== s.owner_id(state.data) && row.discoverable && s.visible(state.data, row.user_id) && state.data.settings.find((settings) => settings.owner_user_id === row.user_id)?.privacy.discover_visible !== false).map((row) => profile(state.data, row.user_id)) : [],
    discover_people(state) {
      if (!ready(state)) return []
      const pool = state.data.users
        .filter((row) => row.user_id !== s.owner_id(state.data) && row.discoverable && Number.isInteger(row.discover_order) && !this.discover_excluded_ids.has(row.user_id) && s.visible(state.data, row.user_id) && s.privacy_for(state.data, row.user_id).discover_visible !== false)
      return order_discovery(state.data, pool)
        .map((row) => {
          const user = profile(state.data, row.user_id)
          const photos = state.data.profile_photos.filter((photo) => photo.user_id === row.user_id && user.photo_ids.includes(photo.photo_id)).sort((a, b) => a.position - b.position)
          return { ...user, photos: clone_data(photos), photo: clone_data(photos[0] || null) }
        })
    },
    discover_person() {
      return this.discover_people[0] || null
    },
    discover_card_index() { return discover_cursor_index(this.discover_cursor, this.auth_context, this.discover_people.map(person => person.user_id)) },
    introduction_blocker: (state) => (id) => state.hydration_status === 'ready' ? s.introduction_blocker(state.data, id, state.clock_ms) : 'Your information is unavailable. Please try again.',
    introduction_context: state => (id, draft_id = null) => introduction_context(introduction_form_data(state), id, draft_id, state.clock_ms, state.hydration_status),
    social_eligible: state => ready(state) && s.social_eligible(state.data),
    relationship_state: state => id => ready(state) ? clone_data(s.relationship_state(state.data, id, state.clock_ms)) : null,
    profile_is_unlocked(state) {
      if (!ready(state)) return () => false
      const data = state.data
      const owner = s.owner_id(data)
      const settings = data.settings.find(row => row.owner_user_id === owner)
      const heard_people = new Set()
      // 私信语音回答的是收件人的问题，不能当作听过对方自我介绍的回执。
      const own_questions = new Set(data.icebreakers.filter(row => row.user_id === owner).map(row => row.question_id))
      for (const key of settings?.heard_voices || []) {
        let receipt
        try { receipt = JSON.parse(key) } catch { continue }
        if (!Array.isArray(receipt) || receipt.length !== 4) continue
        const [, person_id, question_id, audio_id] = receipt
        if (person_id && question_id && audio_id && !own_questions.has(question_id)) heard_people.add(person_id)
      }
      return id => s.visible(data, id) && (id === owner || heard_people.has(id) || s.connected(data, id))
    },
    my_voice_intro: state => voice_feed(state.data, state.clock_ms, { mine: true })[0] || null,
    connection_by_user: state => id => ready(state) ? connection_for(state.data, id, state.clock_ms) : null,
    connection_by_id: state => id => ready(state) ? state.data.users.map(user => connection_for(state.data, user.user_id, state.clock_ms)).find(row => row?.connection_id === id) || null : null,
    connections: state => ready(state) ? state.data.users.map(user => connection_for(state.data, user.user_id, state.clock_ms)).filter(Boolean).sort((a, b) => b.created_at - a.created_at) : [],
    connection_request: state => id => ready(state) ? connection_request(state.data, id, state.clock_ms) : null,
    received_requests: state => ready(state) ? clone_data(state.data.requests.filter(row => row.recipient_id === s.owner_id(state.data) && s.visible(state.data, row.sender_id)).sort((a, b) => b.created_at - a.created_at)) : [],
    sent_requests: state => ready(state) ? clone_data(state.data.requests.filter(row => row.sender_id === s.owner_id(state.data) && s.visible(state.data, row.recipient_id)).sort((a, b) => b.created_at - a.created_at)) : [],
    friends: state => ready(state) ? state.data.users.filter(row => row.user_id !== s.owner_id(state.data) && s.connected(state.data, row.user_id)).map(row => ({ ...profile(state.data, row.user_id), ...s.relationship_state(state.data, row.user_id, state.clock_ms) })) : [],
    home_feed: state => home_feed(state.data, state.clock_ms, state.hydration_status, state.hydration_error),
    home_connections() { return this.home_feed.cards },
    home_match_card() { return this.home_feed.match_card },
    request_by_id: (state) => (id) => ready(state) ? clone_data(state.data.requests.find((row) => row.request_id === id && [row.sender_id, row.recipient_id].includes(s.owner_id(state.data)) && s.visible(state.data, row.sender_id) && s.visible(state.data, row.recipient_id)) || null) : null,
    request_detail() { return id => {
      const request = this.connection_request(id)
      if (!request) return null
      const other_id = request.sender_id === this.session.current_user_id ? request.recipient_id : request.sender_id
      return { ...request, other: this.user_by_id(other_id) }
    } },
    match_by_id: (state) => (id) => ready(state) ? s.owned_matches(state.data, state.clock_ms).find((row) => row.match_id === id) || null : null,
    matching_context: state => id => matching_context(state.data,id,state.clock_ms,state.hydration_status),
    match_detail() { return id => { const match = this.match_by_id(id); return match ? { ...match, candidate: match.candidate_id ? this.user_by_id(match.candidate_id) : null } : null } },
    match_invitation: state => id => {
      if (!ready(state)) return null
      const owner = s.owner_id(state.data), row = state.data.match_sessions.find(match => match.match_id === id && [match.owner_user_id, match.candidate_id].includes(owner) && match.self_accepted)
      if (!row || !s.visible(state.data, row.owner_user_id) || !s.visible(state.data, row.candidate_id)) return null
      const status = row.status === 'connected' ? 'accepted' : row.status === 'passed' ? 'declined' : row.status === 'waiting' ? 'pending' : 'cancelled'
      return { request_id: null, match_id: id, sender_id: row.owner_user_id, recipient_id: row.candidate_id, kind: 'match', status, other: profile(state.data, row.owner_user_id === owner ? row.candidate_id : row.owner_user_id) }
    },
    match_history: (state) => ready(state) ? clone_data(s.owned_matches(state.data, state.clock_ms).filter(row => row.created_at >= state.clock_ms - 30 * 86400000).sort((a, b) => b.created_at - a.created_at)) : [],
    match_preferences: (state) => ready(state) ? clone_data(state.data.match_preferences.find(row => row.owner_user_id === s.owner_id(state.data)) || null) : null,
    media_by_id: (state) => (id) => ready(state) ? clone_data(state.data.media_files.find(row => row.media_id === id && row.owner_user_id === s.owner_id(state.data)) || null) : null,
    active_match: (state) => ready(state) ? s.active_match(state.data, state.clock_ms) : null,
    free_matches_remaining: (state) => ready(state) ? s.remaining_quota(state.data, state.clock_ms) : 0,
    coin_balance: (state) => ready(state) ? s.balance(state.data) : 0,
    coin_transactions: (state) => ready(state) ? clone_data(own(state.data, state.data.coin_transactions)) : [],
    coin_transaction_by_id: (state) => (id) => ready(state) ? clone_data(own(state.data, state.data.coin_transactions).find((row) => row.transaction_id === id) || null) : null,
    coin_ledger_detail: state => id => ready(state) ? coin_ledger_detail(state.data, id, state.clock_ms) : null,
    coin_packages: (state) => available_coin_packages(state.purchase_products),
    coin_package_by_id: (state) => (id) => clone_data(available_coin_packages(state.purchase_products).find(row => row.package_id === id) || state.data.coin_packages.find(row => row.package_id === id) || null),
    current_purchase_requests: (state) => ready(state) ? clone_data(own(state.data, state.data.purchase_requests)) : [],
    purchase_by_id: (state) => (id) => ready(state) ? clone_data(own(state.data, state.data.purchase_requests).find((row) => row.request_id === id) || null) : null,
    purchase_is_legacy_unconfigured: state => id => ready(state) && legacy_unconfigured_purchase(state.data, id),
    current_reports: (state) => ready(state) ? clone_data(own(state.data, state.data.reports)) : [],
    report_by_id: (state) => (id) => ready(state) ? clone_data(own(state.data, state.data.reports).find((row) => row.report_id === id) || null) : null,
    report_subject: (state) => (report) => {
      if (!ready(state) || !report) return null
      if (report.target_type === 'user') { const user = state.data.users.find((row) => row.user_id === report.target_id); return user ? { id: user.user_id, name: user.user_name, kind: 'user' } : null }
      if (report.target_type === 'group') {
        const conversation = state.data.conversations.find(row => row.conversation_id === report.target_id && row.kind === 'group' && row.event_id === report.context_id)
        const event = conversation && state.data.events.find(row => row.event_id === conversation.event_id)
        return event ? { id: conversation.conversation_id, name: `${event.title} · Group chat`, kind: 'group' } : null
      }
      const event = state.data.events.find((row) => row.event_id === report.target_id)
      return event ? { id: event.event_id, name: event.title, kind: 'event' } : null
    },
    current_drafts: (state) => ready(state) ? clone_data(own(state.data, state.data.drafts)) : [],
    current_photos: (state) => ready(state) ? clone_data(state.data.profile_photos.filter((row) => row.user_id === s.owner_id(state.data)).sort((a, b) => a.position - b.position)) : [],
    current_settings: (state) => ready(state) ? clone_data(state.data.settings.find((row) => row.owner_user_id === s.owner_id(state.data)) || {}) : {},
    is_direct_muted: (state) => (user_id) => ready(state) && (state.data.settings.find((row) => row.owner_user_id === s.owner_id(state.data))?.muted_direct_user_ids || []).includes(user_id),
    privacy_visibility() { const privacy = this.current_settings.privacy || {}; return privacy.discover_visible ? 'discover' : privacy.auto_match_visible !== false ? 'auto_match' : 'hidden' },
    settings() { const row = this.current_settings; return { ...row, notifications_enabled: row.notifications?.master || false, show_online_status: row.privacy?.show_online || false, location_enabled: false } },
    blocked_accounts: (state) => ready(state) ? own(state.data, state.data.blocked_users).map((row) => clone_data(state.data.users.find((user) => user.user_id === row.user_id))).filter(Boolean) : [],
    blocked_user_ids() { return this.blocked_accounts.map((row) => row.user_id) },
    blocked_organizers: state => ready(state) ? ev.blocked_organizer_ids(state.data).map(id => clone_data(state.data.organizers.find(row => row.organizer_id === id))).filter(Boolean) : [],
    can_chat: (state) => (id) => ready(state) && s.connected(state.data, id),
    messages_for_conversation: (state) => (id) => ready(state) ? clone_data(s.messages_for(state.data, id)) : [],
    direct_conversation: (state) => (id) => ready(state) ? direct_conversation(state.data, id, state.clock_ms) : null,
    current_conversations: (state) => ready(state) ? state.data.conversations.filter(row => row.kind === 'direct').map(row => direct_conversation(state.data, row.conversation_id, state.clock_ms)).filter(Boolean).sort((a, b) => b.updated_at - a.updated_at || a.conversation_id.localeCompare(b.conversation_id)) : [],
    conversations() { return this.current_conversations },
    unread_count() { return this.current_conversations.reduce((sum, row) => sum + row.unread_count, 0) },
    events: (state) => ready(state) ? state.data.events.map(event => ev.event_card(state.data, event, state.clock_ms)) : [],
    event_tabs: () => ev.EVENT_TABS,
    event_report_reasons: () => ev.EVENT_REPORT_REASONS,
    group_report_reasons: () => ev.GROUP_REPORT_REASONS,
    active_event_tab: (state) => ready(state) ? ev.active_event_tab(state.data) : 'Today',
    event_feed: (state) => ready(state) ? ev.event_feed(state.data, state.clock_ms) : [],
    today_campus_event(state) {
      if (!ready(state)) return null
      const events = ev.event_feed(state.data, state.clock_ms, 'Today')
      return events.sort((a, b) => a.starts_at - b.starts_at)[0] || null
    },
    event_by_id() { return id => clone_data(this.events.find(row => row.event_id === id) || null) },
    event_detail: state => id => ready(state) ? ev.event_detail(state.data, id, state.clock_ms) : null,
    event_group: state => (event_id, conversation_id) => ready(state) ? event_group(state.data, event_id, conversation_id, state.clock_ms) : null,
    event_join_blocker: (state) => id => state.hydration_status === 'ready' ? ev.event_join_blocker(state.data, id, state.clock_ms) : 'Your information is unavailable. Please try again.',
    event_participants: (state) => (id) => ready(state) ? s.visible_members(state.data, id).map((row) => profile(state.data, row.user_id)) : [],
    event_people() { return (id, query = '') => this.event_participants(id).filter(user => [user.user_name, user.university, user.major].join(' ').toLowerCase().includes(query.trim().toLowerCase())).map(user => ({ ...user, meta: [user.university, user.major].filter(Boolean).join(' · '), relationship_label: user.user_id === this.session.current_user_id ? 'You' : this.can_chat(user.user_id) ? 'Connected' : 'Not connected' })) },
    my_events() { return this.events.filter((row) => row.joined) },
    my_event_groups: state => ready(state) ? ev.my_event_groups(state.data, state.clock_ms) : { featured: null, sections: [] },
    event_count() { return this.my_events.length },
    legacy_recovery: (state) => ready(state) && state.data.legacy_archive?.owner_user_id === s.owner_id(state.data) ? clone_data(state.data.legacy_archive.snapshot) : null,
    relationships: (state) => ready(state) ? state.data.users.filter((row) => row.user_id !== s.owner_id(state.data)).map((row) => { const relation = s.relationship_state(state.data, row.user_id, state.clock_ms); return { to_user_id: row.user_id, ...relation, status: relation.connected ? 'mutual' : relation.status } }) : [],
    match: (state) => ({ ...(s.active_match(state.data, state.clock_ms) || { status: 'idle', candidate_id: null }), preferences: clone_data(state.data.match_preferences.find((row) => row.owner_user_id === s.owner_id(state.data)) || {}) }),
    posts: () => [], comments_for_post: () => () => [],
  },
  actions: {
    ...auto_match_guide_actions,
    ...discover_guide_actions,
    ...discover_cursor_actions,
    ...introduction_form_actions,
    ...event_message_actions,
    ...direct_message_actions,
    ...waiting_call_actions,
    ...profile_edit_actions,
    ...onboarding_actions,
    tick() {
      this.clock_ms = get_runtime(this).clock()
      if (this.discover_guide_session && !this.discover_guide.started) this.discover_guide_session = null
    },
    refresh_home_feed(expected_context) {
      try {
        const now = get_runtime(this).clock()
        if (this.hydration_status !== 'ready' || !s.authenticated(this.data, now) || expected_context !== this.auth_context) return failure('session_changed', 'Your session has changed. Please sign in again.')
        // Refresh the projection only: no hydrate, transaction, persistence or deck reconciliation.
        const feed = home_feed(this.data, now, this.hydration_status, this.hydration_error)
        this.clock_ms = now
        return { success: true, data: feed }
      } catch { return failure('refresh_failed', 'Couldn’t refresh your connections. Please try again.') }
    },
    set_app_consent(accepted, revision = APP_CONSENT_REVISION) {
      if (typeof accepted !== 'boolean' || revision !== APP_CONSENT_REVISION) return failure('invalid_consent', 'This agreement has changed. Please reopen it and try again.')
      if (this.hydration_status === 'ready' && (accepted ? this.has_app_consent : this.data.app_consent?.revision === null)) return { success: true, repeated: true }
      const result = transact(this, null, (data, now) => {
        data.app_consent = accepted ? { revision, accepted_at: now } : empty_app_consent()
      }, { public: true })
      if (!result.success) return failure('consent_save_failed', 'Your agreement couldn’t be updated. Please try again.')
      return result
    },
    hydrate() {
      if (this.hydration_status === 'ready') return { success: true }
      this.discover_guide_session = null
      this.hydration_status = 'loading'
      try {
        const rt = get_runtime(this), current = rt.persistence.read(STATE_KEY)
        const data = current == null ? migrate_legacy(rt.persistence.read(LEGACY_KEY), rt.clock()) : upgrade_additive_data(current)
        s.validate_data(data)
        this.data = data; this.clock_ms = rt.clock(); this.hydration_status = 'ready'; this.hydration_error = ''
        return { success: true }
      } catch {
        this.hydration_status = 'error'; this.hydration_error = 'Your information couldn’t be loaded. Nothing has changed. Please try again.'
        return failure('storage_read_failed', this.hydration_error)
      }
    },
    async login(email, password, { is_current = () => true } = {}) {
      const expected_context = auth_context_key(this.data)
      const email_key = String(email || '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email_key) || !password) return failure('invalid_form', 'Enter a valid email and password.')
      try {
        const expected = this.data.accounts.find(row => row.email === email_key && row.status === 'active')
        const valid = expected?.auth_provider === 'local' ? await verify_local_credential(expected, password) : expected?.auth_provider === 'fixture' && expected.credential_hash === await password_hash(password)
        if (!is_current()) return failure('cancelled', 'Sign in was cancelled.')
        return transact(this, null, (data, now) => {
          const account = data.accounts.find(row => row.account_id === expected?.account_id && row.status === 'active' && row.credential_hash === expected.credential_hash)
          s.ensure(valid && account, 'Email or password is incorrect.')
          s.ensure(auth_context_key(data) === expected_context, 'The account changed. Please sign in again.')
          ensure_account_defaults(data, account.user_id)
          data.session = session_for(account, now)
          data.auth_flow = { flow_id: make_id('auth_flow'), step: 'welcome', email: account.email, verification_request_id: null, pending_registration_account_id: null, password_reset: null, agreements: { age: false, student: false, terms: false, privacy: false, community: false }, profile_draft: {} }
          return account.user_id
        }, { public: true })
      } catch { return unavailable('Secure authentication') }
    },
    async inspect_login_test_state(kind) {
      if (this.hydration_status !== 'ready') return failure('storage_not_ready', 'Your information is unavailable. Please try again.')
      if (kind === 'wrong_password') {
        const account = this.data.accounts.find(row => row.status === 'active' && row.auth_provider === 'fixture')
        if (!account) return failure('test_state_unavailable', 'The requested account is unavailable. No changes were made.')
        try {
          const deliberately_wrong = await password_hash('\0cimoa-source-wrong-password')
          if (deliberately_wrong === account.credential_hash) return failure('test_state_unavailable', 'This sign-in option is unavailable. Please try again.')
          return { success: true, data: { email: account.email, message: 'Incorrect password. Try again or reset it.' } }
        } catch { return unavailable('Secure authentication') }
      }
      if (kind === 'unverified_account') {
        const context = local_verification_context(this.data, get_runtime(this).clock())
        if (!context || context.verified) return failure('test_state_unavailable', 'No account awaiting confirmation is available. No changes were made.')
        return { success: true, data: { email: context.email, message: 'This account still needs university verification.' } }
      }
      return failure('invalid_test_state', 'This sign-in option is unavailable. Please try again.')
    },
    logout(expected_account_id) {
      return transact(this, null, (data, now) => {
        if (expected_account_id !== undefined) s.ensure(s.authenticated(data, now) && data.session.account_id === expected_account_id, 'The account changed or the session expired. Reopen Settings before logging out.')
        for (const row of data.call_sessions) if (row.owner_user_id === s.owner_id(data) && row.ended_at === null) row.ended_at = Math.max(row.started_at, Math.min(now, row.expires_at))
        data.session = { current_user_id: null, account_id: null, expires_at: null }
        // Keep accounts, onboarding, public profile, media and relationships.
        // Only discard entry-form details that must not leak to the next account.
        data.auth_flow = { flow_id: make_id('auth_flow'), step: 'welcome', email: '', verification_request_id: null, pending_registration_account_id: null, agreements: { age: false, student: false, terms: false, privacy: false, community: false }, profile_draft: {} }
      }, { public: true })
    },
    async delete_account(password, reason = '', { is_current = () => true, expected_context = auth_context_key(this.data) } = {}) {
      const owner = s.owner_id(this.data), expected = this.data.accounts.find(row => row.account_id === this.data.session.account_id)
      const valid = await (expected?.auth_provider === 'local' ? verify_local_credential(expected, password) : password_hash(password).then(hash => hash === expected?.credential_hash)).catch(() => false)
      const media_ids = this.data.media_files.filter((row) => row.owner_user_id === owner).map((row) => row.media_id)
      const result = transact(this, null, (data, now) => {
        s.ensure(is_current() && auth_context_key(data) === expected_context, 'The account changed. Reopen Settings before deleting it.')
        const account = data.accounts.find((row) => row.account_id === data.session.account_id)
        s.ensure(valid && account?.credential_hash === expected?.credential_hash, 'Password is incorrect.')
        account.status = 'deleted'; account.deleted_at = now; account.deletion_reason = String(reason || '').slice(0, 120); account.credential_hash = 'deleted'
        delete account.credential_salt; delete account.credential_algorithm; delete account.credential_iterations
        const user = data.users.find((row) => row.user_id === owner)
        Object.assign(user, { user_name: 'Deleted account', avatar_url: '', bio: '', photo_ids: [], goal_ids: [], interest_ids: [], icebreaker_ids: [], song_id: null, bio_audio_id: null, discoverable: false, deleted: true })
        data.profile_photos = data.profile_photos.filter((row) => row.user_id !== owner)
        data.icebreakers = data.icebreakers.filter((row) => row.user_id !== owner)
        data.media_files = data.media_files.filter((row) => row.owner_user_id !== owner)
        data.relationships = data.relationships.filter((row) => row.from_user_id !== owner && row.to_user_id !== owner)
        data.requests = data.requests.filter((row) => row.sender_id !== owner && row.recipient_id !== owner)
        data.match_sessions = data.match_sessions.filter(row=>row.owner_user_id!==owner)
        // Keep another person's admission/retry links, but remove the deleted
        // participant and their consent from the affected historical attempt.
        for(const row of data.match_sessions.filter(row=>row.candidate_id===owner)){
          const was_active=['searching','paused','found','waiting'].includes(s.match_status(row,now))
          row.candidate_id=null;row.status='left';row.self_accepted=false;row.peer_accepted=false;row.resolved_at=now;row.resolution='account_deleted'
          const root=data.match_sessions.find(match=>match.match_id===(row.pool_id||row.match_id))
          if(root&&was_active)root.pool_closed_at=now
        }
        data.match_preferences = data.match_preferences.filter((row) => row.owner_user_id !== owner)
        data.match_quota = data.match_quota.filter((row) => row.owner_user_id !== owner)
        data.memberships = data.memberships.filter((row) => row.user_id !== owner)
        const direct_ids = data.conversations.filter((row) => row.kind === 'direct' && row.participant_ids.includes(owner)).map((row) => row.conversation_id)
        data.conversations = data.conversations.filter((row) => !direct_ids.includes(row.conversation_id))
        data.call_sessions = data.call_sessions.filter(row => !direct_ids.includes(row.conversation_id))
        data.messages = data.messages.filter((row) => row.sender_id !== owner && !direct_ids.includes(row.conversation_id))
        for (const table of ['coin_transactions', 'purchase_requests', 'blocked_users', 'reports', 'drafts', 'support_requests', 'operation_receipts', 'settings', 'event_preferences']) data[table] = data[table].filter((row) => row.owner_user_id !== owner && (table !== 'blocked_users' || row.user_id !== owner))
        data.session = { current_user_id: null, account_id: null, expires_at: null }
        data.auth_flow = { flow_id: make_id('auth_flow'), step: 'welcome', email: '', verification_request_id: null, pending_registration_account_id: null, password_reset: null, agreements: { age: false, student: false, terms: false, privacy: false, community: false }, profile_draft: {} }
        data.auth_flow.deleted_account_id = account.account_id
        return { user_id: owner, media_ids }
      }, { expected_owner: owner })
      if (!result.success) return result
      const cleanup = await Promise.allSettled(media_ids.map((id) => get_runtime(this).media.delete(id)))
      return { ...result, data: { ...result.data, cleanup_warning: cleanup.some((row) => row.status === 'rejected') ? 'Some media couldn’t be removed. To protect your privacy, clear the app’s storage.' : '' } }
    },
    async register_local_account(input, { is_current = () => true } = {}) {
      const expected_context = auth_context_key(this.data)
      const email = normalize_email(input?.email), now = get_runtime(this).clock()
      const error = signup_error(input, now)
      if (error) return failure('invalid_form', error)
      if (this.session.is_authenticated) return failure('already_authenticated', 'Log out before creating another account.')
      if (this.data.accounts.some(row => row.email === email)) return failure('email_exists', 'This email is already registered. Log in instead.')
      try {
        const credential = await create_local_credential(input.password)
        if (!is_current()) return failure('cancelled', 'Registration was cancelled.')
        return transact(this, null, (data, timestamp) => {
          s.ensure(!s.authenticated(data, timestamp), 'The account changed. Please retry.')
          s.ensure(auth_context_key(data) === expected_context, 'The registration changed. Please retry.')
          s.ensure(!data.accounts.some(row => row.email === email), 'This email is already registered. Log in instead.')
          const user_id = make_id('user'), account_id = make_id('account')
          data.accounts.push({ account_id, user_id, email, status: 'active', ...credential, date_of_birth: input.date_of_birth, agreements: clone_data(input.agreements), created_at: timestamp })
          data.users.push(registration_profile(user_id, age_from_date(input.date_of_birth, timestamp)))
          ensure_account_defaults(data, user_id)
          data.auth_flow = { flow_id: make_id('auth_flow'), step: 'registered', email, verification_request_id: null, pending_registration_account_id: account_id, password_reset: null, profile_draft: {}, agreements: { ...clone_data(input.agreements), age: true, student: false } }
          return { account_id, user_id, next_step: 'local_verification' }
        }, { public: true })
      } catch { return unavailable('Secure authentication') }
    },
    create_account({ email } = {}) { return this.data.accounts.some(row => row.email === normalize_email(email)) ? failure('email_exists', 'This email is already registered.') : failure('registration_form_required', 'Complete the registration form first.') },
    begin_password_reset(email) {
      const normalized = normalize_email(email)
      if (!valid_email(normalized)) return failure('invalid_form', 'Enter a valid email address.')
      return transact(this, null, (data, now) => {
        s.ensure(!s.authenticated(data, now), 'Log out before resetting a password.')
        const account = data.accounts.find((row) => row.email === normalized && row.status === 'active' && ['fixture', 'local'].includes(row.auth_provider))
        s.ensure(account, 'No active account was found for this email.')
        const reset_id = make_id('password_reset')
        data.auth_flow.password_reset = { reset_id, account_id: account.account_id, email: account.email, created_at: now, verified_at: null }
        return { reset_id, email: account.email }
      }, { public: true })
    },
    verify_password_reset_code(code, expected_reset_id) {
      if (!valid_local_code(code)) return failure('invalid_code', 'That code is incorrect. Enter the six-digit reset code.')
      return transact(this, null, (data, now) => {
        const reset = data.auth_flow.password_reset
        s.ensure(reset?.reset_id === expected_reset_id && data.accounts.some((row) => row.account_id === reset.account_id && row.status === 'active'), 'This password reset is no longer available. Start again.')
        reset.verified_at = reset.verified_at || now
        return { reset_id: reset.reset_id, email: reset.email }
      }, { public: true })
    },
    async finish_password_reset(password, confirmation, expected_reset_id, { is_current = () => true } = {}) {
      const error = password_error(password, confirmation)
      if (error) return failure('invalid_form', error)
      try {
        const credential = await create_local_credential(password)
        if (!is_current()) return failure('cancelled', 'Password reset was cancelled.')
        return transact(this, null, (data, now) => {
          const reset = data.auth_flow.password_reset
          s.ensure(reset?.reset_id === expected_reset_id && reset.verified_at && data.accounts.some((row) => row.account_id === reset.account_id && row.status === 'active'), 'Verify the reset code first.')
          const account = data.accounts.find((row) => row.account_id === reset.account_id)
          const migrating_fixture = account.auth_provider === 'fixture'
          Object.assign(account, credential)
          account.local_verification ||= { method: 'fixed_code', status: 'verified', verified_at: reset.verified_at }
          if (migrating_fixture) {
            account.onboarding ||= { step: 'complete', completed_steps: [...ONBOARDING_FLOW], completed_at: now }
          }
          data.auth_flow = { flow_id: make_id('auth_flow'), step: 'welcome', email: account.email, verification_request_id: null, pending_registration_account_id: null, password_reset: null, agreements: { age: false, student: false, terms: false, privacy: false, community: false }, profile_draft: {} }
          return { email: account.email, changed_at: now }
        }, { public: true })
      } catch { return unavailable('Secure password reset') }
    },
    reset_password() { return failure('reset_flow_required', 'Start the password reset flow with this account email.') },
    change_registration_email(email, expected_account_id) {
      return transact(this, null, (data, now) => {
        const context = local_verification_context(data, now), normalized = normalize_email(email)
        s.ensure(context?.account_id === expected_account_id && !context.verified, 'This registration can no longer change its email here.')
        s.ensure(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized), 'Enter a valid email address.')
        s.ensure(!data.accounts.some(row => row.email === normalized && row.account_id !== context.account_id), 'This email is already registered. Please log in instead.')
        data.accounts.find(row => row.account_id === context.account_id).email = normalized
        if (data.auth_flow.pending_registration_account_id === context.account_id) data.auth_flow.email = normalized
      }, { public: true })
    },
    apply_verification(code, expected_account_id) {
      if (!valid_local_code(code)) return failure('invalid_code', 'That code is incorrect. Enter the six-digit account verification code.')
      if (this.hydration_status !== 'ready') return failure('storage_not_ready', 'Your information is unavailable. Please try again.')
      const context = local_verification_context(this.data, get_runtime(this).clock())
      if (!context || context.account_id !== expected_account_id) return failure('account_changed', 'Log in to the same account and try again.')
      if (context.verified) return { success: true, repeated: true, data: context }
      return transact(this, null, (data, now) => {
        const current = local_verification_context(data, now)
        s.ensure(current?.account_id === expected_account_id, 'The account changed. Please retry.')
        data.accounts.find(row => row.account_id === current.account_id).local_verification = { method: 'fixed_code', status: 'verified', verified_at: now }
        if (data.auth_flow.pending_registration_account_id === current.account_id) data.auth_flow.step = 'local_verified'
        return local_verification_context(data, now)
      }, { public: true })
    },
    submit_support() { return unavailable('Support delivery') },
    async save_my_voice_intro({ audio_id, question_id }, { is_current = () => true } = {}) {
      const previous = this.current_user?.bio_audio_id
      const expected_context = auth_context_key(this.data)
      if (audio_id !== null) {
        try { await check_media(this, audio_id, 'audio') }
        catch (error) { return failure('media_failed', error.message) }
      }
      const result = transact(this, null, (data, now) => {
        const user = data.users.find(row => row.user_id === s.owner_id(data))
        if (audio_id !== null) {
          const media = data.media_files.find(row => row.media_id === audio_id && row.owner_user_id === user.user_id && row.kind === 'audio')
          s.ensure(media && media.duration_ms > 0 && media.duration_ms <= 30000, 'Choose your own playable recording of up to 30 seconds.')
          s.ensure(user.icebreaker_ids.includes(question_id) && data.icebreakers.some(row => row.question_id === question_id && row.user_id === user.user_id), 'Choose one of your three current questions.')
          media.question_id = question_id
          media.published_at = now
        }
        user.bio_audio_id = audio_id
        user.bio_voice_removed = audio_id === null
      }, { is_current, expected_context })
      if (result.success && previous && previous !== audio_id) {
        const cleanup = await this.discard_media(previous)
        if (!cleanup.success && cleanup.reason !== 'media_in_use') this.last_error = cleanup.message
      }
      return result
    },
    remember_voice_listen(key, expected_context, played = null) {
      return transact(this, null, data => {
        const identity = JSON.parse(key)
        s.ensure(identity.length === 4 && identity[0] === expected_context, 'Your account changed. Please try again.')
        const settings = data.settings.find(row => row.owner_user_id === s.owner_id(data))
        settings.heard_voices ||= []
        if (played) {
          s.ensure(Number.isFinite(played.seconds) && Number.isFinite(played.duration) && played.seconds >= 0 && played.duration > 0, 'This introduction could not be played.')
          settings.voice_listening ||= {}
          settings.voice_listening[key] = Math.max(settings.voice_listening[key] || 0, Math.min(played.duration, played.seconds))
        }
        if ((!played || can_reply(identity[1], identity[2], identity[3], this, played)) && !settings.heard_voices.includes(key)) settings.heard_voices.push(key)
      }, { expected_context })
    },
    update_profile(patch) {
      if (patch && 'bio_audio_id' in patch) {
        if (Object.keys(patch).some(key => !['bio_audio_id', 'question_id'].includes(key))) return failure('invalid_patch', 'Save your voice introduction separately.')
        return this.save_my_voice_intro({ audio_id: patch.bio_audio_id, question_id: patch.question_id })
      }
      return transact(this, null, (data) => {
        const allowed = ['bio_audio_id', 'user_name', 'age', 'height_cm', 'major', 'university', 'mbti', 'country', 'year', 'degree', 'graduation_year', 'gender', 'pronouns', 'languages', 'clubs', 'religion', 'drinking', 'smoking', 'location', 'bio', 'bio_font', 'goal_ids', 'interest_ids', 'song_id']
        s.ensure(patch && Object.keys(patch).every((key) => allowed.includes(key)), 'This profile field cannot be changed here.')
        const user = data.users.find((row) => row.user_id === s.owner_id(data)); Object.assign(user, clone_data(patch))
        if (patch.user_name) user.user_name = patch.user_name.trim()
        s.ensure(typeof user.bio === 'string' && user.bio.length <= 300, 'Your introduction must be 300 characters or fewer.')
      })
    },
    save_icebreakers(texts) {
      return transact(this, null, (data) => {
        s.ensure(Array.isArray(texts) && texts.length === 3 && texts.every((text) => typeof text === 'string' && text.trim()), 'Choose three icebreaker questions.')
        const user = data.users.find((row) => row.user_id === s.owner_id(data))
        user.icebreaker_ids = texts.map((text, position) => { const question_id = make_id('question'); data.icebreakers.push({ question_id, user_id: user.user_id, text: text.trim(), position }); return question_id })
      })
    },
    save_draft(kind, target_id, payload) {
      return transact(this, null, (data, now) => {
        s.ensure(typeof kind === 'string' && kind && payload && typeof payload === 'object' && !/"(?:password|pw|code|credential_hash)"|data:[^;]+;base64/.test(JSON.stringify(payload)), 'This content couldn’t be updated. Check your information and try again.')
        let row = own(data, data.drafts).find((entry) => entry.kind === kind && entry.target_id === target_id)
        if (!row) { row = { draft_id: make_id('draft'), owner_user_id: s.owner_id(data), kind, target_id }; data.drafts.push(row) }
        Object.assign(row, { payload: clone_data(payload), updated_at: now }); return row.draft_id
      })
    },
    prepare_introduction(user_id, question_id, mode = 'text') {
      return transact(this, null, (data, now) => {
        const blocker = s.introduction_blocker(data, user_id, now); s.ensure(!blocker, blocker)
        s.ensure(['text', 'voice'].includes(mode) && data.users.find(row => row.user_id === user_id)?.icebreaker_ids.includes(question_id), 'Choose one of this person’s current questions.')
        let draft = own(data, data.drafts).find(row => row.kind === 'introduction' && row.target_id === user_id)
        if (!draft) { draft = { draft_id: make_id('draft'), owner_user_id: s.owner_id(data), kind: 'introduction', target_id: user_id, payload: {} }; data.drafts.push(draft) }
        if (draft.payload.completed_request_id) draft.payload = {}
        draft.payload = { text: '', ...draft.payload, user_id, question_id, mode, operation_id: draft.payload.operation_id || make_id('intro') }
        draft.updated_at = now
        return draft.draft_id
      })
    },
    update_introduction_draft(id, patch) {
      return transact(this, null, (data, now) => {
        const draft = require_owned(data, data.drafts, 'draft_id', id)
        s.ensure(draft.kind === 'introduction' && !draft.payload.completed_request_id, 'This introduction is unavailable.')
        const blocker = s.introduction_blocker(data, draft.target_id, now); s.ensure(!blocker, blocker)
        s.ensure(data.users.find(row => row.user_id === draft.target_id)?.icebreaker_ids.includes(draft.payload.question_id), 'Choose one of this person’s current questions.')
        s.ensure(patch && Object.keys(patch).every(key => ['text','mode'].includes(key)), 'Unsupported introduction field.')
        if (patch.text !== undefined) s.ensure(typeof patch.text === 'string' && patch.text.length <= 300, 'Write an introduction up to 300 characters.')
        if (patch.mode !== undefined) s.ensure(['text','voice'].includes(patch.mode), 'Choose text or voice.')
        Object.assign(draft.payload, clone_data(patch)); draft.updated_at = now
        return draft.draft_id
      })
    },
    discard_draft(id) { return transact(this, null, (data) => { require_owned(data, data.drafts, 'draft_id', id); data.drafts = data.drafts.filter((row) => row.draft_id !== id) }) },
    save_auth_draft(patch) { return transact(this, null, (data) => { s.ensure(Object.keys(patch).every((key) => ['step', 'email', 'agreements', 'profile_draft'].includes(key)) && !/"(?:password|pw|code|credential_hash)"|data:[^;]+;base64/.test(JSON.stringify(patch)), 'Unsupported signup field.'); Object.assign(data.auth_flow, clone_data(patch)) }, { public: true }) },
    save_registration_age(date_of_birth) {
      return transact(this, null, (data, now) => {
        s.ensure(!s.authenticated(data, now) && !data.auth_flow.pending_registration_account_id, 'Please finish your existing account setup or log out first.')
        const age = age_from_date(date_of_birth, now)
        s.ensure(age != null && age >= 18, 'Enter a valid date of birth. You must be 18 or older.')
        data.auth_flow.profile_draft = { date_of_birth }
        data.auth_flow.agreements.age = true
        data.auth_flow.step = 'community'
      }, { public: true })
    },
    save_registration_agreements(agreements) {
      return transact(this, null, (data, now) => {
        s.ensure(!s.authenticated(data, now) && !data.auth_flow.pending_registration_account_id, 'Please finish your existing account setup or log out first.')
        s.ensure(age_from_date(data.auth_flow.profile_draft.date_of_birth, now) >= 18, 'Complete the age check first.')
        s.ensure(['terms', 'privacy', 'community'].every(key => agreements?.[key] === true), 'Please confirm all three community agreements.')
        data.auth_flow.agreements = { age: true, student: false, terms: true, privacy: true, community: true }
        data.auth_flow.step = 'signup'
      }, { public: true })
    },
    async save_media(blob, kind, duration_ms = 0, { is_current = () => true, introduction_draft_id = null } = {}) {
      const expected_context = auth_context_key(this.data)
      const owner = s.owner_id(this.data), media_id = make_id('media'), rt = get_runtime(this)
      const scope_current = () => is_current() && auth_context_key(this.data) === expected_context
      let wrote_blob = false, published = false
      try {
        if (!scope_current()) return failure('cancelled', 'Adding media was cancelled.')
        s.ensure(this.session.is_authenticated, 'Please log in again.')
        s.ensure(['image', 'audio'].includes(kind) && blob instanceof Blob && blob.size > 0 && blob.size <= 20 * 1024 * 1024 && blob.type.startsWith(`${kind}/`), 'Choose a supported file smaller than 20 MB.')
        const decoded = await rt.inspect_media(blob, kind)
        if (!scope_current()) return failure('cancelled', 'Adding media was cancelled.')
        duration_ms = decoded.duration_ms
        s.ensure(kind !== 'audio' || Number.isFinite(duration_ms) && duration_ms > 0, 'Record a playable voice note first.')
        await rt.media.put(media_id, blob)
        wrote_blob = true
        if (!scope_current()) return failure('cancelled', 'Adding media was cancelled.')
        const result = transact(this, null, (data, now) => {
          const row = { media_id, owner_user_id: owner, kind, media_url: `indexeddb://${media_id}`, mime: blob.type, duration_ms, byte_size: blob.size }
          if (introduction_draft_id) {
            const draft = require_owned(data, data.drafts, 'draft_id', introduction_draft_id)
            s.ensure(kind === 'audio' && draft.kind === 'introduction' && !draft.payload.completed_request_id, 'This introduction is unavailable.')
            const blocker = s.introduction_blocker(data, draft.target_id, now); s.ensure(!blocker, blocker)
            s.ensure(data.users.find(row => row.user_id === draft.target_id)?.icebreaker_ids.includes(draft.payload.question_id), 'Choose one of this person’s current questions.')
            draft.payload.audio_id = media_id; draft.payload.mode = 'voice'; draft.updated_at = now
          }
          data.media_files.push(row); return row
        }, { expected_owner: owner, expected_context })
        published = result.success
        return result
      } catch (error) { return failure('media_failed', auth_message(error.message, 'Your media couldn’t be added. Please try again.')) }
      finally { if (wrote_blob && !published) { try { await rt.media.delete(media_id) } catch { this.last_error = 'Media was not published; temporary media cleanup failed. Retry storage when available.' } } }
    },
    async discard_media(id, { is_current = () => true } = {}) {
      const expected_context = auth_context_key(this.data)
      const owner = s.owner_id(this.data), rt = get_runtime(this)
      const scope_current = () => is_current() && auth_context_key(this.data) === expected_context
      const row = this.data.media_files.find(item => item.media_id === id && item.owner_user_id === owner)
      if (!row) return failure('media_unavailable', 'This recording is no longer available.')
      const referenced = this.data.requests.some(item => item.audio_id === id) || this.data.messages.some(item => item.media_id === id) || this.data.users.some(item => item.bio_audio_id === id || item.avatar_url === row.media_url) || this.data.profile_photos.some(item => item.media_url === row.media_url)
      if (referenced) return failure('media_in_use', 'This media is already in use and cannot be discarded.')
      let blob
      const restore_blob = async () => {
        if (blob instanceof Blob && this.data.accounts.some(account => account.user_id === owner && account.status === 'active') && this.data.media_files.some(media => media.media_id === id && media.owner_user_id === owner)) await rt.media.put(id, blob)
      }
      try {
        if (!scope_current()) return failure('cancelled', 'Media removal was cancelled.')
        blob = await rt.media.get(id)
        if (!scope_current()) return failure('cancelled', 'Media removal was cancelled.')
        await rt.media.delete(id)
        if (!scope_current()) { await restore_blob(); return failure('cancelled', 'Media removal was cancelled.') }
        const result = transact(this, null, data => {
          s.ensure(!data.users.some(user => user.bio_audio_id === id) && !data.messages.some(message => message.media_id === id) && !data.requests.some(request => request.audio_id === id), 'This recording is now in use.')
          data.media_files = data.media_files.filter(item => item.media_id !== id)
          for (const draft of own(data, data.drafts)) if (draft.kind === 'introduction' && draft.payload.audio_id === id) delete draft.payload.audio_id
          data.drafts = data.drafts.filter(draft => !(draft.owner_user_id === owner && draft.kind === 'coin_spend' && draft.payload.audio_id === id))
        }, { expected_owner: owner, expected_context })
        if (!result.success) await restore_blob()
        return result
      } catch (error) { return failure('media_failed', auth_message(error.message, 'The recording couldn’t be discarded. Please try again.')) }
    },
    async save_profile_photos(media_ids, { avatar = false, is_current = () => true } = {}) {
      const expected_context = auth_context_key(this.data)
      const owner = s.owner_id(this.data)
      try {
        s.ensure(Array.isArray(media_ids) && media_ids.length >= 1 && media_ids.length <= 3 && (!avatar || media_ids.length === 1) && new Set(media_ids).size === media_ids.length, 'Choose up to three photos.')
        const media = await Promise.all(media_ids.map((id) => check_media(this, id, 'image')))
        return transact(this, null, (data) => {
          const user = data.users.find((row) => row.user_id === owner)
          if (avatar) {
            s.ensure(!data.profile_photos.some(row => row.user_id === owner && row.media_url === media[0].media_url), 'Choose a separate photo for your avatar.')
            user.avatar_url = media[0].media_url
            return
          }
          s.ensure(media.every(row => row.media_url !== user.avatar_url), 'Choose separate photos for your campus album.')
          data.profile_photos = data.profile_photos.filter((row) => row.user_id !== owner)
          user.photo_ids = media.map((row, position) => { const photo_id = make_id('photo'); data.profile_photos.push({ photo_id, user_id: owner, media_url: row.media_url, position }); return photo_id })
        }, { expected_owner: owner, expected_context, is_current })
      } catch (error) { return failure('media_failed', auth_message(error.message, 'Your photos couldn’t be updated. Please try again.')) }
    },
    async send_introduction({ user_id, question_id, kind = 'text', text = '', audio_id = null, operation_id, draft_id = null }, { is_current = () => true } = {}) {
      const expected_context = auth_context_key(this.data)
      const owner = s.owner_id(this.data)
      const scope_current = () => is_current() && auth_context_key(this.data) === expected_context
      if (!scope_current()) return failure('cancelled', 'Introduction was cancelled.')
      try { if (kind === 'voice') await check_media(this, audio_id, 'audio') } catch (error) { return failure('media_unavailable', auth_message(error.message, 'This recording is unavailable. Please record it again.')) }
      if (!scope_current()) return failure('cancelled', 'Introduction was cancelled.')
      return transact(this, operation(operation_id, 'introduction', [user_id, question_id, kind, text, audio_id, draft_id]), (data, now) => {
        const blocker = s.introduction_blocker(data, user_id, now)
        s.ensure(!blocker, blocker)
        s.ensure(data.users.find(row => row.user_id === user_id)?.icebreaker_ids.includes(question_id), 'Choose one of this person’s current questions.')
        s.ensure(kind === 'text' ? typeof text === 'string' && text.trim() && text.length <= 300 : kind === 'voice', 'Write an introduction up to 300 characters or record a voice note.')
        if (kind === 'voice') s.ensure(s.privacy_for(data, user_id).allow_voice !== false, 'This person is not accepting voice introductions.')
        const request_id = make_id('request')
        add_transaction(data, -10, `${kind}:${request_id}`, 'spend', request_id, now)
        data.requests.push({ request_id, sender_id: owner, recipient_id: user_id, question_id, question_text: data.icebreakers.find(row => row.question_id === question_id).text, kind, text: text.trim(), audio_id: kind === 'voice' ? audio_id : null, status: 'pending', created_at: now, resolved_at: null })
        if (draft_id) {
          const draft = require_owned(data, data.drafts, 'draft_id', draft_id)
          s.ensure(draft.kind === 'introduction' && draft.target_id === user_id && draft.payload.question_id === question_id, 'This introduction is unavailable.')
          draft.payload.completed_request_id = request_id
        }
        return request_id
      }, { expected_owner: owner, expected_context })
    },
    prepare_voice_introduction_spend(draft_id) { return this.prepare_introduction_spend(draft_id, 'voice') },
    prepare_introduction_spend(draft_id, kind) {
      return transact(this, null, (data, now) => {
        const intro = require_owned(data, data.drafts, 'draft_id', draft_id), payload = intro.payload
        s.ensure(intro.kind === 'introduction' && !payload.completed_request_id, 'This introduction is unavailable.')
        s.ensure(['text', 'voice'].includes(kind) && payload.mode === kind, 'The introduction changed. Review it again before sending.')
        const blocker = s.introduction_blocker(data, intro.target_id, now); s.ensure(!blocker, blocker)
        s.ensure(data.users.find(row => row.user_id === intro.target_id)?.icebreaker_ids.includes(payload.question_id), 'Choose one of this person’s current questions.')
        s.ensure(s.balance(data) >= 10, `You need 10 coins for a ${kind} introduction. No coins were deducted.`)
        if (kind === 'voice') {
          s.ensure(s.privacy_for(data, intro.target_id).allow_voice !== false, 'This person is not accepting voice introductions.')
          s.ensure(data.media_files.some(row => row.media_id === payload.audio_id && row.owner_user_id === s.owner_id(data) && row.kind === 'audio'), 'Record a playable voice introduction first.')
        } else s.ensure(typeof payload.text === 'string' && payload.text.trim() && payload.text.length <= 300, 'Write an introduction up to 300 characters.')
        let context = own(data, data.drafts).find(row => row.kind === 'coin_spend' && row.target_id === draft_id)
        if (!context) { context = { draft_id: make_id('draft'), owner_user_id: s.owner_id(data), kind: 'coin_spend', target_id: draft_id }; data.drafts.push(context) }
        context.payload = { kind: `${kind}_introduction`, introduction_draft_id: draft_id, user_id: intro.target_id, question_id: payload.question_id, ...(kind === 'voice' ? { audio_id: payload.audio_id, draft_audio_id: payload.audio_id } : { text: payload.text.trim() }), operation_id: `${kind}:${payload.operation_id}` }; context.updated_at = now
        return context.draft_id
      })
    },
    async complete_coin_spend(context_id, { is_current = () => true } = {}) {
      const expected_context = auth_context_key(this.data)
      const owner = s.owner_id(this.data)
      const scope_current = () => is_current() && auth_context_key(this.data) === expected_context
      const context = this.data.drafts.find((row) => row.draft_id === context_id && row.owner_user_id === owner && row.kind === 'coin_spend')
      if (!context) return failure('operation_unavailable', 'This coin operation is unavailable. No coins were deducted.')
      const payload = clone_data(context.payload || {})
      if (!['text_introduction', 'voice_introduction', 'priority_match'].includes(payload.kind)) return failure('operation_invalid', 'This coin operation is invalid. No coins were deducted.')
      if (!scope_current()) return failure('cancelled', 'The operation was cancelled. No coins were deducted.')
      try { if (payload.kind === 'voice_introduction') await check_media(this, payload.audio_id, 'audio') } catch (error) { return failure('media_unavailable', auth_message(error.message, 'This recording is unavailable. Please record it again.')) }
      if (!scope_current()) return failure('cancelled', 'The operation was cancelled. No coins were deducted.')
      return transact(this, operation(payload.operation_id, 'coin-spend', [context_id, payload]), (data, now) => {
        const current = require_owned(data, data.drafts, 'draft_id', context_id)
        s.ensure(current.kind === 'coin_spend', 'This coin operation is unavailable.')
        if (['text_introduction', 'voice_introduction'].includes(payload.kind)) {
          const kind = payload.kind === 'voice_introduction' ? 'voice' : 'text'
          const intro = require_owned(data, data.drafts, 'draft_id', payload.introduction_draft_id)
          s.ensure(intro.kind === 'introduction' && intro.target_id === payload.user_id && intro.payload.question_id === payload.question_id && !intro.payload.completed_request_id, 'This introduction is unavailable. No coins were deducted.')
          s.ensure(intro.payload.mode === kind, 'The introduction changed. Review it again before sending.')
          if (payload.draft_audio_id) s.ensure(intro.payload.audio_id === payload.audio_id && payload.draft_audio_id === payload.audio_id, 'The recording changed. Review it again before sending.')
          const blocker = s.introduction_blocker(data, payload.user_id, now)
          s.ensure(!blocker, blocker)
          s.ensure(data.users.find(row => row.user_id === payload.user_id)?.icebreaker_ids.includes(payload.question_id), 'Choose one of this person’s current questions.')
          if (kind === 'voice') {
            s.ensure(s.privacy_for(data, payload.user_id).allow_voice !== false, 'This person is not accepting voice introductions.')
            s.ensure(data.media_files.some((row) => row.media_id === payload.audio_id && row.owner_user_id === owner && row.kind === 'audio'), 'This recording is unavailable. Please record it again.')
          } else s.ensure(typeof payload.text === 'string' && payload.text.trim() && payload.text.length <= 300 && intro.payload.text?.trim() === payload.text, 'The answer changed. Review it again before sending.')
          const request_id = make_id('request')
          add_transaction(data, -10, `${kind}:${request_id}`, 'spend', request_id, now)
          data.requests.push({ request_id, sender_id: owner, recipient_id: payload.user_id, question_id: payload.question_id, question_text: data.icebreakers.find(row => row.question_id === payload.question_id).text, kind, text: kind === 'text' ? payload.text : '', audio_id: kind === 'voice' ? payload.audio_id : null, status: 'pending', created_at: now, resolved_at: null })
          intro.payload.completed_request_id = request_id
          return { kind: payload.kind, destination_id: request_id }
        }
        const match = require_owned(data, data.match_sessions, 'match_id', payload.match_id)
        require_student(data)
        s.ensure(s.privacy_for(data, owner).auto_match_visible !== false, 'Enable Meet someone new visibility in Privacy before joining the pool.')
        s.ensure(['searching', 'paused'].includes(s.match_status(match, now)) && !(match.priority_until > now), 'Priority Match is not available for this session.')
        add_transaction(data, -20, `priority:${payload.operation_id}`, 'spend', match.match_id, now)
        apply_priority(match, now)
        const admission=data.match_sessions.find(row=>row.match_id===(match.pool_id||match.match_id)&&row.owner_user_id===match.owner_user_id)
        s.ensure(admission,'This pool admission is unavailable.');admission.priority_until=match.priority_until
        return { kind: payload.kind, destination_id: match.match_id }
      }, { expected_owner: owner, expected_context })
    },
    resolve_request(id, decision, operation_id = null) {
      const before = this.request_detail(id)
      if (!before || decision === 'accepted' && before.status === 'accepted' && !before.conversation_id) return failure('request_unavailable', 'This request is no longer available.')
      return transact(this, operation_id ? operation(operation_id, 'resolve-request', [id, decision]) : null, (data, now) => {
        const row = data.requests.find((entry) => entry.request_id === id)
        s.ensure(row && row.status === 'pending' && ['accepted', 'declined', 'cancelled'].includes(decision), 'This request is no longer pending.')
        s.ensure((decision === 'cancelled' ? row.sender_id : row.recipient_id) === s.owner_id(data), 'You cannot change this request.')
        require_target(data, row.sender_id === s.owner_id(data) ? row.recipient_id : row.sender_id)
        s.ensure(decision !== 'accepted' || s.social_eligible(data) && s.social_eligible(data, row.sender_id), 'Complete account verification and profile setup first.')
        s.ensure(decision !== 'accepted' || !s.connected(data, row.sender_id), 'You are already connected.')
        row.status = decision; row.resolved_at = now
        if (decision !== 'accepted') return id
        const conversation_id = connect_users(data, row.sender_id, now, { request_id: id })
        // The introduction is the first message, using the original sender and media.
        if (row.kind === 'text' || data.media_files.some(media => media.media_id === row.audio_id)) data.messages.push({ message_id: `introduction_${row.request_id}`, conversation_id, sender_id: row.sender_id, kind: row.kind === 'voice' ? 'audio' : 'text', body: row.text, media_id: row.audio_id, sent_at: row.created_at, read_by: [row.sender_id] })
        for (const request of data.requests) if (request.request_id !== id && request.status === 'pending' && [request.sender_id, request.recipient_id].includes(row.sender_id) && [request.sender_id, request.recipient_id].includes(row.recipient_id)) { request.status = 'cancelled'; request.resolved_at = now }
        return conversation_id
      })
    },
    accept_request(id, operation_id) { return this.resolve_request(id, 'accepted', operation_id) },
    decline_request(id, operation_id) { return this.resolve_request(id, 'declined', operation_id) },
    cancel_request(id, operation_id) { return this.resolve_request(id, 'cancelled', operation_id) },
    ...auto_match_actions,
    start_student_reverification() { return unavailable('University verification service') },
    join_event(id) {
      return transact(this, null, (data, now) => {
        const blocker = ev.event_join_blocker(data, id, now)
        s.ensure(!blocker, blocker)
        let row = data.memberships.find((entry) => entry.event_id === id && entry.user_id === s.owner_id(data))
        if (!row) { row = { membership_id: make_id('member'), event_id: id, user_id: s.owner_id(data) }; data.memberships.push(row) }
        Object.assign(row, { status: 'joined', joined_at: now, admission_id: make_id('admission') })
        let group = data.conversations.find((entry) => entry.kind === 'group' && entry.event_id === id)
        if (!group) { group = { conversation_id: make_id('group'), kind: 'group', participant_ids: [], event_id: id }; data.conversations.push(group) }
        return group.conversation_id
      })
    },
    leave_event(id) { return transact(this, null, (data) => { const row = data.memberships.find((entry) => entry.event_id === id && entry.user_id === s.owner_id(data) && entry.status === 'joined'); s.ensure(row, 'You have not joined this event.'); row.status = 'left' }) },
    cancel_event(id) { return this.leave_event(id) },
    select_event_tab(label) {
      return transact(this, null, data => {
        s.ensure(ev.EVENT_TABS.some(tab => tab.label === label), 'Invalid event filter.')
        let row = data.event_preferences.find(entry => entry.owner_user_id === s.owner_id(data))
        if (!row) { row = { owner_user_id: s.owner_id(data), reminder_by_event: {}, blocked_organizer_ids: [] }; data.event_preferences.push(row) }
        row.active_tab = label
      })
    },
    update_event_preferences(patch) { return transact(this, null, (data) => { s.ensure(Object.keys(patch).every((key) => key === 'reminder_by_event'), 'Invalid event preference.'); Object.assign(data.event_preferences.find((row) => row.owner_user_id === s.owner_id(data)), clone_data(patch)) }) },
    async send_message(conversation_id, body, operation_id = make_id(), media_id = null) {
      const owner = s.owner_id(this.data)
      let media
      try { if (media_id) media = await check_media(this, media_id) } catch (error) { return failure('media_unavailable', auth_message(error.message, 'This attachment is unavailable. Please select it again.')) }
      return transact(this, operation(operation_id, 'message', [conversation_id, body, media_id]), (data, now) => {
        s.ensure(s.can_open_conversation(data, data.conversations.find((row) => row.conversation_id === conversation_id)), 'This conversation is unavailable.')
        s.ensure(media || typeof body === 'string' && body.trim(), 'Write a message first.')
        const message_id = make_id('message'); data.messages.push({ message_id, conversation_id, sender_id: owner, kind: media?.kind || 'text', body: String(body || '').trim(), media_id, sent_at: now, read_by: [owner] }); return message_id
      }, { expected_owner: owner })
    },
    mark_read(id) { return transact(this, null, (data) => { s.ensure(s.can_open_conversation(data, data.conversations.find((row) => row.conversation_id === id)), 'Conversation unavailable.'); for (const row of s.messages_for(data, id)) if (!row.read_by.includes(s.owner_id(data))) row.read_by.push(s.owner_id(data)) }) },
    set_direct_muted(id, muted) {
      return transact(this, null, (data) => {
        require_target(data, id)
        const row = data.settings.find((entry) => entry.owner_user_id === s.owner_id(data))
        s.ensure(row, 'Notification settings are unavailable.')
        const current = row.muted_direct_user_ids || []
        row.muted_direct_user_ids = muted ? [...new Set([...current, id])] : current.filter((user_id) => user_id !== id)
      })
    },
    block_user(id) { return transact(this, null, (data, now) => { require_target(data, id); data.blocked_users.push({ block_id: make_id('block'), owner_user_id: s.owner_id(data), user_id: id, created_at: now }); disconnect_for_block(data, id, now) }) },
    unblock_user(id) { return transact(this, null, (data) => { s.ensure(s.blocked(data, id), 'This account is not blocked.'); data.blocked_users = data.blocked_users.filter((row) => row.owner_user_id !== s.owner_id(data) || row.user_id !== id) }) },
    block_organizer(id) {
      return transact(this, null, data => {
        s.ensure(data.organizers.some(row => row.organizer_id === id), 'This organizer is unavailable.')
        const preferences = data.event_preferences.find(row => row.owner_user_id === s.owner_id(data))
        s.ensure(preferences, 'Event preferences are unavailable. Please retry.')
        s.ensure(!ev.organizer_blocked(data, id), 'This organizer is already blocked.')
        preferences.blocked_organizer_ids = [...ev.blocked_organizer_ids(data), id]
      })
    },
    unblock_organizer(id) {
      return transact(this, null, data => {
        s.ensure(data.organizers.some(row => row.organizer_id === id) && ev.organizer_blocked(data, id), 'This organizer is not blocked.')
        const preferences = data.event_preferences.find(row => row.owner_user_id === s.owner_id(data))
        preferences.blocked_organizer_ids = preferences.blocked_organizer_ids.filter(organizer_id => organizer_id !== id)
      })
    },
    submit_report({ target_type, target_id, reason, description = '', context_id = null, also_block = false }) {
      const input = { target_type, target_id, reason, description, context_id }
      if (also_block) return transact(this, null, (data, now) => {
        validate_report(data, now, input)
        s.ensure(target_type === 'user' && !s.blocked(data, target_id), 'Only an unblocked user can be blocked.')
        data.blocked_users.push({ block_id: make_id('block'), owner_user_id: s.owner_id(data), user_id: target_id, created_at: now })
        disconnect_for_block(data, target_id, now)
        return null
      })
      if (this.hydration_status !== 'ready') return failure('storage_not_ready', 'Your information is unavailable. Please try again.')
      try {
        validate_report(clone_data(this.data), get_runtime(this).clock(), input)
        this.last_error = ''
        return { success: true, data: null }
      } catch (error) {
        this.last_error = auth_message(error.message, 'Your report couldn’t be completed. Please try again.')
        return failure('operation_failed', this.last_error)
      }
    },
    report_user(id, reason) { return this.submit_report({ target_type: 'user', target_id: id, reason }) },
    update_settings(group, patch) { return transact(this, null, (data) => { const row = data.settings.find((entry) => entry.owner_user_id === s.owner_id(data)); s.ensure(['notifications', 'privacy'].includes(group) && Object.keys(patch).every((key) => key in row[group] && typeof patch[key] === 'boolean'), 'Invalid setting.'); Object.assign(row[group], patch) }) },
    set_privacy_visibility(value) { return transact(this, null, (data) => { const row = data.settings.find((entry) => entry.owner_user_id === s.owner_id(data)); s.ensure(['discover', 'auto_match', 'hidden'].includes(value), 'Choose a valid profile visibility.'); row.privacy.discover_visible = value === 'discover'; row.privacy.auto_match_visible = value !== 'hidden' }) },
    set_language(value) {
      if (!SUPPORTED_LOCALES.includes(value)) return failure('language_unavailable', 'This language is not available.')
      const previous_locale = get_locale()
      try { set_locale(value, { persist: true }) }
      catch { return failure('language_save_failed', 'Your language preference couldn’t be updated. Please try again.') }
      const result = transact(this, null, data => {
        const row = data.settings.find(entry => entry.owner_user_id === s.owner_id(data))
        s.ensure(row, 'Language settings are unavailable.')
        row.language = value
        return value
      })
      if (!result.success) {
        try { set_locale(previous_locale, { persist: true }) }
        catch { set_locale(previous_locale) }
        return result
      }
      return result
    },
    toggle_setting(key) { const map = { notifications_enabled: ['notifications', 'master'], show_online_status: ['privacy', 'show_online'] }; const path = map[key]; return path ? this.update_settings(path[0], { [path[1]]: !this.current_settings[path[0]][path[1]] }) : unavailable('Location permission settings') },
    async load_purchase_catalog() {
      if (this.purchase_catalog_status === 'loading') return failure('busy', 'Coin packages are being loaded.')
      this.purchase_catalog_status = 'loading'; this.purchase_catalog_error = ''
      try {
        const products = await load_purchase_products(get_runtime(this).services.purchase_products)
        this.purchase_products = products; this.purchase_catalog_status = 'ready'
        return { success: true, data: clone_data(products) }
      } catch {
        this.purchase_products = []; this.purchase_catalog_status = 'error'; this.purchase_catalog_error = 'Coin packages are unavailable right now. Please try again later.'
        return failure('products_unavailable', this.purchase_catalog_error)
      }
    },
    begin_purchase(package_id, operation_id, return_context_id = null) {
      return transact(this, operation(operation_id, 'purchase', return_context_id ? [package_id, return_context_id] : package_id), (data, now) => {
        const pack = configured_coin_package(package_id), product = pack && this.purchase_products.find(row => row.package_id === package_id && row.product_id === pack.product_id && typeof row.display_price === 'string' && !!row.display_price.trim())
        s.ensure(pack && product && !own(data, data.purchase_requests).some(row => row.status === 'pending'), 'A purchase is already pending or this package is unavailable.')
        if (return_context_id) {
          const draft = require_owned(data, data.drafts, 'draft_id', return_context_id)
          const context = draft.kind === 'introduction' ? introduction_context(data, draft.target_id, return_context_id, now) : null
          const intro = context && !context.error && !context.blocker && !draft.payload.completed_request_id && (draft.payload.mode === 'text' ? typeof draft.payload.text === 'string' && !!draft.payload.text.trim() : draft.payload.mode === 'voice' && !!context.audio)
          const match=draft.kind === 'match_return' && (draft.payload.kind==='match_entry'||draft.payload.kind==='match_priority'&&data.match_sessions.some(m=>m.match_id===draft.payload.match_id&&m.owner_user_id===s.owner_id(data)))
          s.ensure(intro||match, 'This purchase return context is unavailable.')
        }
        const snapshot = { ...pack, price: product.display_price, currency_code: product.currency_code || '' }, existing = data.coin_packages.find(row => row.package_id === package_id)
        if (existing) Object.assign(existing, snapshot); else data.coin_packages.push(snapshot)
        const request_id = make_id('purchase')
        data.purchase_requests.push({ request_id, owner_user_id: s.owner_id(data), package_id, product_id: pack.product_id, coins: pack.coins, display_price: product.display_price, currency_code: product.currency_code || '', status: 'pending', phase: 'awaiting_host', accepted_at: null, created_at: now, receipt_id: null, ...(return_context_id ? { return_context_id } : {}) })
        return request_id
      })
    },
    note_purchase_state(id, result, { is_current = () => true, expected_context = auth_context_key(this.data) } = {}) {
      const before = this.purchase_by_id(id)
      if (!before || !['pending', 'timeout'].includes(before.status)) return failure('stale_callback', 'This purchase request is no longer pending.')
      const payload = purchase_payload(before, this.coin_package_by_id(before.package_id))
      if (!['request_id', 'package_id', 'owner_user_id', 'product_id'].every(key => payload[key] === result?.[key])) return failure('purchase_mismatch', 'The purchase details do not match. Please reopen the coin store.')
      const recovery_state = result.recovery_state || '', phase = recovery_state === 'interrupted' ? 'interrupted' : recovery_state === 'abandoned' ? 'abandoned' : result.status === 'accepted' ? 'accepted' : 'pending'
      if (before.phase === phase && before.recovery_state === recovery_state && before.can_abandon_interrupted === (result.can_abandon_interrupted === true)) return { success: true, repeated: true, data: { status: before.status } }
      return transact(this, null, (data, now) => {
        s.ensure(is_current() && auth_context_key(data) === expected_context, 'The account changed. Reopen the purchase to continue.')
        const row = require_owned(data, data.purchase_requests, 'request_id', id)
        s.ensure(['pending', 'timeout'].includes(row.status), 'This purchase is already completed.')
        Object.assign(row, { status: 'pending', phase, recovery_state, can_abandon_interrupted: result.can_abandon_interrupted === true, accepted_at: row.accepted_at || now })
        if (phase === 'abandoned') row.status = 'cancelled'
        return { status: row.status }
      })
    },
    expire_purchases() { return transact(this, null, (data, now) => { for (const row of own(data, data.purchase_requests)) if (row.status === 'pending' && !row.accepted_at && (!row.phase || row.phase === 'awaiting_host') && now - row.created_at >= 8000) row.status = 'timeout' }) },
    expire_unconfigured_purchase(id, { is_current = () => true, expected_context = auth_context_key(this.data) } = {}) {
      return transact(this, null, (data, now) => {
        s.ensure(is_current() && auth_context_key(data) === expected_context, 'The account changed. Reopen the purchase to continue.')
        s.ensure(legacy_unconfigured_purchase(data, id), 'This purchase must be checked with the App Store.')
        const row = require_owned(data, data.purchase_requests, 'request_id', id)
        s.ensure(row.status === 'pending' && Number.isFinite(row.created_at) && now - row.created_at >= 8000, 'The purchase is still being checked.')
        row.status = 'timeout'
        return { status: row.status }
      })
    },
    async settle_purchase(id, result, { is_current = () => true, expected_context = auth_context_key(this.data), received_at, allow_recovery = false } = {}) {
      const owner = s.owner_id(this.data), before = this.data.purchase_requests.find(row => row.request_id === id && row.owner_user_id === owner)
      if (!before && !(allow_recovery && result?.status === 'success')) return failure('stale_callback', 'This purchase request is unavailable.')
      let verified = null
      if (result?.status === 'success') {
        try { verified = await get_runtime(this).services.verify_purchase?.(result) } catch {}
        if (!verified || verified.verified !== true || !['request_id', 'package_id', 'owner_user_id', 'product_id'].every(key => verified[key] === result[key]) || verified.request_id !== id || verified.owner_user_id !== owner || !verified.receipt_id || verified.receipt_id !== result.receipt_id || verified.transaction_id && verified.transaction_id !== verified.receipt_id) return failure('verification_pending', 'Your purchase is awaiting confirmation. Please reopen the coin store to check again.')
        if (!is_current() || this.auth_context !== expected_context) return failure('session_changed', 'The account changed. Reopen the purchase to continue.')
        const prior = this.data.purchase_requests.find(row => row.receipt_id === verified.receipt_id)
        if (prior) return prior.request_id === id && prior.owner_user_id === owner && prior.status === 'success' ? { success: true, repeated: true, data: { status: 'success', receipt_id: verified.receipt_id } } : failure('duplicate_receipt', 'This payment belongs to another purchase.')
      }
      return transact(this, null, (data, now) => {
        s.ensure(is_current() && auth_context_key(data) === expected_context, 'The account changed. Reopen the purchase to continue.')
        let row = data.purchase_requests.find(entry => entry.request_id === id && entry.owner_user_id === owner)
        const pack = configured_coin_package(verified?.package_id || row?.package_id)
        if (!row && allow_recovery && verified) {
          s.ensure(pack && verified.product_id === pack.product_id, 'The purchased product is unavailable. Please contact support.')
          const catalog = data.coin_packages.find(entry => entry.package_id === pack.package_id)
          if (!catalog) data.coin_packages.push({ ...pack })
          row = { request_id: id, owner_user_id: owner, package_id: pack.package_id, product_id: pack.product_id, coins: pack.coins, display_price: verified.display_price || '', status: 'pending', phase: 'accepted', accepted_at: now, created_at: Number.isFinite(verified.purchased_at) && verified.purchased_at <= now ? verified.purchased_at : now, receipt_id: null }
          data.purchase_requests.push(row)
        }
        s.ensure(row && ['success', 'failure', 'cancelled', 'timeout'].includes(result?.status), 'This purchase result is no longer valid. Please reopen the purchase.')
        const expected = purchase_payload(row, data.coin_packages.find(entry => entry.package_id === row.package_id))
        s.ensure(['request_id', 'package_id', 'owner_user_id', 'product_id'].every(key => expected[key] === result[key]), 'Purchase details do not match.')
        const delivered_at = received_at ?? now
        s.ensure(Number.isFinite(delivered_at) && delivered_at <= now && (verified || delivered_at >= row.created_at), 'The purchase result couldn’t be confirmed. Please try again.')
        if (verified) {
          s.ensure(pack && verified.product_id === pack.product_id, 'Purchase details do not match.')
          const prior = data.purchase_requests.find(entry => entry.receipt_id === verified.receipt_id)
          if (prior) { s.ensure(prior.request_id === id && prior.owner_user_id === owner && prior.status === 'success', 'This payment belongs to another purchase.'); return { status: 'success', repeated: true, receipt_id: verified.receipt_id } }
          s.ensure(row.status !== 'success', 'This purchase is already complete.')
          const entry = add_transaction(data, pack.coins, `purchase:${verified.receipt_id}`, 'purchase', id, now)
          Object.assign(entry, { receipt_id: verified.receipt_id, product_id: pack.product_id, display_price: verified.display_price || row.display_price || '' })
          Object.assign(row, { receipt_id: verified.receipt_id, phase: 'completed', verified_at: now, display_price: verified.display_price || row.display_price || '', coins: pack.coins, product_id: pack.product_id })
        } else {
          s.ensure(row.status === 'pending' || row.status === 'timeout' && result.native_final === true, 'This purchase result is no longer pending.')
          s.ensure(result.status !== 'timeout' || !row.accepted_at, 'Your purchase is still awaiting the App Store. It has not been cancelled.')
          s.ensure(result.status !== 'cancelled' || result.recovery_state === 'cancelled' || result.recovery_state === 'abandoned' || result.native_final === true, 'Only the App Store can cancel an accepted purchase.')
        }
        row.status = result.status; return { status: row.status }
      }, { expected_owner: owner })
    },
    async apply_refund(id, event) {
      const owner = s.owner_id(this.data)
      let valid = false
      try { valid = !!await get_runtime(this).services.verify_refund?.(event) } catch { /* Fail closed. */ }
      if (!valid) return unavailable('Verified refunds')
      return transact(this, operation(event.event_id, 'refund', id), (data, now) => { const row = require_owned(data, data.coin_transactions, 'transaction_id', id); s.ensure(row.amount < 0 && row.status === 'completed', 'This transaction cannot be refunded.'); add_transaction(data, -row.amount, `refund:${id}`, 'refund', id, now) }, { expected_owner: owner })
    },
    spend_coins() { return failure('unsupported_action', 'Use a valid introduction or matching request to spend coins.') },
    complete_purchase() { return failure('unverified_purchase', 'The purchase must be confirmed before coins can be added.') },
    set_match_status() { return unavailable('Verified matching events') },
    toggle_relationship() { return failure('question_required', 'Choose a question and send a real introduction first.') },
    toggle_post_reaction() { return failure('unsupported_action', 'Posts are not part of Cimoa.') },
  },
})
export const use_store_summary = () => { const store = use_app_store(); return { visible_people: computed(() => store.visible_people), conversations: computed(() => store.current_conversations) } }
