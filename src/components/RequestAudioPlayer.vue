<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import { create_audio_playback } from '@/utils/audioPlayback.js'
import { bind_card_pointer_events, create_pointer_gesture } from '@/utils/discoverSwipe.js'
import { can_reply, has_listened, listened_seconds, reveal_progress } from '@/utils/voiceListening.js'
import { use_app_store } from '@/stores/store.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import IcebreakerIcon from './IcebreakerIcon.vue'
import BrandProgressMark from './BrandProgressMark.vue'
const props = defineProps({ src: String, duration: Number, feed: Boolean, entry: Object, autoplay: Boolean, caption: String })
const emit = defineEmits(['progress', 'failure', 'attempted', 'played'])
const store = use_app_store()
const receipt_write = use_write_loading()
let base_seconds = 0, last_saved_seconds = 0
async function track_listen() {
  const row = props.entry
  if (!row || !audio || receipt_write.is_loading.value || has_listened(row.user_id, row.question_id, row.audio_id, store)) return
  const duration = props.duration / 1000
  const seconds = Math.min(duration, base_seconds + audio.listened_seconds)
  if (seconds - last_saved_seconds < 1 && !can_reply(row.user_id, row.question_id, row.audio_id, store, { seconds, duration })) return
  const context = store.auth_context
  const current = token
  const key = JSON.stringify([context, row.user_id, row.question_id, row.audio_id])
  const result = await receipt_write.run_with_loading(() => store.remember_voice_listen(key, context, { seconds, duration }))
  if (current !== token || context !== store.auth_context) return
  if (!result.success) {
    if (result.reason !== 'cancelled') error.value = result.message
    return
  }
  last_saved_seconds = seconds
  if (has_listened(row.user_id, row.question_id, row.audio_id, store)) {
    emit('progress', { seconds, duration })
  } else if (audio && reveal_progress(base_seconds + audio.listened_seconds, props.duration) === 1) {
    // 播放可能在上一次进度写入期间结束，补存最终回执。
    track_listen()
  }
}
const peaks = ref([])
const playing = ref(false), pending = ref(false), error = ref(''), current_time = ref(0)
watch(error, value => emit('failure', !!value), { flush: 'sync' })
const waveform = ref(null), seek_position = ref(null)
const display_time = computed(() => seek_position.value ?? current_time.value)
const bars = [8,14,22,12,26,16,20,10,24,14,18,8,22,12,16,10,20,14]
const label = computed(() => {
  const duration = (props.duration || 0) / 1000
  const seconds = props.feed ? Math.round(duration) : Math.ceil(duration)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})
