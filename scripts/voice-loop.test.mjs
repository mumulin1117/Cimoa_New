import test from 'node:test'
import assert from 'node:assert/strict'
import { createPinia } from 'pinia'
import { use_app_store, configure_store_runtime } from '../src/stores/store.js'
import { create_seed, TEST_USER_ID } from '../src/stores/seed.js'
import { voice_feed } from '../src/stores/voiceFeed.js'
import { match_candidates } from '../src/stores/localMatching.js'
import { can_reply } from '../src/utils/voiceListening.js'

function fixture(seed = create_seed()) {
  const store = use_app_store(createPinia())
  let disk = seed
  configure_store_runtime(store, { persistence: { read: () => disk, write: (_, data) => { disk = data } } })
  assert.ok(store.hydrate().success)
  return { store, disk: () => disk }
}

test('两个 Discover 模式使用同一账号的校园、活动和持久化排序', () => {
  const seed = create_seed()
  const common = ['user_cimoa', 'user_bella']
  for (const id of common) seed.memberships.push({ membership_id: 'test_' + id, event_id: 'event_picnic', user_id: id, status: 'joined', joined_at: Date.now() })
  const { store, disk } = fixture(seed)
  const voices = () => voice_feed(store.data, store.clock_ms, { discover: true })
  assert.ok(store.update_discover_filter('campus', 'My university').success)
  for (const list of [voices(), store.discover_people]) {
    assert.ok(list.length)
    assert.ok(list.every(row => row.university === 'HKUST'))
  }
  assert.ok(store.update_discover_filter('campus', 'All').success)
  assert.ok(store.update_discover_filter('event', 'Going to the same event').success)
  assert.deepEqual(voices().map(row => row.user_id).sort(), ['user_bella', 'user_chloe'])
  assert.deepEqual(store.discover_people.map(row => row.user_id), ['user_bella'])
  assert.ok(store.update_discover_filter('event', 'All').success)
  const campus_order = voices().map(row => row.user_id)
  assert.ok(store.update_discover_filter('sort', 'Same event first').success)
  const events_order = voices().map(row => row.user_id)
  assert.notDeepEqual(events_order, campus_order)
  assert.ok(voices().slice(0, 2).some(row => row.user_id === 'user_bella'))
  assert.ok(store.update_discover_filter('sort', 'Newest voices').success)
  assert.notDeepEqual(voices().map(row => row.user_id), campus_order)
  assert.notDeepEqual(voices().map(row => row.user_id), events_order)
  assert.equal(fixture(disk()).store.discover_filters.sort, 'Newest voices')
  assert.equal(store.update_discover_filter('sort', 'unknown').success, false)
})

test('Liam 符合默认偏好，严格兴趣、性别、语言、目标均影响候选', () => {
  const { store } = fixture()
  const eligible = () => match_candidates(store.data, store.clock_ms, 'match_liam').some(person => person.user_id === 'user_liam')
  assert.ok(eligible())
  for (const [patch, expect] of [[{ language: 'French' }, false], [{ language: 'English' }, true],
    [{ gender: 'Women' }, false], [{ gender: 'Everyone' }, true], [{ goal_id: 'study' }, false],
    [{ goal_id: 'activity', interest_ids: ['kpop'], must_share_interest: true }, false], [{ must_share_interest: false }, true]]) {
    assert.ok(store.update_match_preferences(patch).success)
    assert.equal(eligible(), expect)
  }
  assert.ok(store.data.match_preferences.find(row => row.owner_user_id === TEST_USER_ID))
})

test('听过回执在重载后保留，本人删除录音后无法回复', async () => {
  const { store, disk } = fixture()
  const row = voice_feed(store.data, store.clock_ms)[0]
  const args = [row.user_id, row.question_id, row.audio_id]
  assert.equal(can_reply(...args, store), false)
  assert.equal(can_reply(...args, store, { seconds: 1, duration: 10 }), false)
  assert.equal(can_reply(...args, store, { seconds: 8, duration: 10 }), true)
  assert.ok(store.remember_voice_listen(JSON.stringify([store.auth_context, ...args]), store.auth_context).success)
  assert.equal(can_reply(...args, fixture(disk()).store), true)
  assert.ok((await store.save_my_voice_intro({ audio_id: null })).success)
  assert.equal(voice_feed(fixture(disk()).store.data, store.clock_ms, { mine: true }).length, 0)
  assert.equal(can_reply(...args, store), false)
})

test('重新发布的真实媒体在另一账号的同组内排在最前，匹配排除无声用户', () => {
  const seed = create_seed()
  const zane = seed.users.find(row => row.user_id === 'user_zane')
  const replacement = { ...seed.media_files[0], media_id: 'recording_zane', owner_user_id: zane.user_id,
    media_url: 'indexeddb://recording_zane', synthetic: false, question_id: zane.icebreaker_ids[0], published_at: Date.now() }
  seed.media_files.push(replacement)
  zane.bio_audio_id = replacement.media_id
  const { store } = fixture(seed)
  const voices = voice_feed(store.data, store.clock_ms)
  assert.equal(voices[0].audio_id, replacement.media_id)
  assert.ok(voices.every(row => row.user_id !== TEST_USER_ID))
  const pool = () => match_candidates(store.data, store.clock_ms, 'match_liam')
  assert.ok(pool().every(person => voices.some(row => row.user_id === person.user_id)))
  assert.ok(pool().some(person => person.interest_ids.includes(store.match_preferences.interest_ids[0])))
  const orders = []
  for (const mode of ['Similar interests', 'A mix', 'Surprise me']) {
    assert.ok(store.update_match_preferences({ goal_id: 'friends', interest_mode: mode, interest_ids: ['music', 'photography'] }).success)
    orders.push(pool().map(person => person.user_id).join(','))
  }
  assert.equal(new Set(orders).size, 3)
})

test('待处理匹配只把邀请者的语音提供给收件人', () => {
  const seed = create_seed()
  const liam = seed.users.find(person => person.user_id === 'user_liam')
  liam.discoverable = false
  const match = seed.match_sessions[0]
  Object.assign(match, { owner_user_id: liam.user_id, candidate_id: TEST_USER_ID, status: 'waiting', self_accepted: true, peer_accepted: false })
  assert.ok(!voice_feed(seed).some(row => row.user_id === liam.user_id))
  assert.deepEqual(voice_feed(seed, Date.now(), { invitation_id: match.match_id }).map(row => row.user_id), [liam.user_id])
  assert.deepEqual(voice_feed(seed, Date.now(), { invitation_id: 'missing' }), [])
})
