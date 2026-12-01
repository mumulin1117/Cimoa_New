<script setup>
import { ref } from 'vue'
import { AUTO_MATCH_GUIDE_TARGETS } from '@/utils/autoMatchGuideLayout.js'
import SpotlightGuide from './SpotlightGuide.vue'

defineProps({ open: { type: Boolean, default: false }, step: { type: Number, default: 0 }, busy: { type: Boolean, default: false }, error: { type: String, default: '' } })
const emit = defineEmits(['next', 'back', 'skip', 'relayout'])
const spotlight = ref(null)
const steps = Object.freeze([
  { title: 'Hear them first', description: 'Meet someone new starts with a 12-second voice intro, not a photo.', action: 'Show me how', icon: 'mic' },
  { title: 'Introduce yourself once', description: 'Record your intro once; you can re-record anytime.', action: 'Next', icon: 'mic' },
  { title: 'You choose after listening', description: 'Connect only after you’ve heard them; the photo appears after you listen.', action: 'Next', icon: 'people' },
  { title: 'A match is only the beginning', description: 'You both choose whether to connect before chat opens.', action: 'Got it', icon: 'people' },
])
defineExpose({ remeasure: () => spotlight.value?.remeasure() })
</script>

<template>
  <SpotlightGuide ref="spotlight" :open="open" :step="step" :busy="busy" :error="error" :steps="steps" :targets="AUTO_MATCH_GUIDE_TARGETS" @next="emit('next')" @back="emit('back')" @skip="emit('skip')" @relayout="emit('relayout', $event)" />
</template>
