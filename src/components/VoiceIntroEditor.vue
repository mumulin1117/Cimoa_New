<script setup>
import { computed, ref, watch } from 'vue'
import { use_app_store } from '@/stores/store.js'
import { voice_feed } from '@/stores/voiceFeed.js'
import { use_event_media, persist_recording } from '@/composables/useEventMedia.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import RequestAudioPlayer from './RequestAudioPlayer.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import EventActionLoading from './EventActionLoading.vue'
import SourceIcon from './SourceIcon.vue'

const props = defineProps({ questions: Array, accountId: String })
const store = use_app_store()
const intro = computed(() => voice_feed(store.data, store.clock_ms, { mine: true })[0])
const options = computed(() => props.questions || store.questions_for_user(store.session.current_user_id).map(row => row.text))
const selected = ref('')
const error = ref('')
const editing = ref(false)
const deleting = ref(false)
const { draft, recording, busy, seconds, clear, start, stop } = use_event_media(error, { max_duration_ms: 30000 })
const { is_loading, run_with_loading } = use_write_loading()
watch(options, list => {
  if (!list.includes(selected.value)) { clear(); selected.value = list.includes(intro.value?.question_text) ? intro.value.question_text : list[0] || '' }
}, { immediate: true })
watch(() => store.auth_context, () => { clear(); editing.value = false; deleting.value = false })
function choose(text) {
  if (busy.value || recording.value || is_loading.value) return
  if (selected.value !== text) clear()
  selected.value = text
}
async function publish() {
  if (!draft.value || !options.value.includes(selected.value) || is_loading.value) return
  const result = await run_with_loading(async scope => {
    if (props.questions) {
      const prepared = await store.save_onboarding_step('ice', { questions: [...options.value] }, props.accountId, scope)
      if (!prepared.success) return prepared
    }
    const question = store.questions_for_user(store.session.current_user_id).find(row => row.text === selected.value)
    if (!question) return { success: false, message: 'Select one of your current questions.' }
    const saved = await persist_recording(store, draft.value, scope)
    if (!saved.success) return saved
    const published = await store.save_my_voice_intro({ audio_id: saved.data.media_id, question_id: question.question_id }, scope)
    if (!published.success) await store.discard_media(saved.data.media_id)
    return published
  })
  if (result.success) { clear(); editing.value = false; error.value = '' }
  else if (result.message) error.value = result.message
}
async function remove() {
  deleting.value = false
  const result = await run_with_loading(scope => store.save_my_voice_intro({ audio_id: null }, scope))
  if (result.success) { editing.value = false; clear() }
  else error.value = result.message
}
</script>
<template>
  <view class="voice-editor">
    <template v-if="intro && !editing">
      <text class="question">{{ intro.question_text }}</text>
      <RequestAudioPlayer feed :src="intro.audio_url" :duration="intro.duration_ms" />
    </template>
    <text v-if="!intro" class="empty">Record a 12-second intro so people can hear you first</text>
    <template v-if="editing || !intro">
      <view v-for="text in options" :key="text" class="choice" role="button" tabindex="0" :aria-pressed="selected === text" :aria-disabled="recording || busy || is_loading" data-interaction="profile.introduction.question" @click="choose(text)" @keydown.enter="choose(text)">{{ text }}</view>
      <text class="hint">Introduce yourself so people can get to know you</text>
      <view class="record" role="button" tabindex="0" :aria-label="recording ? 'Stop recording' : 'Record'" :aria-disabled="!selected || options.length !== 3 || busy || is_loading" data-interaction="profile.introduction.record" @click="selected && options.length === 3 && !busy && !is_loading && (recording ? stop() : start())" @keydown.enter="selected && options.length === 3 && !busy && !is_loading && (recording ? stop() : start())"><SourceIcon :name="recording ? 'pause' : 'mic'" /></view>
      <text v-if="recording" class="timer">{{ seconds }}s</text>
      <template v-if="draft">
        <RequestAudioPlayer :key="draft.url" feed :src="draft.url" :duration="draft.duration_ms" />
        <view class="primary" role="button" tabindex="0" :aria-disabled="busy || is_loading" data-interaction="profile.introduction.save" @click="publish" @keydown.enter="publish">Save</view>
      </template>
      <view v-if="intro && !recording" class="link" role="button" tabindex="0" data-interaction="profile.introduction.cancel" @click="!is_loading && (clear(), editing = false)" @keydown.enter="!is_loading && (clear(), editing = false)">Cancel</view>
    </template>
    <view v-else class="primary" role="button" tabindex="0" data-interaction="profile.introduction.rerecord" @click="editing = true" @keydown.enter="editing = true">Re-record</view>
    <view v-if="intro && !recording" class="link danger" role="button" tabindex="0" :aria-disabled="is_loading" data-interaction="profile.introduction.delete" @click="!is_loading && (deleting = true)" @keydown.enter="!is_loading && (deleting = true)">Delete</view>
    <text v-if="error" class="error" role="alert">{{ error }}</text>
    <ConfirmDialog :visible="deleting" title="Delete your introduction?" confirm-label="Delete" danger @cancel="deleting = false" @confirm="remove" />
    <EventActionLoading :visible="is_loading" label="Updating your introduction…" />
  </view>
</template>
<style scoped>
.voice-editor { display: grid; gap: 24rpx; padding: 32rpx; background: var(--cimoa-surface-card); border-radius: 32rpx; }
.question { font-size: 34rpx; font-weight: 600; }
.empty { font-size: 34rpx; line-height: 1.45; }
.hint { font-size: 28rpx; line-height: 1.4; color: var(--cimoa-text-secondary); text-align: center; }
.choice { display: flex; align-items: center; min-height: 96rpx; padding: 16rpx 24rpx; border: 1px solid var(--cimoa-surface-outline); border-radius: 28rpx; font-size: 34rpx; font-weight: 600; }
.choice[aria-pressed='true'] { border-color: var(--cimoa-text-link); background: var(--cimoa-surface-tinted); }
.record { display: grid; place-items: center; width: 160rpx; height: 160rpx; padding: 44rpx; margin: 8rpx auto; border-radius: 50%; color: var(--cimoa-text-inverse); background: var(--cimoa-gradient-primary); }
.timer { font-size: 40rpx; font-weight: 600; text-align: center; }
.primary { display: grid; place-items: center; min-height: 100rpx; border-radius: 100rpx; color: var(--cimoa-text-inverse); background: var(--cimoa-gradient-primary); font-size: 34rpx; font-weight: 600; }
.link { display: grid; place-items: center; min-height: 88rpx; color: var(--cimoa-text-link); font-size: 28rpx; font-weight: 600; }
.danger, .error { color: var(--cimoa-status-danger); }
</style>
