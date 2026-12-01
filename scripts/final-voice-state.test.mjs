import test from 'node:test'
import assert from 'node:assert/strict'
import { createPinia } from 'pinia'
import { create_seed } from '../src/stores/seed.js'
import { use_app_store, configure_store_runtime } from '../src/stores/store.js'
import { voice_feed } from '../src/stores/voiceFeed.js'
import { can_reply, listened_seconds, reveal_progress } from '../src/utils/voiceListening.js'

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