let audio, token = 0, page_visible = true, suspended = false, unbind_seek
const dispose = () => { token++; seek_gesture.cancel(); audio?.destroy(); audio = null; playing.value = false; pending.value = false; current_time.value = 0; seek_position.value = null; peaks.value = [] }
const prepare = async () => {
  if (audio || pending.value) return
  base_seconds = props.entry ? listened_seconds(props.entry.user_id, props.entry.question_id, props.entry.audio_id, store) : 0
  last_saved_seconds = base_seconds
  const current = ++token; pending.value = true; error.value = ''
  try {
    const player = await create_audio_playback(props.src, { play: () => { if (current === token) { playing.value = true; emit('played') } }, pause: () => { if (current === token) playing.value = false }, ended: () => { if (current === token) { playing.value = false; current_time.value = 0; track_listen() } }, time: seconds => {
      if (current !== token) return
      current_time.value = seconds
      const heard = base_seconds + (audio?.listened_seconds || 0)
      // 最后一帧由回执写入成功后发布，照片清晰时即可打招呼。
      if (!props.entry || reveal_progress(heard, props.duration) < 1 || has_listened(props.entry.user_id, props.entry.question_id, props.entry.audio_id, store)) {
        emit('progress', { seconds: heard, duration: props.duration / 1000 })
      }
      if (playing.value) track_listen()
    }, error: message => { if (current === token) { playing.value = false; pending.value = false; error.value = message } } })
    if (current !== token) { player.destroy(); return }
    audio = player
    if (props.feed) player.waveform().then(values => { if (current === token) peaks.value = values }).catch(() => { /* 无法解码波形时仍可用原音轨播放。 */ })
  } catch (cause) { if (current === token) error.value = cause.message }
  finally { if (current === token) pending.value = false }
}
const toggle = async () => {
  if (pending.value || !page_visible || suspended) return
  if (error.value) dispose()
  if (!audio) { await prepare(); if (!audio) return }
  if (playing.value) { audio.pause(); return }
  const current = token; pending.value = true; error.value = ''
  try { if (props.feed) uni.$emit('cimoa:voice-play', audio); await audio.play() } catch (cause) { if (current === token) { playing.value = false; error.value = cause.message } }
  finally { if (current === token) pending.value = false }
}
defineExpose({ play: async () => { if (!playing.value) await toggle() } })
let trying_autoplay = false
watch([() => props.autoplay, pending, error], async ([wanted, waiting]) => {
  if ((!audio && !error.value) || !wanted || waiting || trying_autoplay || !page_visible || suspended) return
  trying_autoplay = true
  let blocked = true
  try {
    if (audio && !error.value) {
      uni.$emit('cimoa:voice-play', audio)
      await audio.play()
      blocked = false
    }
  } catch { /* 系统要求用户点按时保留可播放的原音轨。 */ }
  finally { emit('attempted', blocked); trying_autoplay = false }
}, { immediate: true, flush: 'post' })
const can_seek = () => page_visible && !suspended && !pending.value && audio && Number.isFinite(audio.duration) && audio.duration > 0
const seek_at = event => {
  if (!can_seek()) return null
  const rect = (waveform.value?.$el || waveform.value)?.getBoundingClientRect?.()
  return rect?.width > 0 && Number.isFinite(event.clientX) ? Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) * audio.duration : null
}
const preview_seek = event => { seek_position.value = seek_at(event) }
const seek_gesture = create_pointer_gesture({
  element: () => waveform.value?.$el || waveform.value,
  can_start: can_seek,
  capture: 'horizontal',
  cancel_vertical: true,
  start: preview_seek,
  move: preview_seek,
  end: event => { const seconds = seek_at(event); seek_position.value = null; if (seconds !== null) audio.seek(seconds) },
  cancel: () => { seek_position.value = null },
})
const seek_by = delta => { if (can_seek()) audio.seek(Math.max(0, Math.min(audio.duration, current_time.value + delta))) }
watch(waveform, () => {
  seek_gesture.cancel(); unbind_seek?.()
  if (props.feed) return
  unbind_seek = bind_card_pointer_events(waveform.value?.$el || waveform.value, {
    ...seek_gesture,
    suspend: () => { suspended = true; dispose() },
    resume: () => { suspended = false; if (page_visible) prepare() },
  })
}, { flush: 'post' })
watch(() => props.src, () => { dispose(); if (page_visible && !suspended) prepare() }, { immediate: true })
const pause_other = player => { if (audio && audio !== player) audio.pause() }
function visibility_changed() {
  if (document.hidden) { suspended = true; dispose(); return }
  suspended = false
  if (page_visible) prepare()
}
if (props.feed) {
  uni.$on('cimoa:voice-play', pause_other)
  globalThis.document?.addEventListener('visibilitychange', visibility_changed)
}
onShow(() => { page_visible = true; suspended = false; prepare() })
onHide(() => { page_visible = false; dispose() })
onUnmounted(() => { page_visible = false; dispose(); unbind_seek?.(); if (props.feed) { uni.$off('cimoa:voice-play', pause_other); globalThis.document?.removeEventListener('visibilitychange', visibility_changed) } })
</script>
<template>
  <view v-if="feed" class="request-audio" :class="{ captioned: caption }">
    <view class="request-audio-row">
      <view class="request-audio-play" role="button" tabindex="0" :aria-disabled="pending" :aria-label="error ? 'Retry' : playing ? 'Pause voice introduction' : 'Play voice introduction'" data-interaction="voice.feed.play" @click.stop="toggle" @keydown.enter.stop="toggle">
        <view v-if="pending" class="audio-skeleton" aria-label="Loading…"><view /><view /><view /></view><IcebreakerIcon v-else :name="playing ? 'pause' : 'play'" />
      </view>
      <text v-if="caption" class="intro-question" :title="caption">{{ caption }}</text>
      <view v-if="peaks.length" class="request-audio-wave feed-wave" aria-hidden="true"><view v-for="(peak, i) in peaks" :key="i" :style="{ height: (3 + peak * 45) + 'rpx' }" :class="{ played: current_time > i / peaks.length * duration / 1000 }" /></view>
      <text v-else-if="pending" class="wave-loading">Loading…</text>
      <view v-if="receipt_write.is_loading.value" class="listen-saving" role="status" aria-label="Updating introduction…"><BrandProgressMark /></view><text class="request-audio-duration">{{ label }}</text>
    </view>
    <view v-if="error" class="request-audio-error" role="alert">Couldn't load this introduction <text role="button" tabindex="0" data-interaction="voice.feed.retry" @click.stop="toggle" @keydown.enter.stop="toggle">Retry</text></view>
  </view>
  <view v-else class="request-audio">
    <view class="request-audio-row"><view class="request-audio-play" role="button" tabindex="0" :aria-label="pending ? 'Loading voice introduction' : playing ? 'Pause voice introduction' : 'Play voice introduction'" :aria-disabled="pending" :aria-busy="pending" data-interaction="reqReceived.togglePlay.click.1" @click="toggle" @keydown.enter="toggle"><view v-if="pending" class="request-audio-loading"><BrandProgressMark /></view><svg v-else-if="!playing" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M7.5 5 18.5 12 7.5 19z" /></svg><view v-else class="request-audio-pause"><view /><view /></view></view><view ref="waveform" class="request-audio-wave" role="slider" tabindex="0" aria-label="Voice introduction progress" :aria-disabled="pending || !audio" :aria-valuemin="0" :aria-valuemax="Math.ceil((duration || 0) / 1000)" :aria-valuenow="Math.floor(display_time)" data-interaction="reqReceived.seekLiam.click.1" @keydown.left.prevent="seek_by(-5)" @keydown.right.prevent="seek_by(5)"><view v-for="(height,index) in bars" :key="index" :style="{ height: `${height * 750 / 393}rpx` }" :class="{ played: display_time > 0 && index / bars.length < display_time / (duration / 1000) }" /></view><text class="request-audio-duration">{{ pending ? '…' : label }}</text></view>
    <view v-if="receipt_write.is_loading.value" class="listen-saving" role="status" aria-label="Updating introduction…"><BrandProgressMark /></view>
    <text v-if="error" class="request-audio-error" role="alert">{{ error }}</text>
  </view>
