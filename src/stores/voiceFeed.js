import { use_app_store } from './store.js'
import { authenticated, owner_id, visible, privacy_for, joined } from './selectors.js'
import { event_join_blocker } from './eventSelectors.js'

export function voice_feed(auth, now = Date.now(), { mine = false } = {}) {
  if (!authenticated(auth, now)) return []
  const owner = owner_id(auth)
  const me = auth.users.find(person => person.user_id === owner)
  if (!me) return []
  const shared_events = new Set(auth.memberships.filter(row => row.user_id === owner && row.status === 'joined').map(row => row.event_id))
  const ranked = []
  for (const person of auth.users) {
    const id = person.user_id
    if (mine && id !== owner) continue
    if (!mine && (id === owner || !visible(auth, id) || !person.discoverable || privacy_for(auth, id).discover_visible === false)) continue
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
      published_at: media?.published_at || 0, song: auth.songs.find(song => song.song_id === person.song_id) || null, university: person.university, event_ids }
    ranked.push({ row, campus: !!me.university && me.university === person.university, event: event_ids.some(id => shared_events.has(id)),
      interests: me.interest_ids.filter(interest => person.interest_ids.includes(interest)).length })
  }
  ranked.sort((a, b) => b.campus - a.campus || b.event - a.event || b.interests - a.interests || a.row.user_id.localeCompare(b.row.user_id))
  return ranked.map(item => item.row)
}

export function event_voice_feed(event_id, store = use_app_store()) {
  return voice_feed(store.data, store.clock_ms).filter(row => row.event_ids.includes(event_id))
}

export function event_reply_blocker(data, event_id, target, now = Date.now()) {
  if (!event_id) return ''
  const blocker = event_join_blocker(data, event_id, now, { for_reply: true })
  if (blocker) return blocker
  if (!joined(data, event_id, target) || !visible(data, target) || privacy_for(data, target).event_visible === false) return 'This participant is unavailable.'
  return ''
}
