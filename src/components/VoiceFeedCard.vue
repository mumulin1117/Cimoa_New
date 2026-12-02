<script setup>
import { computed, ref } from 'vue'
import { use_app_store } from '@/stores/store.js'
import { event_reply_blocker } from '@/stores/voiceFeed.js'
import { can_reply, has_listened, listened_seconds, reveal_progress } from '@/utils/voiceListening.js'
import UserAvatar from './UserAvatar.vue'
import RequestAudioPlayer from './RequestAudioPlayer.vue'
import CampusAlbum from './CampusAlbum.vue'

const props = defineProps({ entry: { type: Object, required: true }, eventId: String, autoplay: Boolean, nextPerson: Boolean, photosOnly: Boolean })
const emit = defineEmits(['navigate', 'join', 'attempted', 'next'])
const store = use_app_store()
const player = ref(null)
const seconds = ref(0)
const cue = ref(false)
const user = computed(() => store.user_by_id(props.entry.user_id))
const primary = computed(() => store.introduction_context(props.entry.user_id).primary)
const event = computed(() => props.eventId && store.event_by_id(props.eventId))
const progress = computed(() => has_listened(props.entry.user_id, props.entry.question_id, props.entry.audio_id, store) ? 1 : reveal_progress(Math.max(seconds.value, listened_seconds(props.entry.user_id, props.entry.question_id, props.entry.audio_id, store)), props.entry.duration_ms))
const heard = computed(() => can_reply(props.entry.user_id, props.entry.question_id, props.entry.audio_id, store))
const event_error = computed(() => props.eventId && event_reply_blocker(store.data, props.eventId, props.entry.user_id, store.clock_ms))
const disabled = computed(() => !!event_error.value || !primary.value?.destination || primary.value.disabled)
function act() {
  store.tick()
  if (disabled.value) return
  if (primary.value.kind !== 'introduction') { emit('navigate', primary.value.destination); return }
  if (!heard.value) {
    if (has_listened(props.entry.user_id, props.entry.question_id, props.entry.audio_id, store)) emit('navigate', '/pages/profile/voice-intro')
    else player.value?.play()
    return
  }
  const query = new URLSearchParams({ user_id: props.entry.user_id, question_id: props.entry.question_id })
  if (props.eventId) query.set('event_id', props.eventId)
  emit('navigate', '/pages/discover/icebreaker/voice?' + query)
}
function profile() {
  emit('navigate', '/pages/discover/profile?user_id=' + encodeURIComponent(props.entry.user_id))
}
</script>
<template>
  <view v-if="user" class="voice-card" :class="{ compact: eventId, cue, photos: photosOnly }">
    <view class="person">
      <view class="avatar"><UserAvatar :src="user.avatar_url" :name="user.user_name" /></view>
      <view class="identity"><text class="name">{{ user.user_name }}</text><text class="meta">{{ [user.age, user.university, !eventId && user.major].filter(Boolean).join(' · ') }}</text></view>
    </view>
    <text v-if="!eventId" class="question">{{ entry.question_text }}</text>
    <RequestAudioPlayer ref="player" feed :src="entry.audio_url" :duration="entry.duration_ms" :entry="entry" :autoplay="autoplay" @progress="seconds = $event.seconds" @attempted="blocked => { cue = blocked; emit('attempted') }" @played="cue = false" />
    <template v-if="!eventId">
      <CampusAlbum class="album" :user-id="entry.user_id" :name="user.user_name" :progress="progress" :photos-mode="photosOnly" />
      <text v-if="entry.song" class="song">♪ {{ entry.song.title }} · {{ entry.song.artist }}</text>
    </template>
    <view v-if="!eventId || event?.joined" class="reply" role="button" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" :style="{ opacity: primary?.kind === 'introduction' ? 0.55 + 0.45 * progress : 1 }" data-interaction="voice.card.primary" @click="act" @keydown.enter="act">{{ primary?.label || 'Say hi' }}</view>
    <view v-if="!eventId" class="profile" role="button" tabindex="0" data-interaction="voice.card.profile" @click="profile" @keydown.enter="profile">View profile</view>
    <view v-if="nextPerson" class="next" role="button" tabindex="0" data-interaction="discover.person.next" @click="$emit('next')" @keydown.enter="$emit('next')">Meet the next person →</view>
  </view>
</template>
<style scoped>
.reply[data-touch-state='pressed'], .reply[data-touch-state='held'], .profile[data-touch-state='pressed'], .next[data-touch-state='pressed'] { opacity: 0.8; transform: none; transition: opacity 100ms ease; }
.compact :deep(.request-audio-play) { padding: 8rpx; background-clip: content-box; }
.voice-card { padding: 32rpx; border-radius: 32rpx; background: var(--cimoa-surface-card); box-shadow: var(--cimoa-shadow-card); }
.person { display: flex; align-items: center; gap: 24rpx; }
.avatar { width: 112rpx; height: 112rpx; border-radius: 50%; overflow: hidden; flex: none; }
.identity { min-width: 0; }
.name { display: block; font-size: 40rpx; font-weight: 700; line-height: 1.2; }
.meta {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 28rpx;
  color: var(--cimoa-text-secondary);
}
.question { display: block; margin: 24rpx 0 16rpx; font-size: 36rpx; font-weight: 700; line-height: 1.2; }
.album { margin: 24rpx -32rpx 0; }
.song { display: block; margin-top: 16rpx; font-size: 28rpx; color: var(--cimoa-text-secondary); }
.reply, .profile, .next { display: grid; align-items: center; min-height: 88rpx; font-size: 28rpx; font-weight: 600; }
.reply {
  justify-items: center;
  height: 100rpx;
  margin-top: 24rpx;
  border-radius: 100rpx;
  background: var(--cimoa-gradient-primary);
  color: var(--cimoa-text-inverse);
  font-size: 34rpx;
  transition: opacity 600ms ease;
}
.reply[aria-disabled='true'] { background: var(--cimoa-surface-tinted); color: var(--cimoa-text-secondary); }
.profile { margin-top: 24rpx; text-align: center; color: var(--cimoa-text-link); }
.next { margin-top: 16rpx; text-align: right; color: var(--cimoa-text-secondary); }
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
  .cue :deep(.request-audio-play) { animation: none; }
}
</style>
