import { use_app_store } from '../stores/store.js'

// 回执按账号存放。重新登录时会话标识会变化，仍只读取此账号自己的同一条录音。
export function has_listened(user_id, question_id, audio_id, store = use_app_store()) {
  const receipts = store.current_settings?.heard_voices || []
  const suffix = JSON.stringify([user_id, question_id, audio_id]).slice(1)
  return receipts.some(key => typeof key === 'string' && key.endsWith(',' + suffix))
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
  return !!store.my_voice_intro && has_listened(user_id, question_id, audio_id, store)
}

export function can_reply_to_profile(user_id, store) {
  return store.profile_is_unlocked(user_id) && !!store.my_voice_intro
}

// 关系或历史回执已解锁整个人物；首次相遇才按当前录音的实听进度渐显。
export function profile_reveal_progress(user_id, voice, seconds, store) {
  if (store.profile_is_unlocked(user_id)) return 1
  if (!voice) return 0
  const saved = listened_seconds(user_id, voice.question_id, voice.audio_id, store)
  return reveal_progress(Math.max(seconds, saved), voice.duration_ms)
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

// 头像与相册共用实听进度，沿用相册原有的 12px 模糊半径。
export function photo_reveal_style(progress) {
  return { filter: `blur(${12 * (1 - progress)}px)`, opacity: 0.55 + 0.45 * progress }
}
