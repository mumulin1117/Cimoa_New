import test from 'node:test'
import assert from 'node:assert/strict'
import { createPinia } from 'pinia'
import { use_app_store, configure_store_runtime } from '../src/stores/store.js'
import { create_seed, TEST_USER_ID } from '../src/stores/seed.js'
import { voice_feed } from '../src/stores/voiceFeed.js'
import { match_candidates } from '../src/stores/localMatching.js'
import { can_reply } from '../src/utils/voiceListening.js'
import { upgrade_additive_data } from '../src/stores/migration.js'

function fixture(seed = create_seed()) {
  const store = use_app_store(createPinia())
  let disk = seed
  configure_store_runtime(store, { persistence: { read: () => disk, write: (_, data) => { disk = data } } })
  assert.ok(store.hydrate().success)
  return { store, disk: () => disk }
}

test('Find 沿用默认校园排序，旧分类不会限制可见人物', () => {
  const seed = create_seed()
  const { store } = fixture(seed)
  const expected_voices = voice_feed(store.data, store.clock_ms).map(row => row.user_id)
  const expected_people = store.discover_people.map(row => row.user_id)
  const settings = seed.settings.find(row => row.owner_user_id === TEST_USER_ID)
  settings.discover_filters = { campus: 'My university', event: 'Going to the same event', sort: 'Newest' }
  const restored = fixture(seed).store
  assert.ok(expected_voices.length > 1)
  assert.deepEqual(voice_feed(restored.data, restored.clock_ms).map(row => row.user_id), expected_voices)
  assert.deepEqual(restored.discover_people.map(row => row.user_id), expected_people)
})

