<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { onHide } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { event_reply_blocker } from '@/stores/voiceFeed.js'
import { profile_reveal_progress, photo_reveal_style } from '@/utils/voiceListening.js'
import { profile_greeting_action } from '@/utils/discoverNavigation.js'
import { bind_card_pointer_events, create_pointer_gesture } from '@/utils/discoverSwipe.js'
import { show_toast, toast } from '@/utils/toast.js'
import SourceIcon from './SourceIcon.vue'
import UserAvatar from './UserAvatar.vue'
import RequestAudioPlayer from './RequestAudioPlayer.vue'
import CampusAlbum from './CampusAlbum.vue'

const props = defineProps({ entry: { type: Object, required: true }, eventId: String, autoplay: Boolean, nextPerson: Boolean })
const emit = defineEmits(['navigate', 'join', 'attempted', 'next'])
const store = use_app_store()
const player = ref(null)
const seconds = ref(0)
const cue = ref(false)
const user = computed(() => store.user_by_id(props.entry.user_id))
const contact = computed(() => store.introduction_context(props.entry.user_id))
const primary = computed(() => contact.value.primary)
const event = computed(() => props.eventId && store.event_by_id(props.eventId))
const progress = computed(() => profile_reveal_progress(props.entry.user_id, props.entry, seconds.value, store))
const event_error = computed(() => props.eventId && event_reply_blocker(store.data, props.eventId, props.entry.user_id, store.clock_ms))
const disabled = computed(() => {
  if (!props.eventId) return !primary.value || !!primary.value.disabled
  return !!event_error.value || !primary.value?.destination || !!primary.value.disabled
})
const card = ref(null)
let notice_id = null
function dismiss_notice() {
  if (notice_id) toast.dismiss(notice_id)
  notice_id = null
}
onHide(dismiss_notice)
onUnmounted(dismiss_notice)

watch(card, (node, previous, cleanup) => {
  const element = node?.$el || node
  if (props.eventId || !element?.addEventListener) return
  // 只观察手势，不拦截相册横滑或页面滚动；普通点按才打开资料。
  const gesture = create_pointer_gesture({ element: () => element, capture: false, prevent_move: false })
  const unbind = bind_card_pointer_events(element, gesture)
  const open_from_card = event => {
    if (!gesture.can_click() || event.defaultPrevented) return
    const target = event.target.nodeType === 1 ? event.target : event.target.parentElement
    if (target?.closest('[role="button"], [role="slider"], .uni-swiper-dot, .uni-swiper-navigation')) return
    profile()
  }
  element.addEventListener('click', open_from_card)
  cleanup(() => {
    gesture.cancel()
    unbind()
    element.removeEventListener('click', open_from_card)
  })
}, { flush: 'post' })
function act() {
  store.tick()
  if (disabled.value) return
  const action = profile_greeting_action(store, contact.value, props.entry)
  if (action.notice) {
    if (props.eventId) player.value?.play()
    else notice_id = show_toast(action.notice)
    return
  }
  if (action.error) {
    notice_id = show_toast(action.error, { tone: 'error' })
    return
  }
  if (!props.eventId || action.kind !== 'introduction') {
    emit('navigate', action.destination)
    return
  }
  const query = new URLSearchParams({ user_id: props.entry.user_id, question_id: props.entry.question_id })
  query.set('event_id', props.eventId)
  emit('navigate', '/pages/discover/icebreaker/voice?' + query)
}
function profile() {
  emit('navigate', '/pages/discover/profile?user_id=' + encodeURIComponent(props.entry.user_id))
}
</script>
<template>
  <view v-if="user" ref="card" class="voice-card" :class="{ compact: eventId, cue }">
    <view class="person">
      <view class="avatar"><UserAvatar class="card-avatar" :style="eventId ? undefined : photo_reveal_style(progress)" :src="user.avatar_url" :name="user.user_name" /></view>
      <view class="identity"><text class="name">{{ user.user_name }}</text><text class="meta">{{ [user.age, user.university, !eventId && user.major].filter(Boolean).join(' · ') }}</text></view>
      <view v-if="!eventId" class="greeting" role="button" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled"
        :aria-label="primary?.label || 'Say hi'" :title="primary?.label || 'Say hi'" data-interaction="voice.card.primary"
        @click.stop="act" @keydown.enter.stop.prevent="act" @keydown.space.stop.prevent="act">
        <view class="greeting-icon" :style="{ opacity: primary?.kind === 'introduction' ? 0.55 + 0.45 * progress : 1 }">
          <SourceIcon :name="disabled ? 'clock' : 'message'" />
        </view>
      </view>
    </view>
    <text v-if="!eventId" class="question">{{ entry.question_text }}</text>
    <RequestAudioPlayer ref="player" feed :src="entry.audio_url" :duration="entry.duration_ms" :entry="entry" :autoplay="autoplay" @progress="seconds = $event.seconds" @attempted="blocked => { cue = blocked; emit('attempted') }" @played="cue = false" />
    <template v-if="!eventId">
      <CampusAlbum class="album" :user-id="entry.user_id" :name="user.user_name" :progress="progress" />
      <text v-if="entry.song" class="song">♪ {{ entry.song.title }} · {{ entry.song.artist }}</text>
    </template>
    <view v-if="eventId && event?.joined" class="reply" role="button" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :style="{ opacity: primary?.kind === 'introduction' ? 0.55 + 0.45 * progress : 1 }" data-interaction="voice.card.primary" @click="act" @keydown.enter="act">{{ primary?.label || 'Say hi' }}</view>
    <view v-if="!eventId" class="card-action profile" role="button" tabindex="0" data-interaction="voice.card.profile"
      @click.stop="profile" @keydown.enter.stop.prevent="profile" @keydown.space.stop.prevent="profile">View Profile</view>
    <view v-if="nextPerson" class="card-action next" role="button" tabindex="0" data-interaction="discover.person.next"
      @click.stop="$emit('next')" @keydown.enter.stop.prevent="$emit('next')" @keydown.space.stop.prevent="$emit('next')">
      <text>Meet Next</text><SourceIcon class="next-arrow" name="arrow-right" />
    </view>
  </view>
