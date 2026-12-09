import { use_app_store } from './store.js'
import { authenticated, owner_id, visible, privacy_for, joined } from './selectors.js'
import { event_join_blocker } from './eventSelectors.js'

// 静态录音使用固定发布时间，旧安装升级时沿用同一排序。
function published_time(data, person) {
  if (person.bio_audio_id) {
    const media = data.media_files.find(row => row.media_id === person.bio_audio_id)
    return media?.published_at || media?.created_at || 0
  }
  if (person.bio_voice_removed || !person.voice_intro?.synthetic) return 0
  if (Number.isFinite(person.voice_intro.published_at)) return person.voice_intro.published_at
  if (['voice_chloe_sunday', 'voice_liam_sunday', 'voice_lina_sunday'].includes(person.voice_intro.audio_id)) return 1796109413000
  if (['user_zane', 'user_linden', 'user_evan', 'user_coco', 'user_anna', 'user_bella'].includes(person.user_id)) return 1796112843000
  return 0
}

export function order_discovery(data, rows) {
  const owner = owner_id(data)
  const me = data.users.find(person => person.user_id === owner)
  const shared_events = new Set(data.memberships.filter(row => row.user_id === owner && row.status === 'joined').map(row => row.event_id))
  const ranked = []
  for (const row of rows) {
    const person = data.users.find(person => person.user_id === row.user_id)
    const campus = !!me.university && me.university === person.university
    const event = privacy_for(data, person.user_id).event_visible !== false && data.memberships.some(member =>
      member.user_id === person.user_id && member.status === 'joined' && shared_events.has(member.event_id))
    const date = row.published_at ?? published_time(data, person)
    const interests = person.interest_ids.filter(id => me.interest_ids.includes(id)).length
    ranked.push({ row, campus, event, date, interests })
  }
  ranked.sort((a, b) => {
    const group = b.campus - a.campus || b.event - a.event || b.date - a.date
    if (group) return group
    if (Number.isInteger(a.row.discover_order) && Number.isInteger(b.row.discover_order)) return a.row.discover_order - b.row.discover_order
    return b.interests - a.interests || a.row.user_id.localeCompare(b.row.user_id)
  })
  return ranked.map(item => item.row)
}

export function voice_feed(auth, now = Date.now(), { mine = false, invitation_id = null } = {}) {
  if (!authenticated(auth, now)) return []
  const owner = owner_id(auth)
  const me = auth.users.find(person => person.user_id === owner)
  if (!me) return []
  // 收件人能试听主动发给自己的待处理匹配，即使发送方没有公开 Discover 资料。
  const invitation = invitation_id && auth.match_sessions.find(match => match.match_id === invitation_id &&
    match.candidate_id === owner && match.status === 'waiting' && match.self_accepted && !match.peer_accepted)
  const rows = []
  for (const person of auth.users) {
    const id = person.user_id
    if (mine && id !== owner) continue
    if (!mine && (id === owner || !visible(auth, id))) continue
    if (invitation_id) {
      if (!invitation || id !== invitation.owner_user_id || privacy_for(auth, id).auto_match_visible === false) continue
    } else if (!mine && (!person.discoverable || privacy_for(auth, id).discover_visible === false)) continue
    const media = person.bio_audio_id && auth.media_files.find(row => row.media_id === person.bio_audio_id && row.owner_user_id === id && row.kind === 'audio')
    const intro = person.bio_voice_removed ? null : person.voice_intro
    if (person.bio_audio_id && !media) continue
    const audio_url = media?.media_url || intro?.audio_url
    const duration_ms = media?.duration_ms || intro?.duration_ms
    if (!audio_url || !Number.isFinite(duration_ms) || duration_ms <= 0) continue
    const question_id = media?.question_id || (!media && intro?.question_id) || person.icebreaker_ids[0]
    if (!person.icebreaker_ids.includes(question_id)) continue
    const question = auth.icebreakers.find(row => row.user_id === id && row.question_id === question_id && row.text.trim())
    if (!question) continue
    const event_ids = privacy_for(auth, id).event_visible === false ? [] : auth.memberships.filter(row => row.user_id === id && row.status === 'joined').map(row => row.event_id)
    const row = { user_id: id, question_id, question_text: question.text, audio_id: media?.media_id || intro.audio_id || audio_url, audio_url, duration_ms,
      published_at: published_time(auth, person), song: auth.songs.find(song => song.song_id === person.song_id) || null, university: person.university, event_ids }
    rows.push(row)
  }
  if (mine) return rows
  return order_discovery(auth, rows)
}

export function event_voice_feed(event_id, store = use_app_store()) {
  return voice_feed(store.data, store.clock_ms).filter(row => row.event_ids.includes(event_id))
}

// 只认可当前账号在该活动中可见的真实参与者，旧链接也需重新核验。
export function event_participant_profile(store, event_id, user_id) {
  if (!event_id || !store.data.events.some(event => event.event_id === event_id)) return null
  return store.event_participants(event_id).find(person => person.user_id === user_id) || null
}

export function participant_has_no_intro(person) {
  // 媒体记录或文件损坏仍属于已发布，不用播放失败来解除收听要求。
  return !!person && !person.bio_audio_id && (person.bio_voice_removed === true || !person.voice_intro)
}

export function event_introduction_blocker(store, event_id, user_id, now = store.clock_ms) {
  if (!event_id) return ''
  const blocker = event_reply_blocker(store.data, event_id, user_id, now)
  if (blocker) return blocker
  if (!store.my_voice_intro) return 'Add your own voice introduction before replying.'
  if (store.profile_is_unlocked(user_id)) return ''
  if (participant_has_no_intro(event_participant_profile(store, event_id, user_id))) return ''
  return 'Listen to their voice intro before replying.'
}

export function event_reply_blocker(data, event_id, target, now = Date.now()) {
  if (!event_id) return ''
  const blocker = event_join_blocker(data, event_id, now, { for_reply: true })
  if (blocker) return blocker
  if (!joined(data, event_id, target) || !visible(data, target) || privacy_for(data, target).event_visible === false) return 'This participant is unavailable.'
  return ''
}