test('新装与旧存档的人物学校一致，Find 与匹配按真实学校展示和筛选', () => {
  const seed = create_seed()
  const old = structuredClone(seed)
  const legacy = {
    jordan: ['HKUST'], alex: ['HKUST'], zoe: ['HKUST'], coco: ['HKUST', 'Clear Water Bay'],
    anna: ['HKU', 'Pok Fu Lam'], bella: ['CUHK', 'Sha Tin'], grace: ['HKUST', 'Clear Water Bay'],
  }
  for (const [slug, [university, location]] of Object.entries(legacy)) {
    const person = old.users.find(row => row.user_id === 'user_' + slug)
    person.university = university
    if (location) person.location = location
  }
  const upgraded = upgrade_additive_data(old)
  assert.deepEqual(upgraded, upgrade_additive_data(seed))
  assert.deepEqual(upgrade_additive_data(upgraded), upgraded)
  const { store } = fixture(old)
  const schools = store.discover_voices.map(person => person.university)
  assert.ok(new Set(schools.slice(0, 5)).size >= 4)
  assert.ok(schools.includes('UC Berkeley') && schools.includes('CityU'))
  for (const university of ['CityU', 'UCLA', 'My university']) {
    assert.ok(store.update_match_preferences({ university }).success)
    const candidates = match_candidates(store.data, store.clock_ms)
    assert.ok(candidates.length > 0)
    const campus = university === 'My university' ? store.current_user.university : university
    assert.ok(candidates.every(person => person.university === campus))
  }

  const person = slug => old.users.find(row => row.user_id === 'user_' + slug)
  person('coco').location = 'My neighborhood'
  person('anna').university = 'My university name'
  person('bella').deleted = true
  old.accounts.push({ ...old.accounts[0], account_id: 'account_alex', user_id: 'user_alex', email: 'alex@example.edu' })
  const protectedData = upgrade_additive_data(old)
  const restored = slug => protectedData.users.find(row => row.user_id === 'user_' + slug)
  assert.equal(restored('coco').university, 'HKBU')
  assert.equal(restored('coco').location, 'My neighborhood')
  assert.equal(restored('anna').university, 'My university name')
  assert.equal(restored('anna').location, 'Pok Fu Lam')
  assert.equal(restored('bella').university, 'CUHK')
  assert.equal(restored('alex').university, 'HKUST')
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

test('四位种子满足默认偏好，仍遵守屏蔽、已有匹配和真实介绍条件', () => {
  const { store } = fixture()
  const pool = () => match_candidates(store.data, store.clock_ms).map(person => person.user_id)
  const ids = ['user_liam', 'user_jordan', 'user_alex', 'user_zoe']
  assert.ok(pool().includes('user_alex') && pool().includes('user_zoe'))
  assert.ok(!pool().includes('user_jordan') && !pool().includes('user_liam'))
  assert.ok(store.unblock_user('user_jordan').success)
  const available = match_candidates(store.data, store.clock_ms, 'match_liam')
  for (const id of ids) {
    const person = available.find(candidate => candidate.user_id === id)
    assert.ok(person, id)
    assert.ok(person.age >= 18 && person.height_cm > 0 && person.languages.includes('English'))
    assert.ok(person.goal_ids.includes('activity'))
    assert.ok(person.voice_intro.synthetic)
    assert.ok(voice_feed(store.data, store.clock_ms).some(row => row.user_id === id && row.question_id === person.voice_intro.question_id))
    const photos = store.photos_for_user(id)
    assert.equal(new Set(photos.map(photo => photo.media_url)).size, 3)
    assert.ok(photos.every(photo => photo.media_url !== person.avatar_url))
  }
  const zoe = store.data.users.find(person => person.user_id === 'user_zoe')
  zoe.height_cm = null
  zoe.languages = []
  assert.ok(pool().includes(zoe.user_id))
  zoe.bio_voice_removed = true
  assert.ok(!pool().includes(zoe.user_id))
})

test('旧参加者资料补齐一次，已有账号、改题、上传和删除记录受保护', () => {
  const old = create_seed()
  for (const id of ['user_alex', 'user_jordan', 'user_zoe']) {
    const user = old.users.find(person => person.user_id === id)
    delete user.voice_intro
    Object.assign(user, { height_cm: null, age: null, languages: [], major: '', goal_ids: [], interest_ids: [], discoverable: false })
    const first = user.photo_ids[0]
    old.profile_photos = old.profile_photos.filter(photo => photo.user_id !== id || photo.photo_id === first)
    old.profile_photos.find(photo => photo.photo_id === first).media_url = user.avatar_url
    user.photo_ids = [first]
  }
  const alex = old.users.find(person => person.user_id === 'user_alex')
  alex.languages = ['French']
  const own_photo = old.profile_photos.find(photo => photo.user_id === alex.user_id)
  own_photo.media_url = 'indexeddb://personal-photo'
  const zoe = old.users.find(person => person.user_id === 'user_zoe')
  zoe.bio_voice_removed = true
  const migrated = upgrade_additive_data(old)
  const restored = migrated.users.find(person => person.user_id === alex.user_id)
  assert.ok(restored.voice_intro.synthetic && restored.discoverable)
  assert.deepEqual(restored.languages, ['French'])
  assert.deepEqual(migrated.profile_photos.find(photo => photo.user_id === alex.user_id), own_photo)
  assert.deepEqual(migrated.users.find(person => person.user_id === zoe.user_id), zoe)
  const jordan = migrated.users.find(person => person.user_id === 'user_jordan')
  assert.ok(jordan.voice_intro.synthetic && jordan.photo_ids.length === 3)
  assert.deepEqual(migrated.blocked_users, old.blocked_users)
  const again = upgrade_additive_data(migrated)
  assert.deepEqual(again.users, migrated.users)
  assert.deepEqual(again.profile_photos.filter(photo => photo.user_id === jordan.user_id), migrated.profile_photos.filter(photo => photo.user_id === jordan.user_id))
  old.icebreakers.find(row => row.question_id === 'user_jordan_q_0').text = 'A custom question?'
  old.accounts.push({ ...old.accounts[0], user_id: alex.user_id, account_id: 'account_alex', email: 'alex@example.test' })
  const kept = upgrade_additive_data(old)
  assert.equal(kept.users.find(person => person.user_id === jordan.user_id).voice_intro, undefined)
  assert.equal(kept.users.find(person => person.user_id === alex.user_id).voice_intro, undefined)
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
