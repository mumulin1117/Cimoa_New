import { use_app_store } from '../stores/store.js'
import { voice_feed } from '../stores/voiceFeed.js'

// 回执按账号存放。重新登录时会话标识会变化，仍只读取此账号自己的同一条录音。
export function has_listened(user_id, question_id, audio_id, store = use_app_store()) {
  const receipts = store.current_settings?.heard_voices || []
  const suffix = JSON.stringify([user_id, question_id, audio_id]).slice(1)
  return receipts.some(key => key.endsWith(',' + suffix))
}

export function listened_seconds(user_id, question_id, audio_id, store = use_app_store()) {
  const suffix = ',' + JSON.stringify([user_id, question_id, audio_id]).slice(1)
  let seconds = 0
  for (const [key, value] of Object.entries(store.current_settings?.voice_listening || {})) {
    if (key.endsWith(suffix)) seconds = Math.max(seconds, value)
  }
  return seconds
}

export function can_reply(user_id, question_id, audio_id, store = use_app_store(), played = null) {
  if (played) return reveal_progress(played.seconds, played.duration * 1000) === 1
  return !!voice_feed(store.data, store.clock_ms, { mine: true }).length && has_listened(user_id, question_id, audio_id, store)
}

const origins = new Map()
function read(key) {
  try { return globalThis.sessionStorage?.getItem(key) || '' }
  catch { return '' }
}
export function introduction_event(auth, draft_id) {
  if (!draft_id) return ''
  const key = 'cimoa.voice.origin.' + JSON.stringify([auth, draft_id])
  return origins.get(key) ?? read(key)
}
export function remember_introduction_event(auth, draft_id, event_id) {
  const key = 'cimoa.voice.origin.' + JSON.stringify([auth, draft_id])
  origins.set(key, event_id)
  try {
    if (event_id) globalThis.sessionStorage?.setItem(key, event_id)
    else globalThis.sessionStorage?.removeItem(key)
  } catch { /* 保留本次导航的内存来源。 */ }
}

// 所有相册使用同一实听比例；播放位置和快进均不参与计算。
export function reveal_progress(seconds, duration_ms) {
  if (!(duration_ms > 0)) return 0
  return Math.max(0, Math.min(1, seconds / (duration_ms / 1000 * 0.8)))
}