</template>
<style scoped>
.reply[data-touch-state='pressed'], .reply[data-touch-state='held'], .card-action[data-touch-state='pressed'], .greeting[data-touch-state='pressed'] { opacity: 0.8; transform: none; transition: opacity 100ms ease; }
.compact :deep(.request-audio-play) { padding: 8rpx; background-clip: content-box; }
.voice-card { padding: 32rpx; border-radius: 32rpx; background: var(--cimoa-surface-card); box-shadow: var(--cimoa-shadow-card); }
.voice-card:not(.compact) { padding-bottom: 16rpx; cursor: pointer; }
.person { display: flex; align-items: center; gap: 24rpx; }
.avatar { width: 112rpx; height: 112rpx; border-radius: 50%; overflow: hidden; flex: none; }
.card-avatar { transition: filter 600ms ease, opacity 600ms ease; }
.voice-card:not(.compact) .avatar {
  isolation: isolate;
  -webkit-clip-path: circle(50%);
  clip-path: circle(50%);
}
.identity { flex: 1; min-width: 0; }
.greeting {
  display: grid;
  place-items: center;
  flex: none;
  width: 88rpx;
  height: 88rpx;
  min-width: var(--app-touch-target);
  min-height: var(--app-touch-target);
  border-radius: 50%;
  cursor: pointer;
}
.greeting, .profile { background: var(--cimoa-gradient-primary); color: var(--cimoa-text-inverse); }
.greeting[aria-disabled='true'] { background: var(--cimoa-surface-tinted); color: var(--cimoa-text-secondary); cursor: default; }
.greeting-icon { width: 44rpx; height: 44rpx; transition: opacity 600ms ease; }
.name { display: block; overflow-wrap: anywhere; font-size: 40rpx; font-weight: 700; line-height: 1.2; }
.meta {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 28rpx;
  color: var(--cimoa-text-secondary);
}
.question {
  display: block;
  margin: 24rpx 0 16rpx;
  color: var(--cimoa-text-profile-bio);
  font-size: 33rpx;
  font-weight: 700;
  line-height: 1.2;
}
.album { margin: 24rpx 0 0; clip-path: inset(0 round 32rpx); }
.song { display: block; margin-top: 16rpx; font-size: 28rpx; color: var(--cimoa-text-secondary); }
.card-action {
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 100rpx;
  font-weight: 600;
  cursor: pointer;
}
.profile { min-height: 100rpx; margin-top: 24rpx; font-size: 34rpx; }
.next {
  min-height: var(--app-touch-target);
  margin-top: 8rpx;
  gap: 12rpx;
  font-size: 28rpx;
  line-height: 1.3;
  color: var(--cimoa-text-secondary);
}
.next .next-arrow { flex: none; width: 32rpx; height: 32rpx; }
.next:focus-visible { outline: 3rpx solid var(--cimoa-text-link); outline-offset: -3rpx; }
.compact {
  display: flex;
  align-items: center;
  gap: 16rpx;
  height: 112rpx;
  padding: 0;
  border-radius: 0;
  border-bottom: 1px solid var(--cimoa-surface-border);
  box-shadow: none;
}
.compact .person { flex: 1; min-width: 0; }
.compact .avatar { width: 88rpx; height: 88rpx; }
.compact .name { font-size: 34rpx; font-weight: 600; }
.compact .reply {
  display: grid;
  place-items: center;
  font-weight: 600;
  transition: opacity 600ms ease;
  margin: 0;
  min-width: 88rpx;
  height: 88rpx;
  background: none;
  color: var(--cimoa-text-link);
  font-size: 28rpx;
}
.compact :deep(.request-audio-wave) { display: none; }
.compact :deep(.request-audio-row) { margin: 0; }
.cue { outline: 3rpx solid var(--cimoa-text-link); }
.cue :deep(.request-audio-play) { animation: play-cue 1s ease-in-out 3; }
@keyframes play-cue {
  50% { opacity: 0.55; }
}
@media (prefers-reduced-motion: reduce) {
  .card-avatar, .greeting-icon { transition: none; }
  .cue :deep(.request-audio-play) { animation: none; }
}
</style>
