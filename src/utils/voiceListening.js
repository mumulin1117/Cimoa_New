// 试听回执及页面来源属于本次会话的界面状态，以账号和音频或草稿区分。
const heard = new Set()
const origins = new Map()
function read(key) {
  try { return globalThis.sessionStorage?.getItem(key) || '' }
  catch { return '' }
}
export function heard_voice(key) {
  return heard.has(key) || read('cimoa.heard.' + key) === '1'
}
export function remember_voice(key) {
  if (heard.has(key)) return
  heard.add(key)
  try { globalThis.sessionStorage?.setItem('cimoa.heard.' + key, '1') }
  catch { /* 当前页面仍可继续回复。 */ }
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
