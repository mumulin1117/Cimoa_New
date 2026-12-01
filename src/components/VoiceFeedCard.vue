<script setup>
import { computed, ref, watch } from 'vue'
import { use_app_store } from '@/stores/store.js'
import { event_reply_blocker } from '@/stores/voiceFeed.js'
import { heard_voice, remember_voice } from '@/utils/voiceListening.js'
import UserAvatar from './UserAvatar.vue'
import RequestAudioPlayer from './RequestAudioPlayer.vue'

const props = defineProps({ entry: { type: Object, required: true }, eventId: String })
const emit = defineEmits(['navigate', 'join'])
const store = use_app_store()
const user = computed(() => store.user_by_id(props.entry.user_id))
const primary = computed(() => store.introduction_context(props.entry.user_id).primary)
const event = computed(() => props.eventId && store.event_by_id(props.eventId))
const receipt = computed(() => JSON.stringify([store.auth_context, props.entry.user_id, props.entry.question_id, props.entry.audio_id]))
const heard = ref(false)
const failed = ref(false)
watch(receipt, key => { heard.value = heard_voice(key); failed.value = false }, { immediate: true })
function progress(ratio) {
  if (ratio < 0.8 || heard.value || failed.value) return
  heard.value = true
  remember_voice(receipt.value)
}
const event_error = computed(() => props.eventId && event_reply_blocker(store.data, props.eventId, props.entry.user_id, store.clock_ms))
const join_first = computed(() => !!event.value && !event.value.joined && !store.event_join_blocker(props.eventId))
const duration = computed(() => {
  const sec = Math.round(props.entry.duration_ms / 1000)
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')
})
const label = computed(() => {
  if (props.eventId && event.value?.available_count === 0) return 'Full'
  if (join_first.value) return 'Join event to reply'
  if (primary.value?.kind !== 'introduction') return primary.value?.label
  if (heard.value) return 'Reply with your voice'
  return 'Listen first · ' + duration.value
})
const disabled = computed(() => {
  if (join_first.value) return false
  if (event_error.value || !primary.value?.destination || primary.value.disabled) return true
  return primary.value.kind === 'introduction' && (!heard.value || failed.value)
})
function act() {
  store.tick()
  if (disabled.value) return
  if (join_first.value) { emit('join'); return }
  if (primary.value.kind !== 'introduction') { emit('navigate', primary.value.destination); return }
  const query = new URLSearchParams({ user_id: props.entry.user_id, question_id: props.entry.question_id })
  if (props.eventId) query.set('event_id', props.eventId)
  emit('navigate', '/pages/discover/icebreaker/voice?' + query)
}
function profile() {
  if (user.value) emit('navigate', '/pages/discover/profile?user_id=' + encodeURIComponent(props.entry.user_id))
}
</script>

<template>
  <view v-if="user" class="voice-card" :class="{ compact: eventId }">
    <view class="person"><view class="avatar"><UserAvatar :src="user.avatar_url" :name="user.user_name" /></view><view>
      <text class="name">{{ user.user_name }}{{ user.age ? ', ' + user.age : '' }}</text>
      <text v-if="!eventId" class="meta">{{ [user.university, user.major].filter(Boolean).join(' · ') }}</text>
    </view></view>
    <text v-if="!eventId" class="question">{{ entry.question_text }}</text>
    <RequestAudioPlayer :key="receipt" feed :src="entry.audio_url" :duration="entry.duration_ms" @progress="progress" @failure="failed = $event" />
    <text v-if="!eventId && entry.song" class="song">♪ {{ entry.song.title }} · {{ entry.song.artist }}</text>
    <view v-if="label" class="reply" role="button" :tabindex="disabled ? -1 : 0" :aria-disabled="disabled" data-interaction="voice.card.primary" @click="act" @keydown.enter="act">{{ label }}</view>
    <view v-if="!eventId" class="profile" role="button" tabindex="0" data-interaction="voice.card.profile" @click="profile" @keydown.enter="profile">View profile</view>
  </view>
</template>

<style scoped>
.voice-card { margin-bottom: 24rpx; padding: 32rpx; border-radius: 44rpx; background: var(--cimoa-surface-card); box-shadow: var(--cimoa-shadow-card); }
.person { display: flex; align-items: center; gap: 20rpx; }
.avatar { width: min(92rpx, calc(100rpx * var(--app-touch-scale, 1))); height: min(92rpx, calc(100rpx * var(--app-touch-scale, 1))); border-radius: 50%; overflow: hidden; flex: none; }
.name { display: block; font-size: 36rpx; font-weight: 750; }
.meta, .song { display: block; margin-top: 8rpx; font-size: 26rpx; color: var(--cimoa-text-secondary); }
.question { display: block; margin: 26rpx 0 14rpx; font-size: 34rpx; font-weight: 700; }
.reply, .profile { display: grid; place-items: center; min-height: calc(84rpx * var(--app-touch-scale, 1)); font-weight: 700; }
.reply { margin-top: 22rpx; border-radius: 48rpx; background: var(--cimoa-gradient-primary); color: var(--cimoa-text-inverse); }
.reply[aria-disabled='true'] { background: var(--cimoa-surface-tinted); color: var(--cimoa-text-secondary); }
.profile { color: var(--cimoa-text-link); }
.compact { padding: 24rpx; }
</style>
