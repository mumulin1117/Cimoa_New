import { event_reply_blocker, participant_has_no_intro } from '../stores/voiceFeed.js'
import { can_reply_to_profile } from './voiceListening.js'

// 人物卡和他人主页共用打招呼入口；已有关系沿用 Store 提供的实际去向。
export function profile_greeting_action(store, context, voice, event_id = '') {
  const primary = context.primary
  if (primary?.disabled) return primary
  if (context.error || primary?.error || !primary?.destination) {
    return { error: context.error || primary?.error || 'This profile is unavailable.' }
  }
  if (primary.kind === 'introduction' && event_id && participant_has_no_intro(context.user)) {
    const blocker = event_reply_blocker(store.data, event_id, context.user.user_id, store.clock_ms)
    const event_query = 'event_id=' + encodeURIComponent(event_id)
    if (blocker === 'Join event to reply') return { label: 'Join the event to say hi', destination: '/pages/events/detail?' + event_query }
    if (blocker) return { disabled: true, label: blocker }
    if (!context.questions.some(question => question.text.trim())) return { disabled: true, label: 'No icebreaker questions are available.' }
    if (!store.my_voice_intro) return { destination: '/pages/profile/voice-intro' }
    return { ...primary, destination: primary.destination + '&' + event_query }
  }
  if (primary.kind === 'introduction' && !can_reply_to_profile(context.user.user_id, store)) {
    if (!store.profile_is_unlocked(context.user.user_id)) {
      if (!voice) return { notice: 'No introduction yet.' }
      return { notice: 'Take a moment to listen, then decide.' }
    }
    return { destination: '/pages/profile/voice-intro' }
  }
  return primary
}

export function discover_destination(store, kind, id) {
  if (store.hydration_status !== 'ready') throw new Error('Your information is unavailable. Please try again.')
  if (!store.session.is_authenticated) throw new Error('Your session has expired. Please sign in again.')
  if (kind === 'profile') return '/pages/profile/index'
  if (kind === 'preferences') return '/pages/auto-match/preferences'
  if (kind === 'primary') {
    const context = store.introduction_context(id)
    if (context.error || context.primary?.error || !context.primary?.destination) throw new Error(context.error || context.primary?.error || 'This profile is no longer available.')
    return context.primary.destination
  }
  if (kind === 'chat') {
    if (!id || !store.user_by_id(id)) throw new Error('This profile is no longer available.')
    const conversation = store.current_conversations.find((row) => row.participant_id === id)
    if (!conversation || !store.can_chat(id)) throw new Error('This conversation is no longer available.')
    return `/pages/messages/chat?conversation_id=${encodeURIComponent(conversation.conversation_id)}`
  }
  if (kind === 'icebreaker') {
    if (!id || !store.user_by_id(id)) throw new Error('This profile is no longer available.')
    const blocker = store.introduction_blocker(id)
    if (blocker) throw new Error(blocker)
    return `/pages/discover/icebreaker/select?user_id=${encodeURIComponent(id)}`
  }
  if (!id || !store.discover_people.some((person) => person.user_id === id)) throw new Error('This profile is no longer available.')
  if (kind === 'detail') return `/pages/discover/profile?user_id=${encodeURIComponent(id)}`
  throw new Error('This page is unavailable.')
}

// Remove individual guards only after the corresponding Stage 5 page is restored.
export const DISCOVER_DEFERRED_ROUTES = Object.freeze([
])
export function require_discover_destination_ready(url) {
  if (DISCOVER_DEFERRED_ROUTES.includes(url.split('?')[0])) throw new Error('This page is currently unavailable. Your requests and coins have not changed.')
  return url
}
