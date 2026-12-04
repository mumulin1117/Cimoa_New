import { create_seed, clone_data, TEST_USER_ID, TEST_ACCOUNT_ID, TEST_EMAIL, DISCOVER_PROFILE_IDS, CAMPUS_PARTICIPANT_IDS, HOME_REQUEST_ID, HOME_REQUEST_USER_ID, HOME_REQUEST_AUDIO } from './seed.js'
import { ensure, validate_data } from './selectors.js'
import { AVATAR_PROFILE_IDS } from './peopleCatalog.js'
import { ensure_account_defaults, registration_profile } from './accountDefaults.js'
import { generated_match_distances } from './matchingCatalog.js'
import { upgrade_event_covers } from './eventCovers.js'
const LEGACY_TEST_EMAIL = 'cimoa@gmail.com'
const previous_profile_campuses = {
  user_jordan: { university: 'HKUST' },
  user_alex: { university: 'HKUST' },
  user_zoe: { university: 'HKUST' },
  user_coco: { university: 'HKUST', location: 'Clear Water Bay' },
  user_anna: { university: 'HKU', location: 'Pok Fu Lam' },
  user_bella: { university: 'CUHK', location: 'Sha Tin' },
  user_grace: { university: 'HKUST', location: 'Clear Water Bay' },
}
function upgrade_test_account_email(data) {
  const account = data.accounts?.find(row => row.account_id === TEST_ACCOUNT_ID && row.user_id === TEST_USER_ID && row.email === LEGACY_TEST_EMAIL)
  if (!account) return
  ensure(!data.accounts.some(row => row !== account && row.email?.toLowerCase() === TEST_EMAIL), 'Your account information needs recovery. Nothing has been overwritten.')
  // Identity, credentials and every user-owned entity remain untouched. Like
  // other additive upgrades, this is persisted by the next successful action.
  account.email = TEST_EMAIL
  const flow = data.auth_flow
  if (!flow) return
  const flow_account_id = flow.pending_registration_account_id || flow.password_reset?.account_id || data.session?.account_id
  if (flow.email === LEGACY_TEST_EMAIL && (!flow_account_id || flow_account_id === account.account_id)) flow.email = TEST_EMAIL
  if (flow.password_reset?.account_id === account.account_id && flow.password_reset.email === LEGACY_TEST_EMAIL) flow.password_reset.email = TEST_EMAIL
}
function upgrade_fixture_request(data) {
  const request = data.requests?.find(row => row.request_id === HOME_REQUEST_ID && row.recipient_id === TEST_USER_ID && row.kind === 'voice' &&
    ['user_lina', HOME_REQUEST_USER_ID].includes(row.sender_id) && row.question_id === `${TEST_USER_ID}_q_0` && row.audio_id === null && row.fixture_media_unavailable === true)
  if (!request || !data.users.some(row => row.user_id === HOME_REQUEST_USER_ID && !row.deleted)) return
  if (request.status === 'pending') {
    // 只补旧版留空的测试邀请，不改已处理邀请及其聊天历史。
    const media = data.media_files.find(row => row.media_id === HOME_REQUEST_AUDIO.media_id)
    if (!media || (media.owner_user_id === HOME_REQUEST_USER_ID && media.media_url === HOME_REQUEST_AUDIO.media_url)) {
      if (!media) data.media_files.push({ ...HOME_REQUEST_AUDIO, created_at: request.created_at })
      request.audio_id = HOME_REQUEST_AUDIO.media_id
      delete request.fixture_media_unavailable
    }
  }
  if (request.sender_id === HOME_REQUEST_USER_ID) return
  request.sender_id = HOME_REQUEST_USER_ID
  const consent = data.relationships.filter(row => row.source_request_id === request.request_id)
  for (const row of consent) {
    if (row.from_user_id === 'user_lina') row.from_user_id = HOME_REQUEST_USER_ID
    if (row.to_user_id === 'user_lina') row.to_user_id = HOME_REQUEST_USER_ID
  }
  if (consent.length !== 2) return
  for (const conversation of data.conversations.filter(row => row.kind === 'direct' && row.participant_ids.includes(TEST_USER_ID) && row.participant_ids.includes('user_lina'))) {
    conversation.participant_ids = conversation.participant_ids.map(id => id === 'user_lina' ? HOME_REQUEST_USER_ID : id)
    for (const message of data.messages.filter(row => row.conversation_id === conversation.conversation_id)) {
      if (message.sender_id === 'user_lina') message.sender_id = HOME_REQUEST_USER_ID
      message.read_by = [...new Set(message.read_by.map(id => id === 'user_lina' ? HOME_REQUEST_USER_ID : id))]
    }
  }
}
export function upgrade_additive_data(value) {
  const data = clone_data(value)
  upgrade_test_account_email(data)
  upgrade_event_covers(data)
  for (const prefs of data.event_preferences || []) if (prefs.active_tab === 'My campus') prefs.active_tab = 'Joined'
  for (const event of data.events || []) if (event.featured_tab === 'My campus') event.featured_tab = 'Joined'
  if (data.app_consent === undefined) data.app_consent = { revision: null, accepted_at: null }
  if (data.call_sessions === undefined) data.call_sessions = []
  for (const row of data.event_preferences || []) if (row.blocked_organizer_ids === undefined) row.blocked_organizer_ids = []
  if(data.match_distances===undefined)data.match_distances=generated_match_distances()
  for (const row of data.settings || []) if (row.privacy && row.privacy.auto_match_visible === undefined) row.privacy.auto_match_visible = true
  for (const row of data.match_preferences || []) if (row.interest_mode === undefined) row.interest_mode = 'Similar interests'
  if (data.auth_flow && data.auth_flow.password_reset === undefined) data.auth_flow.password_reset = null
  for (const row of data.requests || []) if (row.question_text === undefined) row.question_text = data.icebreakers.find(question => question.question_id === row.question_id)?.text || ''
  for (const settings of data.settings || []) if (settings.discover_filters?.sort === 'Newest voices') settings.discover_filters.sort = 'Newest'
  const catalog = create_seed(Number.isFinite(data.updated_at) ? data.updated_at : Date.now())
  // 按原活动 ID 升级旧的统一主办方，同时保留报名、群聊及用户修改过的活动资料。
  for (const event of data.events) {
    if (event.university !== 'HKUST' || event.organizer_id !== 'organizer_hkust') continue
    const baseline = catalog.events.find(row => row.event_id === event.event_id)
    if (!baseline || baseline.university === 'HKUST') continue
    if (!data.organizers.some(row => row.organizer_id === baseline.organizer_id)) {
      const organizer = catalog.organizers.find(row => row.organizer_id === baseline.organizer_id)
      data.organizers.push(clone_data(organizer))
    }
    event.university = baseline.university
    event.organizer_id = baseline.organizer_id
  }
  // 只替换未被账号接管的样本旧值，保留已改过的学校与自填地点。
  for (const [id, previous] of Object.entries(previous_profile_campuses)) {
    const person = data.users.find(row => row.user_id === id)
    if (!person || person.deleted || person.university !== previous.university) continue
    if (data.accounts.some(account => account.user_id === id)) continue
    const baseline = catalog.users.find(row => row.user_id === id)
    person.university = baseline.university
    if (previous.location && person.location === previous.location) person.location = baseline.location
  }
  // 只更新受控种子资源；用户上传的 IndexedDB 照片和自定义头像保持原样。
  for (const slug of ['chloe', 'liam', 'lina', 'zane', 'linden', 'evan', 'coco', 'anna', 'bella']) {
    const user = data.users.find(row => row.user_id === `user_${slug}` && !row.deleted)
    const baseline = catalog.users.find(row => row.user_id === `user_${slug}`)
    if (!user || !baseline) continue
    if (user.avatar_url.startsWith('/static/')) user.avatar_url = baseline.avatar_url
    const photos = data.profile_photos.filter(row => row.user_id === user.user_id)
    if (!photos.length || photos.some(row => !row.media_url.startsWith('/static/'))) continue
    // 按照片 ID 原位更新，重复加载不会把相册行移动到其他用户之后。
    data.profile_photos = data.profile_photos.filter(row => row.user_id !== user.user_id || baseline.photo_ids.includes(row.photo_id))
    for (const photo of catalog.profile_photos.filter(row => row.user_id === user.user_id)) {
      const current = photos.find(row => row.photo_id === photo.photo_id)
      if (current) Object.assign(current, photo)
      else data.profile_photos.push(clone_data(photo))
    }
    user.photo_ids = [...baseline.photo_ids]
  }
  const ethan = data.users.find(person => person.user_id === TEST_USER_ID && !person.deleted)
  const sample = catalog.media_files[0]
  if (ethan && !ethan.bio_audio_id && !ethan.bio_voice_removed && ethan.icebreaker_ids.includes(sample.question_id) &&
      data.icebreakers.some(q => q.question_id === sample.question_id && q.text === 'How would you spend your ideal weekend?')) {
    if (!data.media_files.some(row => row.media_id === sample.media_id)) data.media_files.push(sample)
    ethan.bio_audio_id = sample.media_id
  }
  for (const prefs of data.event_preferences) {
    delete prefs.filters
    delete prefs.saved_event_ids
  }
  for (const prefs of data.match_preferences) {
    if (prefs.must_share_interest !== undefined) continue
    prefs.must_share_interest = false
    if (prefs.owner_user_id === TEST_USER_ID && prefs.height_min === 150 && prefs.height_max === 190 &&
        prefs.interest_ids.join() === 'kpop' && prefs.goal_id === 'friends') {
      Object.assign(prefs, { height_min: 100, height_max: 250, interest_ids: ['photography'], goal_id: 'activity' })
    }
  }
  const liam = data.users.find(person => person.user_id === 'user_liam' && !person.deleted)
  if (liam?.voice_intro?.audio_id === 'voice_liam_sunday' && !data.accounts.some(account => account.user_id === liam.user_id)) {
    const defaults = catalog.users.find(person => person.user_id === liam.user_id)
    if (liam.height_cm == null) liam.height_cm = defaults.height_cm
    if (!liam.languages?.length) liam.languages = [...defaults.languages]
  }
  for (const id of CAMPUS_PARTICIPANT_IDS) {
    const person = data.users.find(row => row.user_id === id)
    // 只升级没有发布过介绍的旧种子占位资料，已接管的账号和已删除的介绍都保留原状。
    if (!person || person.deleted || person.voice_intro !== undefined || person.bio_voice_removed || person.bio_audio_id) continue
    if (data.accounts.some(account => account.user_id === id)) continue
    const defaults = catalog.users.find(row => row.user_id === id)
    const question_id = defaults.voice_intro.question_id
    const question = data.icebreakers.find(row => row.user_id === id && row.question_id === question_id)
    if (!person.icebreaker_ids.includes(question_id) || question?.text !== catalog.icebreakers.find(row => row.question_id === question_id)?.text) continue

    if (person.age == null) person.age = defaults.age
    if (person.height_cm == null) person.height_cm = defaults.height_cm
    if (!person.major) person.major = defaults.major
    for (const field of ['languages', 'goal_ids', 'interest_ids']) {
      if (!person[field]?.length) person[field] = [...defaults[field]]
    }
    person.voice_intro = clone_data(defaults.voice_intro)
    person.discoverable = true
    const photos = data.profile_photos.filter(row => row.user_id === id)
    const legacy_photo = photos.length === 1 && photos[0].photo_id === defaults.photo_ids[0] && photos[0].media_url === defaults.avatar_url
    if (legacy_photo && person.photo_ids.length === 1 && person.photo_ids[0] === photos[0].photo_id) {
      const album = catalog.profile_photos.filter(row => row.user_id === id)
      Object.assign(photos[0], album[0])
      data.profile_photos.push(...clone_data(album.slice(1)))
      person.photo_ids = [...defaults.photo_ids]
    }
  }
  const discover_ids = new Set([...DISCOVER_PROFILE_IDS, ...AVATAR_PROFILE_IDS])
  // 已安装账号可能仍保存同一路径下的旧版自我介绍时长和台词。
  for (const baseline of catalog.users.filter(person => person.voice_intro?.synthetic)) {
    const current = data.users.find(person => person.user_id === baseline.user_id)
    if (!current || current.deleted || current.bio_audio_id || current.bio_voice_removed || CAMPUS_PARTICIPANT_IDS.includes(current.user_id)) continue
    const intro = current.voice_intro
    const old_seed_audio = DISCOVER_PROFILE_IDS.includes(current.user_id) &&
      intro?.audio_url === baseline.voice_intro.audio_url && !intro.question_id && !intro.audio_id
    if (intro === undefined || old_seed_audio) {
      current.voice_intro = clone_data(baseline.voice_intro)
    }
  }
  const added_user_ids = new Set()
  for (const baseline of catalog.users.filter((row) => discover_ids.has(row.user_id))) {
    const current = data.users.find((row) => row.user_id === baseline.user_id)
    if (!current) { data.users.push(clone_data(baseline)); added_user_ids.add(baseline.user_id) }
    else if (!current.deleted) for (const key of ['discoverable', 'discover_order', 'voice_intro']) if (current[key] === undefined && baseline[key] !== undefined) current[key] = clone_data(baseline[key])
  }
  for (const baseline of catalog.profile_photos.filter((row) => discover_ids.has(row.user_id))) if (data.users.some(user => user.user_id === baseline.user_id && user.photo_ids.includes(baseline.photo_id)) && !data.profile_photos.some(row => row.photo_id === baseline.photo_id)) data.profile_photos.push(clone_data(baseline))
  for (const baseline of catalog.icebreakers.filter((row) => discover_ids.has(row.user_id))) if ((data.users.some(user => user.user_id === baseline.user_id && user.icebreaker_ids.includes(baseline.question_id)) || data.requests.some(request => request.question_id === baseline.question_id)) && !data.icebreakers.some(row => row.question_id === baseline.question_id)) data.icebreakers.push(clone_data(baseline))
  for (const baseline of catalog.memberships.filter(row => added_user_ids.has(row.user_id))) if (!data.memberships.some(row => row.event_id === baseline.event_id && row.user_id === baseline.user_id) && data.events.some(row => row.event_id === baseline.event_id && row.capacity > data.memberships.filter(member => member.event_id === row.event_id && member.status === 'joined').length)) data.memberships.push(clone_data(baseline))
  upgrade_fixture_request(data)
  for (const account of data.accounts || []) {
    if (account.status !== 'active') continue
    ensure_account_defaults(data, account.user_id)
    const user = data.users.find(row => row.user_id === account.user_id)
    if (!user) continue
    if (account.auth_provider === 'local') for (const [key, value] of Object.entries(registration_profile(user.user_id, user.age))) if (user[key] === undefined) user[key] = clone_data(value)
    if (user.country === '') user.country = []
    if (user.onboarding_status === 'complete' && !Number.isInteger(user.discover_order)) user.discover_order = Math.max(-1, ...data.users.map(row => row.discover_order).filter(Number.isInteger)) + 1
  }
  return data
}
export function migrate_legacy(legacy, now) {
  const data = create_seed(now)
  if (legacy == null) {
    // A seeded test identity is not an authenticated first-install session.
    data.session = { account_id: null, current_user_id: null, expires_at: null }
    return data
  }
  ensure(legacy && typeof legacy === 'object' && legacy.current_user?.user_id, 'Your information needs recovery. It has not been overwritten.')
  data.legacy_archive = { owner_user_id: TEST_USER_ID, snapshot: clone_data(legacy), captured_at: now }
  const defaults = { user_name: 'Hottix', major: 'Product Design', university: 'Cimoa University', bio: 'Making room for good conversations, small adventures, and better campus days.', avatar_url: '/static/assets/head/me.png' }
  const me = data.users.find((row) => row.user_id === TEST_USER_ID)
  for (const [field, original] of Object.entries(defaults)) {
    const value = legacy.current_user[field]
    if (typeof value === 'string' && value && value !== original) me[field] = value
  }
  const old_rows = legacy.coin_transactions || []
  const extra = old_rows.filter((row) => !['coin_001', 'coin_002', 'coin_003'].includes(row.transaction_id))
  if (extra.length) {
    const original_total = old_rows.filter((row) => row.status === 'success').reduce((sum, row) => sum + row.amount, 0)
    ensure(Number.isInteger(legacy.current_user.coin_balance) && original_total === legacy.current_user.coin_balance, 'Your coin history needs recovery. Your balance has not changed.')
    for (const row of extra) {
      ensure(Number.isInteger(row.amount) && row.amount !== 0 && typeof row.transaction_id === 'string', 'This transaction couldn’t be read. Your information has not changed.')
      data.coin_transactions.push({ transaction_id: `legacy_${row.transaction_id}`, owner_user_id: TEST_USER_ID, business_key: `legacy_${row.transaction_id}`, amount: row.amount, kind: 'migration', status: row.status === 'success' ? 'completed' : 'failed', created_at: now, related_id: row.transaction_id, fixture: true })
    }
  }
  validate_data(data)
  return data
}
