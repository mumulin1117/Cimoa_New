<script setup>
import { computed, ref, watch } from 'vue'
import { use_app_store } from '@/stores/store.js'
import { voice_feed } from '@/stores/voiceFeed.js'
import { use_event_media, persist_recording } from '@/composables/useEventMedia.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import RequestAudioPlayer from './RequestAudioPlayer.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import EventActionLoading from './EventActionLoading.vue'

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
    <template v-if="intro">
      <text class="question">{{ intro.question_text }}</text>
      <RequestAudioPlayer feed :src="intro.audio_url" :duration="intro.duration_ms" />
    </template>
    <text v-else>Record a 12-second voice intro so people can hear you first</text>
    <template v-if="editing || !intro">
      <button v-for="text in options" :key="text" class="choice" :aria-pressed="selected === text" :disabled="recording || busy || is_loading" @click="choose(text)">{{ text }}</button>
      <button v-if="!recording" :disabled="!selected || options.length !== 3 || busy || is_loading" @click="start">{{ draft ? 'Re-record' : 'Record' }}</button>
      <button v-else @click="stop">Stop recording · {{ seconds }}s</button>
      <template v-if="draft">
        <RequestAudioPlayer :key="draft.url" feed :src="draft.url" :duration="draft.duration_ms" />
        <button :disabled="busy || is_loading" @click="publish">Save voice intro</button>
      </template>
    </template>
    <button v-else @click="editing = true">Re-record</button>
    <button v-if="intro && !recording" @click="deleting = true">Delete</button>
    <text v-if="error" role="alert">{{ error }}</text>
    <ConfirmDialog :visible="deleting" title="Delete your voice intro?" confirm-label="Delete" danger @cancel="deleting = false" @confirm="remove" />
    <EventActionLoading :visible="is_loading" label="Updating your voice intro…" />
  </view>
</template>
<style scoped>
.voice-editor { display: grid; gap: 18rpx; padding: 28rpx; background: var(--cimoa-surface-card); border-radius: 32rpx; }
.question { font-weight: 700; }
button { width: 100%; font-size: 30rpx; color: var(--cimoa-text-primary); background: var(--cimoa-surface-tinted); }
.choice[aria-pressed='true'] { color: var(--cimoa-text-inverse); background: var(--cimoa-gradient-primary); }
</style>