</template>
<style scoped>
.request-audio-error [role='button'] { min-width: var(--app-touch-target); min-height: var(--app-touch-target); display: inline-flex; align-items: center; }
.request-audio-play svg { transition: opacity 200ms ease; }
.audio-skeleton { display: flex; align-items: center; gap: 6rpx; height: 48rpx; }
.audio-skeleton > view { width: 8rpx; height: 36rpx; border-radius: 4rpx; background: var(--cimoa-surface-skeleton); }
.listen-saving { width: 24rpx; height: 24rpx; }
.request-audio-row { min-height: 96rpx; }
.feed-wave { cursor: default; }
.request-audio-play > :deep(svg) { width: 42rpx; height: 42rpx; }
.request-audio-error [role='button'] { display: inline-block; padding: 18rpx; color: var(--cimoa-text-link); }
.request-audio-row { display: flex; align-items: center; gap: 26.718rpx; margin-top: 22.901rpx; }
.request-audio-play {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  color: var(--cimoa-text-inverse);
  background: var(--cimoa-gradient-connection-voice);
  cursor: pointer;
}
.request-audio-play svg { width: 38.168rpx; height: 38.168rpx; }
.request-audio-loading { width: 53.435rpx; height: 53.435rpx; padding: 5.725rpx; border-radius: 50%; background: var(--cimoa-surface-card); }
.request-audio-pause { display: flex; gap: 5.725rpx; }
.request-audio-pause > view { width: 7.634rpx; height: 26.718rpx; border-radius: 3.817rpx; background: var(--cimoa-text-inverse); }
.request-audio-wave {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 3.817rpx;
  height: 45.802rpx;
  cursor: pointer;
  touch-action: pan-y;
}
.request-audio-wave > view { flex: 1; border-radius: 3.817rpx; background: var(--cimoa-surface-connection-wave); }
.request-audio-wave > view.played { background: var(--cimoa-gradient-primary); }
.request-audio-duration { flex: none; color: var(--cimoa-text-connection-audio); font-size: 28.626rpx; font-variant-numeric: tabular-nums; }
.request-audio-error { display: block; margin-top: 15.267rpx; color: var(--cimoa-status-danger); font-size: 27.672rpx; line-height: 1.4; }
.captioned .request-audio-row {
  display: grid;
  grid-template-columns: var(--app-touch-target) minmax(0, 1fr) auto;
  grid-template-areas: "play caption duration" "play wave saving";
  align-content: center;
  gap: 0 12rpx;
  margin: 0;
  min-height: var(--app-touch-target);
}
.captioned .intro-question {
  grid-area: caption;
  align-self: end;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 1.25;
}
.captioned .request-audio-play {
  grid-area: play;
  width: var(--app-touch-target);
  height: var(--app-touch-target);
  box-sizing: border-box;
  padding: 12rpx;
  background-clip: content-box;
}
.captioned .request-audio-play svg { width: 28rpx; height: 28rpx; }
.captioned .feed-wave, .captioned .wave-loading { grid-area: wave; align-self: start; }
.captioned .feed-wave {
  min-width: 0;
  min-height: 0;
  height: 32rpx;
  gap: 2rpx;
  padding: 0 6rpx;
  box-sizing: border-box;
}
.captioned .feed-wave > view { min-width: 0; max-height: 26rpx; }
.captioned .feed-wave > .played { background: var(--cimoa-gradient-profile-voice-played); }
.captioned .request-audio-duration { grid-area: duration; align-self: end; white-space: nowrap; }
.captioned .listen-saving { grid-area: saving; justify-self: end; }
.captioned .wave-loading, .captioned .request-audio-duration {
  font-size: 24rpx;
  line-height: 1.3;
  color: var(--cimoa-text-profile-song-artist);
}
</style>
