import test from 'node:test'
import assert from 'node:assert/strict'
import { createPinia } from 'pinia'
import { create_seed } from '../src/stores/seed.js'
import { use_app_store, configure_store_runtime } from '../src/stores/store.js'
import { event_introduction_blocker, event_participant_profile, participant_has_no_intro, voice_feed } from '../src/stores/voiceFeed.js'
import { can_reply, has_listened, listened_seconds, profile_reveal_progress, reveal_progress } from '../src/utils/voiceListening.js'
import { profile_greeting_action } from '../src/utils/discoverNavigation.js'

function fixture(seed = create_seed(), fail = false) {
  const store = use_app_store(createPinia())
  let disk = seed
  configure_store_runtime(store, { persistence: { read: () => disk, write: (_, data) => { if (fail) throw Error('storage failed'); disk = data } } })
  assert.ok(store.hydrate().success)
  return { store, disk: () => disk }
}
test('部分实听秒数可恢复，完整回执与账号、音频绑定，失败不公布状态', () => {
  const { store, disk } = fixture()
  const row = voice_feed(store.data, store.clock_ms)[0]
  const ids = [row.user_id, row.question_id, row.audio_id]
  const key = JSON.stringify([store.auth_context, ...ids])
  assert.ok(store.remember_voice_listen(key, store.auth_context, { seconds: 3, duration: 10 }).success)
  const restored = fixture(disk()).store
  assert.equal(listened_seconds(...ids, restored), 3)
  assert.equal(can_reply(...ids, restored), false)
  assert.equal(reveal_progress(4, 10000), 0.5)
  assert.ok(restored.remember_voice_listen(key, restored.auth_context, { seconds: 8, duration: 10 }).success)
  assert.equal(can_reply(...ids, restored), true)
  assert.equal(can_reply(row.user_id, row.question_id, 'replacement', restored), false)
  const failed = fixture(disk(), true).store
  assert.equal(failed.remember_voice_listen(key, failed.auth_context, { seconds: 8, duration: 10 }).success, false)
  assert.equal(can_reply(...ids, failed), false)
})
test('九位种子用户的头像与三张相册分离', () => {
  const { store } = fixture()
  for (const slug of ['chloe', 'liam', 'lina', 'zane', 'linden', 'evan', 'coco', 'anna', 'bella']) {
    const user = store.user_by_id(`user_${slug}`)
    const photos = store.photos_for_user(user.user_id)
    assert.equal(photos.length, 3)
    assert.ok(user.avatar_url.endsWith('/avatar.jpg'))
    assert.ok(photos.every(row => row.media_url !== user.avatar_url))
  }
})

test('互关人物无需录音即可看图和聊天，单向关系不解锁', () => {
  const { store } = fixture()
  const id = 'user_chloe'
  assert.equal(profile_reveal_progress(id, null, 0, store), 1)
  assert.equal(profile_greeting_action(store, store.introduction_context(id), null).kind, 'chat')
  store.data.relationships = store.data.relationships.filter(row => row.from_user_id !== id)
  assert.equal(profile_reveal_progress(id, null, 0, store), 0)
})

test('曾听过自我介绍的人更换录音、换题或撤下介绍后，照片和打招呼仍然解锁', () => {
  const { store, disk } = fixture()
  const id = 'user_zane'
  const voice = store.discover_voices.find(row => row.user_id === id)
  const key = JSON.stringify([store.auth_context, id, voice.question_id, voice.audio_id])
  const duration = voice.duration_ms / 1000
  assert.ok(store.remember_voice_listen(key, store.auth_context, { seconds: duration * 0.4, duration }).success)
  assert.equal(profile_reveal_progress(id, voice, 0, store), 0.5)
  assert.equal(store.profile_is_unlocked(id), false)
  assert.ok(store.remember_voice_listen(key, store.auth_context, { seconds: duration, duration }).success)
  const restored = fixture(disk()).store
  const replacement = { ...voice, question_id: 'new-question', audio_id: 'new-recording' }
  const context = restored.introduction_context(id)
  for (const intro of [replacement, null]) {
    assert.equal(profile_reveal_progress(id, intro, 0, restored), 1)
    assert.equal(profile_greeting_action(restored, context, intro).destination, context.primary.destination)
  }
  assert.equal(has_listened(id, replacement.question_id, replacement.audio_id, restored), false)
  assert.equal(restored.profile_is_unlocked('user_linden'), false)
  assert.ok(restored.block_user(id).success)
  assert.equal(restored.profile_is_unlocked(id), false)
})

test('别的账号的回执和单条私信语音都不能解锁对方资料', () => {
  const seed = create_seed()
  const id = 'user_zane'
  const voice = seed.users.find(row => row.user_id === id).voice_intro
  const other_settings = { ...seed.settings[0], owner_user_id: 'user_linden',
    heard_voices: [JSON.stringify(['older-session', id, voice.question_id, voice.audio_id])] }
  seed.settings.push(other_settings)
  const { store } = fixture(seed)
  const own_question = store.current_user.icebreaker_ids[0]
  const key = JSON.stringify([store.auth_context, id, own_question, 'private-answer'])
  assert.ok(store.remember_voice_listen(key, store.auth_context).success)
  assert.equal(has_listened(id, own_question, 'private-answer', store), true)
  assert.equal(store.profile_is_unlocked(id), false)
})

test('活动参与者没有发布语音时可回答破冰问题，既不伪造收听也不解锁其他入口', () => {
  const { store } = fixture()
  const event = 'event_sketch', id = 'user_noah'
  const person = () => event_participant_profile(store, event, id)
  assert.ok(participant_has_no_intro(person()))
  assert.equal(store.profile_is_unlocked(id), false)
  assert.equal(event_introduction_blocker(store, event, id), 'Join event to reply')
  assert.equal(profile_greeting_action(store, store.introduction_context(id), null, event).destination, '/pages/events/detail?event_id=event_sketch')
  assert.ok(store.join_event(event).success)
  assert.equal(event_introduction_blocker(store, event, id), '')
  assert.equal(profile_greeting_action(store, store.introduction_context(id), null, event).destination, '/pages/discover/icebreaker/select?user_id=user_noah&event_id=event_sketch')
  assert.equal(store.profile_is_unlocked(id), false)
  assert.equal(store.can_chat(id), false)
  const raw = store.data.users.find(user => user.user_id === id)
  raw.bio_audio_id = 'missing-audio-file'
  assert.equal(participant_has_no_intro(person()), false)
  assert.match(event_introduction_blocker(store, event, id), /Listen/)
  raw.bio_audio_id = null
  assert.ok(store.block_user(id).success)
  assert.equal(person(), null)
  assert.equal(event_introduction_blocker(store, event, id), 'This participant is unavailable.')
})
